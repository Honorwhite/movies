// Watch page: details, collections, seasons/episodes, player
// These methods are attached to CineTrack in js/app.js.
class PlayerMethods {
    async playMovie(id, type = 'movie', pushState = true) {
        const recent = this.state.recentlyPlayed.find(r => r.id === id);
        let startSeason = 1;
        let startEpisode = 1;

        if (type === 'tv' && recent) {
            startSeason = recent.season || 1;
            startEpisode = recent.episode || 1;
        }

        const validSources = ['vidsrc', 'superembed', 'vidprime', 'vidzee', 'mapple'];
        const savedSource = localStorage.getItem('ct_default_source');
        const resolvedSource = this.state.settings.autoSource
            ? 'vidsrc'
            : (validSources.includes(savedSource) ? savedSource : 'vidsrc');

        this.initPlaybackProgressListener();
        this.hideNextEpisodePrompt();

        this.state.player = {
            id,
            type,
            embedId: id,
            embedType: type,
            season: startSeason,
            episode: startEpisode,
            source: resolvedSource,
            selectedSubUrl: '',
            trSubs: [],
            trailerKey: null,
            currentSeasonEpisodeCount: 0,
            autoMarkedKey: '',
            editions: []
        };

        // Switch to watch view
        this.switchView('watch', pushState, { movieId: id, mediaType: type });

        // Show loading state in player
        const iframe = document.getElementById('moviePlayer');
        if (iframe) iframe.src = '';
        const trailerBtn = document.getElementById('watchTrailerBtn');
        if (trailerBtn) trailerBtn.style.display = 'none';

        try {
            // Fetch detailed info with credits, external_ids, videos & recommendations
            const apiLang = this.state.settings.language === 'tr' ? 'tr-TR' : 'en-US';
            const res = await fetch(`https://api.themoviedb.org/3/${type}/${id}?api_key=${CONFIG.TMDB_KEY}&language=${apiLang}&append_to_response=credits,external_ids,videos,recommendations`);
            const data = await res.json();

            // If Turkish overview or videos are empty, fallback to English
            const hasVideo = (data.videos?.results || []).some(v => v.site === 'YouTube');
            if ((!data.overview || !hasVideo) && apiLang !== 'en-US') {
                try {
                    const enRes = await fetch(`https://api.themoviedb.org/3/${type}/${id}?api_key=${CONFIG.TMDB_KEY}&language=en-US&append_to_response=videos`);
                    const enData = await enRes.json();
                    if (!data.overview && enData.overview) data.overview = enData.overview;
                    if (!hasVideo && enData.videos?.results?.length) data.videos = enData.videos;
                } catch (e) { }
            }

            this.state.currentMovieData = data;

            // Pick best official YouTube trailer
            const ytVideos = (data.videos?.results || []).filter(v => v.site === 'YouTube' && v.key);
            const bestTrailer =
                ytVideos.find(v => v.type === 'Trailer' && v.official) ||
                ytVideos.find(v => v.type === 'Trailer') ||
                ytVideos.find(v => v.type === 'Teaser') ||
                ytVideos[0] || null;
            this.state.player.trailerKey = bestTrailer ? bestTrailer.key : null;
            if (trailerBtn) {
                trailerBtn.style.display = this.state.player.trailerKey ? 'flex' : 'none';
            }

            // Populate Header Title & Meta
            const titleEl = document.getElementById('watchMovieTitle');
            if (titleEl) titleEl.textContent = data.original_title || data.original_name || data.title || data.name;

            const scoreHtml = data.vote_average > 0
                ? `<span><i class="fas fa-star" style="color:var(--star);"></i> ${data.vote_average.toFixed(1)}</span>`
                : '';
            const metaHtml = `
                <span><i class="fas fa-calendar"></i> ${(data.release_date || data.first_air_date || '').split('-')[0]}</span>
                <span><i class="fas fa-clock"></i> ${data.runtime ? data.runtime + ' min' : (data.episode_run_time ? data.episode_run_time[0] + ' min' : '')}</span>
                ${scoreHtml}
            `;
            const metaEl = document.getElementById('watchMovieMeta');
            if (metaEl) metaEl.innerHTML = metaHtml;

            // Render Extra Details, Cast List, and Bento Info
            this.renderWatchDetails(data, type);

            // Handle TV specific parts
            const tvArea = document.getElementById('tvSelectorArea');
            if (type === 'tv') {
                tvArea.style.display = 'flex';
                await this.fetchTvMeta(id);
            } else {
                tvArea.style.display = 'none';
            }

            // Handle Collection/Franchise
            const collectionArea = document.getElementById('collectionArea');
            if (type === 'movie' && data.belongs_to_collection) {
                await this.fetchCollection(data.belongs_to_collection.id);
            } else {
                collectionArea.style.display = 'none';
            }

            // Set source chip active
            document.querySelectorAll('.source-chip').forEach(chip => {
                const sourceAttr = chip.getAttribute('onclick');
                if (sourceAttr) {
                    chip.classList.toggle('active', sourceAttr.includes(`'${this.state.player.source}'`));
                }
            });

            this.updateWatchActionsUI();
            this.updatePlayerSrc();
            this.fetchTurkishSubtitles();
            this.loadMovieEditions(id, type, data);
        } catch (e) {
            console.error('Play error:', e);
        }
    }

    async fetchCollection(collectionId) {
        const collectionArea = document.getElementById('collectionArea');
        const collectionGrid = document.getElementById('collectionGrid');
        const collectionTitle = document.getElementById('collectionTitle');

        try {
            const res = await fetch(`https://api.themoviedb.org/3/collection/${collectionId}?api_key=${CONFIG.TMDB_KEY}&language=en-US`);
            const data = await res.json();

            if (!data.parts || data.parts.length === 0) {
                collectionArea.style.display = 'none';
                return;
            }

            collectionArea.style.display = 'flex';
            const lang = this.state.settings.language;
            const countText = `${data.parts.length} ${lang === 'tr' ? 'Film' : 'Movies'}`;
            collectionTitle.innerHTML = `<span style="display:flex;align-items:center;gap:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><i class="fas fa-layer-group"></i> <span>${data.name}</span></span><span class="collection-count-badge">${countText}</span>`;

            // Sort by release date
            data.parts.sort((a, b) => new Date(a.release_date || 0) - new Date(b.release_date || 0));

            this.renderCollectionGrid(data.parts);
        } catch (e) {
            console.error('Collection fetch error:', e);
            collectionArea.style.display = 'none';
        }
    }

    renderCollectionGrid(movies) {
        const grid = document.getElementById('collectionGrid');
        if (!grid) return;

        const lang = this.state.settings.language;
        const tr_watched = lang === 'tr' ? 'İzledim' : 'Watched';
        const tr_watchlist = lang === 'tr' ? 'Sırada' : 'Watchlist';

        grid.innerHTML = movies.map(movie => {
            const isWatched = this.isInList('watched', movie.id);
            const isWatchlist = this.isInList('watchlist', movie.id);
            const isCurrent = movie.id === this.state.player.id;

            return `
                <div class="col-movie-card ${isCurrent ? 'current' : ''}" onclick="app.playMovie(${movie.id}, 'movie')">
                    <img src="${CONFIG.BASE_IMG + movie.poster_path}" alt="${movie.original_title || movie.title}" loading="lazy">
                    <div class="col-movie-info">
                        <div class="col-movie-title">${movie.original_title || movie.title}</div>
                        <div class="col-movie-year">${(movie.release_date || '').split('-')[0]}</div>
                        <div class="col-movie-actions">
                            <button class="col-action-btn ${isWatched ? 'active' : ''}" 
                                onclick="event.stopPropagation(); app.toggleList('watched', ${movie.id}, 'movie')" title="${tr_watched}">
                                <i class="fas fa-check"></i> <span>${tr_watched}</span>
                            </button>
                            <button class="col-action-btn ${isWatchlist ? 'active' : ''}" 
                                onclick="event.stopPropagation(); app.toggleList('watchlist', ${movie.id}, 'movie')" title="${tr_watchlist}">
                                <i class="fas fa-bookmark"></i> <span>${tr_watchlist}</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    renderWatchDetails(data, type) {
        const container = document.getElementById('watchDetails');
        if (!container) return;

        const lang = this.state.settings.language;
        const isTr = lang === 'tr';
        const isTv = type === 'tv';

        // 1. Overview text
        const overview = data.overview || (isTr ? 'Bu yapım için henüz bir özet veya açıklama bulunmuyor.' : 'No overview available for this title.');

        // 2. Credits: Cast & Directors/Creators (clickable to open filmography modal)
        const credits = data.credits || {};
        const castList = credits.cast || [];
        const crewList = credits.crew || [];

        let directorOrCreatorHtml = '—';
        if (isTv) {
            const creators = (data.created_by || []).filter(c => c.id && c.name);
            if (creators.length) {
                directorOrCreatorHtml = creators.map(c =>
                    `<button type="button" class="person-inline-link" onclick="app.openPersonModal(${c.id})">${this.escapeHtml(c.name)}</button>`
                ).join(', ');
            } else {
                const exec = crewList.find(c => c.job === 'Executive Producer');
                if (exec?.id) {
                    directorOrCreatorHtml = `<button type="button" class="person-inline-link" onclick="app.openPersonModal(${exec.id})">${this.escapeHtml(exec.name)}</button>`;
                }
            }
        } else {
            const directors = crewList.filter(c => c.job === 'Director' && c.id && c.name);
            if (directors.length) {
                directorOrCreatorHtml = directors.map(d =>
                    `<button type="button" class="person-inline-link" onclick="app.openPersonModal(${d.id})">${this.escapeHtml(d.name)}</button>`
                ).join(', ');
            }
        }

        // 3. Score
        const score = (typeof data.vote_average === 'number' && data.vote_average > 0)
            ? data.vote_average.toFixed(1)
            : '—';

        // 4. Duration
        let duration = '—';
        if (data.runtime) {
            const h = Math.floor(data.runtime / 60);
            const m = data.runtime % 60;
            duration = h > 0 ? `${h}s ${m}dk` : `${m} dk`;
        } else if (data.episode_run_time && data.episode_run_time.length > 0) {
            duration = `~${data.episode_run_time[0]} ${isTr ? 'dk / bölüm' : 'min / ep'}`;
        }

        // 5. Release Date
        const releaseDate = data.release_date || data.first_air_date || '';
        const year = releaseDate ? releaseDate.split('-')[0] : '—';

        // 6. Genres
        const genresHtml = (data.genres || [])
            .map(g => `<span class="detail-genre-chip">${g.name}</span>`)
            .join('');

        // 7. Cast Cards (up to 18 actors, clickable to open person filmography modal)
        const castHtml = castList.slice(0, 18).map(c => {
            const avatarHtml = c.profile_path
                ? `<img src="${CONFIG.BASE_IMG + c.profile_path}" alt="${this.escapeHtml(c.name)}" loading="lazy">`
                : `<div class="cast-avatar-fallback"><i class="fas fa-user"></i></div>`;
            return `
                <div class="cast-card is-clickable" onclick="app.openPersonModal(${c.id})" title="${this.escapeHtml(c.name)} — ${isTr ? 'Filmografiyi gör' : 'View filmography'}">
                    <div class="cast-avatar">
                        ${avatarHtml}
                    </div>
                    <div class="cast-info">
                        <div class="cast-name" title="${this.escapeHtml(c.name)}">${this.escapeHtml(c.name)}</div>
                        <div class="cast-character" title="${this.escapeHtml(c.character || '')}">${this.escapeHtml(c.character || '')}</div>
                    </div>
                </div>
            `;
        }).join('');

        // 7b. Similar / Recommended titles shelf
        const recs = (data.recommendations?.results || [])
            .filter(r => r && r.poster_path && Number(r.id) !== Number(data.id))
            .slice(0, 14);
        const similarHtml = recs.length ? recs.map(r => {
            const rType = r.media_type || type;
            const rTitle = r.original_title || r.original_name || r.title || r.name || '';
            const rYear = (r.release_date || r.first_air_date || '').split('-')[0];
            const rScore = typeof r.vote_average === 'number' && r.vote_average > 0 ? r.vote_average.toFixed(1) : '';
            const inWatched = this.isInList('watched', r.id);
            const inWatchlist = this.isInList('watchlist', r.id);
            return `
                <div class="similar-card" onclick="app.playMovie(${r.id}, '${rType}')" title="${this.escapeHtml(rTitle)}">
                    <div class="similar-poster">
                        <img src="${CONFIG.BASE_IMG + r.poster_path}" alt="${this.escapeHtml(rTitle)}" loading="lazy">
                        ${rScore ? `<span class="similar-score"><i class="fas fa-star"></i> ${rScore}</span>` : ''}
                        ${inWatched ? `<span class="similar-status watched" title="${isTr ? 'İzledim' : 'Watched'}"><i class="fas fa-check"></i></span>`
                            : (inWatchlist ? `<span class="similar-status watchlist" title="${isTr ? 'Sırada' : 'Watchlist'}"><i class="fas fa-bookmark"></i></span>` : '')}
                    </div>
                    <div class="similar-title">${this.escapeHtml(rTitle)}</div>
                    <div class="similar-year">${rYear}</div>
                </div>
            `;
        }).join('') : '';

        // 8. Status translation
        let statusText = data.status || '—';
        if (isTr) {
            if (data.status === 'Released') statusText = 'Vizyonda / Yayınlandı';
            else if (data.status === 'Ended') statusText = 'Tamamlandı (Final)';
            else if (data.status === 'Returning Series') statusText = 'Devam Ediyor';
            else if (data.status === 'Post Production') statusText = 'Yapım Aşamasında';
            else if (data.status === 'In Production') statusText = 'Çekim Aşamasında';
            else if (data.status === 'Planned') statusText = 'Planlanan';
        }

        // 9. Financials (for movies)
        let budgetStr = '';
        if (data.budget && data.budget > 0) {
            budgetStr = `$${(data.budget / 1000000).toFixed(1)}M`;
        }
        let revenueStr = '';
        if (data.revenue && data.revenue > 0) {
            revenueStr = `$${(data.revenue / 1000000).toFixed(1)}M`;
        }

        container.innerHTML = `
            <div class="details-section personal-panel-section" id="watchPersonalPanel">
                ${this.renderWatchPersonalPanelHtml ? this.renderWatchPersonalPanelHtml() : ''}
            </div>

            <div class="details-section overview-section">
                <div class="details-section-header">
                    <h3><i class="fas fa-align-left"></i> ${isTr ? 'Özet ve Hikaye' : 'Overview'}</h3>
                </div>
                <p class="details-overview-text">${overview}</p>
            </div>

            ${castHtml ? `
            <div class="details-section cast-section">
                <div class="details-section-header">
                    <h3><i class="fas fa-users"></i> ${isTr ? 'Oyuncu Kadrosu' : 'Cast'}</h3>
                    <span class="details-section-sub">${castList.length} ${isTr ? 'Oyuncu' : 'Actors'} · ${isTr ? 'Filmografi için tıkla' : 'Click for filmography'}</span>
                </div>
                <div class="cast-scroll-wrapper">
                    <div class="cast-scroll">
                        ${castHtml}
                    </div>
                </div>
            </div>
            ` : ''}

            <div class="details-section info-section">
                <div class="details-section-header">
                    <h3><i class="fas fa-circle-info"></i> ${isTr ? 'Ek Bilgiler ve Künye' : 'Details & Info'}</h3>
                </div>
                <div class="details-bento-grid">
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-video"></i> ${isTv ? (isTr ? 'Yaratıcı' : 'Creator') : (isTr ? 'Yönetmen' : 'Director')}</span>
                        <span class="bento-value bento-links">${directorOrCreatorHtml}</span>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-tags"></i> ${isTr ? 'Türler' : 'Genres'}</span>
                        <div class="bento-tags">${genresHtml || '—'}</div>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-star"></i> ${isTr ? 'Puan & Oy' : 'Rating & Votes'}</span>
                        <span class="bento-value"><i class="fas fa-star" style="color:var(--star);"></i> ${score} <small class="bento-sub">(${data.vote_count || 0} ${isTr ? 'oy' : 'votes'})</small></span>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-clock"></i> ${isTr ? 'Süre' : 'Duration'}</span>
                        <span class="bento-value">${duration}</span>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-calendar-day"></i> ${isTr ? 'Çıkış Tarihi' : 'Release Date'}</span>
                        <span class="bento-value">${releaseDate || year}</span>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-signal"></i> ${isTr ? 'Durum' : 'Status'}</span>
                        <span class="bento-value">${statusText}</span>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-globe"></i> ${isTr ? 'Orijinal Başlık & Dil' : 'Original Title & Lang'}</span>
                        <span class="bento-value">${data.original_title || data.original_name || '—'} (${(data.original_language || '').toUpperCase()})</span>
                    </div>
                    ${budgetStr ? `
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-coins"></i> ${isTr ? 'Bütçe' : 'Budget'}</span>
                        <span class="bento-value">${budgetStr}</span>
                    </div>
                    ` : ''}
                    ${revenueStr ? `
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-money-bill-trend-up"></i> ${isTr ? 'Hasılat' : 'Box Office'}</span>
                        <span class="bento-value">${revenueStr}</span>
                    </div>
                    ` : ''}
                    ${data.production_companies && data.production_companies.length > 0 ? `
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-building"></i> ${isTr ? 'Yapım Şirketleri' : 'Production'}</span>
                        <span class="bento-value">${data.production_companies.slice(0, 3).map(p => p.name).join(', ')}</span>
                    </div>
                    ` : ''}
                </div>
            </div>

            ${similarHtml ? `
            <div class="details-section similar-section">
                <div class="details-section-header">
                    <h3><i class="fas fa-sparkles"></i> ${isTr ? 'Benzer Yapımlar' : 'Similar Titles'}</h3>
                    <span class="details-section-sub">${recs.length} ${isTr ? 'Öneri' : 'Picks'}</span>
                </div>
                <div class="similar-scroll">
                    ${similarHtml}
                </div>
            </div>
            ` : ''}
        `;
    }

    handleWatchAction(type) {
        const { id, type: mediaType } = this.state.player;
        this.toggleList(type, id, mediaType);
    }

    updateWatchActionsUI() {
        const id = this.state.player.id;
        const lang = this.state.settings.language;

        const watchedBtn = document.getElementById('watchToggleWatched');
        const watchlistBtn = document.getElementById('watchToggleWatchlist');

        if (watchedBtn) {
            const isAdded = this.isInList('watched', id);
            watchedBtn.classList.toggle('active', isAdded);
            watchedBtn.querySelector('span').textContent = isAdded
                ? (lang === 'tr' ? 'İzledim ✓' : 'Watched ✓')
                : (lang === 'tr' ? 'İzledim' : 'Watched');
        }

        if (watchlistBtn) {
            const isAdded = this.isInList('watchlist', id);
            watchlistBtn.classList.toggle('active', isAdded);
            watchlistBtn.querySelector('span').textContent = isAdded
                ? (lang === 'tr' ? 'Sırada ✓' : 'Watchlist ✓')
                : (lang === 'tr' ? 'Sırada' : 'Watchlist');
        }

        this.updateWatchPersonalPanel?.();
    }

    async fetchTvMeta(id) {
        const seasonSelect = document.getElementById('seasonSelect');
        const lang = this.state.currentMovieData?.original_language || 'en';
        try {
            const res = await fetch(`https://api.themoviedb.org/3/tv/${id}?api_key=${CONFIG.TMDB_KEY}&language=${lang}`);
            const data = await res.json();

            const validSeasons = (data.seasons || []).filter(s => s.season_number > 0);
            if (validSeasons.length === 0) return;

            // Determine target season & episode: start from next episode after last watched
            const showRecord = this.state.watchedEpisodes?.[id];
            let targetSeason = 1;
            let targetEpisode = 1;

            if (showRecord?.lastWatched) {
                const lastS = Number(showRecord.lastWatched.season);
                const lastE = Number(showRecord.lastWatched.episode);
                const currentSeasonMeta = validSeasons.find(s => s.season_number === lastS);

                if (currentSeasonMeta && lastE < currentSeasonMeta.episode_count) {
                    targetSeason = lastS;
                    targetEpisode = lastE + 1;
                } else if (currentSeasonMeta && lastE >= currentSeasonMeta.episode_count) {
                    const nextSeasonMeta = validSeasons.find(s => s.season_number > lastS);
                    if (nextSeasonMeta) {
                        targetSeason = nextSeasonMeta.season_number;
                        targetEpisode = 1;
                    } else {
                        targetSeason = lastS;
                        targetEpisode = lastE;
                    }
                } else {
                    targetSeason = lastS;
                    targetEpisode = lastE + 1;
                }
            } else {
                const recent = this.state.recentlyPlayed?.find(r => r.id === id);
                if (recent) {
                    targetSeason = recent.season || 1;
                    targetEpisode = recent.episode || 1;
                }
            }

            this.state.player.season = targetSeason;
            this.state.player.episode = targetEpisode;

            seasonSelect.innerHTML = validSeasons
                .map(s => `<option value="${s.season_number}" ${s.season_number == targetSeason ? 'selected' : ''}>${this.state.settings.language === 'tr' ? 'Sezon' : 'Season'} ${s.season_number}</option>`)
                .join('');
            seasonSelect.value = targetSeason;

            await this.handleSeasonChange(false);
        } catch (e) {
            console.error('TV meta fetch error:', e);
        }
    }

    async handleSeasonChange(isManualChange = false) {
        const season = document.getElementById('seasonSelect').value;
        const episodeGrid = document.getElementById('episodeGrid');
        this.state.player.season = season;

        if (isManualChange) {
            this.state.player.episode = 1;
        }

        const lang = this.state.currentMovieData?.original_language || 'en';
        try {
            const res = await fetch(`https://api.themoviedb.org/3/tv/${this.state.player.id}/season/${season}?api_key=${CONFIG.TMDB_KEY}&language=${lang}`);
            const data = await res.json();
            const epList = data.episodes || [];
            this.state.player.currentSeasonEpisodeCount = epList.length;

            const uiLang = this.state.settings.language;
            episodeGrid.innerHTML = epList
                .map(e => {
                    const isWatched = this.isEpisodeWatched(this.state.player.id, season, e.episode_number);
                    const isActive = this.state.player.episode == e.episode_number;
                    const tooltip = isWatched
                        ? (uiLang === 'tr' ? 'İzlendi (Geri al)' : 'Watched (Undo)')
                        : (uiLang === 'tr' ? 'İzlendi olarak işaretle' : 'Mark as watched');

                    return `
                        <div class="ep-row ${isActive ? 'active' : ''} ${isWatched ? 'is-watched' : ''}">
                            <button class="ep-btn ${isActive ? 'active' : ''}" 
                                    onclick="app.playEpisode(${e.episode_number}, this)">
                                <span class="ep-num">${e.episode_number}</span>
                                <span class="ep-name">${e.name}</span>
                                ${isWatched ? '<span class="ep-watched-tag"><i class="fas fa-check"></i></span>' : ''}
                            </button>
                            <button class="ep-watched-check ${isWatched ? 'watched' : ''}" 
                                    onclick="event.stopPropagation(); app.toggleEpisodeWatched(${this.state.player.id}, ${season}, ${e.episode_number}, this)"
                                    title="${tooltip}">
                                <i class="fas ${isWatched ? 'fa-check-circle' : 'fa-check'}"></i>
                            </button>
                        </div>
                    `;
                })
                .join('');

            // Scroll active episode into view
            const activeRow = episodeGrid.querySelector('.ep-row.active');
            if (activeRow) {
                activeRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }

            this.updateSeasonWatchedButton?.();
            this.updateWatchPersonalPanel?.();

            if (isManualChange) {
                this.state.player.selectedSubUrl = '';
                this.state.player.autoMarkedKey = '';
                this.hideNextEpisodePrompt();
                this.updatePlayerSrc();
                this.fetchTurkishSubtitles();
            }
        } catch (e) {
            console.error('Season change error:', e);
        }
    }

    playEpisode(ep, btn) {
        this.state.player.episode = ep;
        this.state.player.selectedSubUrl = '';
        this.state.player.autoMarkedKey = '';
        this.hideNextEpisodePrompt();
        document.querySelectorAll('.ep-row').forEach(r => r.classList.remove('active'));
        document.querySelectorAll('.ep-btn').forEach(b => b.classList.remove('active'));
        if (btn) {
            btn.classList.add('active');
            btn.closest('.ep-row')?.classList.add('active');
        } else {
            document.querySelectorAll('#episodeGrid .ep-row').forEach(row => {
                const epNum = Number(row.querySelector('.ep-num')?.textContent?.trim());
                if (epNum === Number(ep)) {
                    row.classList.add('active');
                    row.querySelector('.ep-btn')?.classList.add('active');
                    row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
            });
        }
        this.updatePlayerSrc();
        this.fetchTurkishSubtitles();
        this.updateWatchPersonalPanel?.();
    }

    updateSource(source, btn) {
        this.state.player.source = source;
        document.querySelectorAll('.source-chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        localStorage.setItem('ct_default_source', source);
        this.updatePlayerSrc();
        this.renderTurkishSubControls();
    }

    async fetchTurkishSubtitles() {
        const { id, type, season, episode } = this.state.player;
        const meta = this.state.currentMovieData;
        const imdbId = meta?.imdb_id || meta?.external_ids?.imdb_id || '';
        const cacheKey = `${type}_${id}_${type === 'tv' ? `${season}_${episode}` : '0'}`;

        if (!this._trSubCache) this._trSubCache = {};

        const selectEl = document.getElementById('trSubSelect');
        const statusEl = document.getElementById('trSubStatus');
        const tr = this.state.settings.language === 'tr';

        if (!imdbId) {
            this.state.player.trSubs = [];
            this.renderTurkishSubControls();
            return;
        }

        if (this._trSubCache[cacheKey]) {
            this.state.player.trSubs = this._trSubCache[cacheKey];
            this.applyAutoSubIfNeeded();
            this.renderTurkishSubControls();
            return;
        }

        if (selectEl) selectEl.innerHTML = `<option value="">${tr ? 'Türkçe altyazı aranıyor...' : 'Searching Turkish subs...'}</option>`;
        if (statusEl) {
            statusEl.textContent = '';
            statusEl.className = 'tr-sub-badge';
        }

        let tracks = [];
        const numericImdb = imdbId.replace(/^tt/i, '');

        // 1. Primary: OpenSubtitles REST (sorted by downloads) -> Stremio UTF-8 re-encoder (CORS *)
        try {
            const osUrl = type === 'tv'
                ? `https://rest.opensubtitles.org/search/episode-${episode}/imdbid-${numericImdb}/season-${season}/sublanguageid-tur`
                : `https://rest.opensubtitles.org/search/imdbid-${numericImdb}/sublanguageid-tur`;
            const res = await fetch(osUrl, { headers: { 'X-User-Agent': 'TemporaryUserAgent' } });
            if (res.ok) {
                const list = await res.json();
                if (Array.isArray(list)) {
                    const seen = new Set();
                    tracks = list
                        .filter(s => s && s.IDSubtitleFile && ((s.SubFormat || '').toLowerCase() === 'srt' || /\.srt$/i.test(s.SubFileName || '')))
                        .sort((a, b) => Number(b.SubDownloadsCnt || 0) - Number(a.SubDownloadsCnt || 0))
                        .filter(s => {
                            if (seen.has(s.IDSubtitleFile)) return false;
                            seen.add(s.IDSubtitleFile);
                            return true;
                        })
                        .slice(0, 8)
                        .map((s, idx) => ({
                            id: String(s.IDSubtitleFile),
                            label: (s.SubFileName || `Türkçe #${idx + 1}`).replace(/\.srt$/i, ''),
                            downloads: Number(s.SubDownloadsCnt || 0),
                            url: `https://subs5.strem.io/en/download/subencoding-stremio-utf8/src-api/file/${s.IDSubtitleFile}`
                        }));
                }
            }
        } catch (e) {
            console.warn('OpenSubtitles Turkish lookup failed:', e);
        }

        // 2. Fallback: Stremio OpenSubtitles v3 addon
        if (!tracks.length) {
            try {
                const stremioUrl = type === 'tv'
                    ? `https://opensubtitles-v3.strem.io/subtitles/series/${imdbId}:${season}:${episode}.json`
                    : `https://opensubtitles-v3.strem.io/subtitles/movie/${imdbId}.json`;
                const res = await fetch(stremioUrl);
                if (res.ok) {
                    const data = await res.json();
                    tracks = (data.subtitles || [])
                        .filter(s => s && (s.lang === 'tur' || s.lang === 'tr') && s.url)
                        .slice(0, 8)
                        .map((s, idx) => ({
                            id: String(s.id || idx),
                            label: (s.subtitleFileName || s.movieReleaseName || `Türkçe #${idx + 1}`).replace(/\.srt$/i, ''),
                            downloads: 0,
                            url: s.url
                        }));
                }
            } catch (e) {
                console.warn('Stremio Turkish subtitle fallback failed:', e);
            }
        }

        // Ignore stale async response if user switched title or episode
        if (this.state.player.id !== id || (type === 'tv' && (this.state.player.season != season || this.state.player.episode != episode))) {
            return;
        }

        this._trSubCache[cacheKey] = tracks;
        this.state.player.trSubs = tracks;
        this.applyAutoSubIfNeeded();
        this.renderTurkishSubControls();
    }

    applyAutoSubIfNeeded() {
        const { source, trSubs, selectedSubUrl } = this.state.player;
        // SuperEmbed uses sub_url to auto-load Turkish subtitles at slot #1
        if (source === 'superembed' && this.state.settings.autoTurkishSub && !selectedSubUrl && trSubs?.length) {
            this.state.player.selectedSubUrl = trSubs[0].url;
            this.updatePlayerSrc();
        }
    }

    renderTurkishSubControls() {
        const selectEl = document.getElementById('trSubSelect');
        const statusEl = document.getElementById('trSubStatus');
        const dlBtn = document.getElementById('trSubDownloadBtn');
        const hintEl = document.getElementById('trSubHint');
        if (!selectEl) return;

        const tr = this.state.settings.language === 'tr';
        const { source, trSubs = [], selectedSubUrl = '' } = this.state.player;
        const supportsDirectInject = source === 'vidsrc' || source === 'superembed';

        if (!trSubs.length) {
            selectEl.innerHTML = `<option value="">${tr ? 'Harici TR altyazı bulunamadı' : 'No external TR subs found'}</option>`;
            selectEl.disabled = true;
            if (dlBtn) dlBtn.disabled = true;
            if (statusEl) {
                statusEl.textContent = '';
                statusEl.className = 'tr-sub-badge';
            }
            if (hintEl) {
                hintEl.textContent = tr
                    ? 'Oynatıcı içi CC menüsünden altyazı seçebilirsin.'
                    : 'Use the player CC menu to select subtitles.';
            }
            return;
        }

        selectEl.disabled = false;
        if (dlBtn) dlBtn.disabled = false;

        const defaultOptLabel = supportsDirectInject
            ? (tr ? 'Oynatıcı Varsayılanı (Otomatik TR)' : 'Player Default (Auto TR)')
            : (tr ? 'İndirmek için UTF-8 TR altyazı seç...' : 'Pick UTF-8 TR subtitle to download...');

        const optionsHtml = [
            `<option value="">${defaultOptLabel}</option>`,
            ...trSubs.map((t, idx) => {
                const shortName = t.label.length > 42 ? t.label.slice(0, 42) + '…' : t.label;
                const dlTag = t.downloads > 0 ? ` (${t.downloads.toLocaleString(tr ? 'tr-TR' : 'en-US')})` : '';
                const selected = selectedSubUrl === t.url ? 'selected' : '';
                return `<option value="${this.escapeHtml(t.url)}" ${selected}>TR #${idx + 1}: ${this.escapeHtml(shortName)}${dlTag}</option>`;
            })
        ].join('');
        selectEl.innerHTML = optionsHtml;

        if (statusEl) {
            if (supportsDirectInject && selectedSubUrl) {
                statusEl.textContent = tr ? 'UTF-8 Aktif' : 'UTF-8 Active';
                statusEl.className = 'tr-sub-badge active';
            } else {
                statusEl.textContent = `${trSubs.length} UTF-8`;
                statusEl.className = 'tr-sub-badge';
            }
        }

        if (hintEl) {
            if (supportsDirectInject) {
                hintEl.textContent = tr
                    ? 'Bir altyazı seçtiğinde oynatıcıya doğrudan temiz UTF-8 olarak yüklenir.'
                    : 'Picking a track injects clean UTF-8 Turkish subtitles directly into the player.';
            } else if (source === 'vidprime') {
                hintEl.textContent = tr
                    ? 'VidPrime\'da Türkçe karakter bozuksa sağdaki butondan UTF-8 .srt indirip oynatıcının CC menüsünden yükle.'
                    : 'If VidPrime garbles Turkish characters, download the UTF-8 .srt and upload via the player CC menu.';
            } else {
                hintEl.textContent = tr
                    ? 'Bu kaynak harici altyazı parametresi almıyor; UTF-8 .srt indirip CC menüsünden yükleyebilir veya VidSrc / SuperEmbed kullanabilirsin.'
                    : 'This source ignores URL subtitle params; download the UTF-8 .srt or switch to VidSrc / SuperEmbed.';
            }
        }
    }

    selectTurkishSubtitle(url) {
        this.state.player.selectedSubUrl = url || '';
        const { source } = this.state.player;
        if (source === 'vidsrc' || source === 'superembed') {
            this.updatePlayerSrc();
        }
        this.renderTurkishSubControls();
    }

    async downloadTurkishSubtitle() {
        const { trSubs = [], selectedSubUrl } = this.state.player;
        const targetUrl = selectedSubUrl || trSubs[0]?.url;
        const tr = this.state.settings.language === 'tr';
        if (!targetUrl) return;

        const btn = document.getElementById('trSubDownloadBtn');
        if (btn) btn.disabled = true;

        try {
            const res = await fetch(targetUrl);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const text = await res.text();
            // Prepend UTF-8 BOM so players like VidPrime always decode Turkish chars cleanly
            const blob = new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' });
            const objUrl = URL.createObjectURL(blob);
            const meta = this.state.currentMovieData;
            const rawTitle = (meta?.original_title || meta?.original_name || meta?.title || meta?.name || 'subtitle')
                .replace(/[<>:"/\\|?*]+/g, '').trim();
            const epSuffix = this.state.player.type === 'tv'
                ? ` S${String(this.state.player.season).padStart(2, '0')}E${String(this.state.player.episode).padStart(2, '0')}`
                : '';

            const a = document.createElement('a');
            a.href = objUrl;
            a.download = `${rawTitle}${epSuffix} - TR (UTF-8).srt`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
            this.showToast(tr ? 'Temiz UTF-8 Türkçe altyazı indirildi' : 'Clean UTF-8 Turkish subtitle downloaded');
        } catch (e) {
            console.error('Subtitle download error:', e);
            this.showToast(tr ? 'Altyazı indirilemedi' : 'Could not download subtitle', 'fa-exclamation-circle');
        } finally {
            if (btn) btn.disabled = false;
        }
    }

    progressKey(type, id, season = 1, episode = 1) {
        return type === 'tv' ? `tv_${id}_${season}_${episode}` : `movie_${id}`;
    }

    getSavedProgress(type, id, season = 1, episode = 1) {
        const key = this.progressKey(type, id, season, episode);
        return this.state.playbackProgress?.[key] || null;
    }

    formatClock(seconds) {
        const total = Math.max(0, Math.floor(seconds || 0));
        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);
        const s = total % 60;
        const pad = n => String(n).padStart(2, '0');
        return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
    }

    initPlaybackProgressListener() {
        if (this._progressMsgBound) return;
        this._progressMsgBound = true;
        this._lastProgressSaveAt = 0;

        window.addEventListener('message', (e) => {
            if (this.state.currentView !== 'watch' || !this.state.player?.id) return;
            let data = e.data;
            if (typeof data === 'string') {
                try { data = JSON.parse(data); } catch (_) { return; }
            }
            if (!data || typeof data !== 'object') return;

            let currentTime = null;
            let duration = null;
            let ended = false;

            // VidPrime official PostMessage
            if (data.source === 'vidprime-player') {
                if (typeof data.currentTime === 'number') currentTime = data.currentTime;
                if (typeof data.duration === 'number') duration = data.duration;
                if (data.event === 'ended') ended = true;
            }
            // VidSrc official PLAYER_EVENT
            else if (data.type === 'PLAYER_EVENT' && data.data) {
                if (typeof data.data.player_progress === 'number') currentTime = data.data.player_progress;
                if (typeof data.data.player_duration === 'number') duration = data.data.player_duration;
                if (data.data.player_status === 'completed') ended = true;
            }
            // Generic fallback
            else if (typeof data.currentTime === 'number') {
                currentTime = data.currentTime;
                if (typeof data.duration === 'number') duration = data.duration;
                if (String(data.event || '').toLowerCase() === 'ended') ended = true;
            }

            if (currentTime === null && !ended) return;

            const { id, type, season, episode } = this.state.player;
            const key = this.progressKey(type, id, season, episode);
            const pct = (duration && duration > 0 && currentTime !== null)
                ? Math.min(100, Math.round((currentTime / duration) * 100))
                : (ended ? 100 : 0);

            // Auto-mark TV episode as watched when >= 90% or ended
            if (type === 'tv' && (ended || (pct >= 90 && duration > 300))) {
                if (this.state.player.autoMarkedKey !== key) {
                    this.state.player.autoMarkedKey = key;
                    const newlyMarked = this.markEpisodeWatchedAuto(id, season, episode);
                    const tr = this.state.settings.language === 'tr';
                    if (newlyMarked) {
                        this.showToast(
                            tr ? `S${season}E${episode} otomatik izlendi işaretlendi` : `S${season}E${episode} auto-marked watched`,
                            'fa-check-circle'
                        );
                    }
                    this.showNextEpisodePrompt();
                }
            }

            // Throttle persistence to every 5 seconds (or immediately on ended)
            const now = Date.now();
            if (!ended && now - this._lastProgressSaveAt < 5000) return;
            this._lastProgressSaveAt = now;

            if (currentTime !== null && currentTime >= 5) {
                if (!this.state.playbackProgress) this.state.playbackProgress = {};
                this.state.playbackProgress[key] = {
                    time: Math.floor(currentTime),
                    duration: duration ? Math.floor(duration) : 0,
                    pct,
                    updatedAt: now
                };
                if (this.state.user) {
                    localStorage.setItem(`ct_${this.state.user}_playbackProgress`, JSON.stringify(this.state.playbackProgress));
                }

                // Mirror progress onto recentlyPlayed card
                const recItem = this.state.recentlyPlayed?.find(r => Number(r.id) === Number(id));
                if (recItem) {
                    recItem.progressPct = pct;
                    recItem.resumeAt = Math.floor(currentTime);
                    recItem.duration = duration ? Math.floor(duration) : (recItem.duration || 0);
                    this.saveRecentlyPlayed();
                }
            }
        });
    }

    showNextEpisodePrompt() {
        const prompt = document.getElementById('nextEpisodePrompt');
        if (!prompt) return;
        const { type, season, episode, currentSeasonEpisodeCount } = this.state.player;
        if (type !== 'tv') return;
        const nextEp = Number(episode) + 1;
        if (!currentSeasonEpisodeCount || nextEp > currentSeasonEpisodeCount) return;

        const tr = this.state.settings.language === 'tr';
        prompt.innerHTML = `
            <button type="button" class="next-ep-go-btn" onclick="app.playNextEpisodeInSeason()">
                <i class="fas fa-forward-step"></i>
                <span>${tr ? `Sonraki Bölüm (S${season}E${nextEp})` : `Next Episode (S${season}E${nextEp})`}</span>
            </button>
            <button type="button" class="next-ep-close-btn" onclick="app.hideNextEpisodePrompt()" aria-label="Kapat">
                <i class="fas fa-times"></i>
            </button>`;
        prompt.style.display = 'flex';
    }

    hideNextEpisodePrompt() {
        const prompt = document.getElementById('nextEpisodePrompt');
        if (prompt) prompt.style.display = 'none';
    }

    playNextEpisodeInSeason() {
        const nextEp = Number(this.state.player.episode) + 1;
        this.hideNextEpisodePrompt();
        this.playEpisode(nextEp, null);
    }

    // --- Alternate Cuts / Extended Editions (Watch Page Selector) ---

    async loadMovieEditions(id, type, data) {
        const container = document.getElementById('editionControl');
        if (!container) return;

        const numId = Number(id);
        const curatedGroup = (typeof MOVIE_EDITION_GROUPS !== 'undefined' ? MOVIE_EDITION_GROUPS : [])
            .find(g => g.editions.some(ed => Number(ed.id) === numId && ed.type === type));

        let editions = curatedGroup ? curatedGroup.editions.map(ed => ({ ...ed })) : [];
        const sameIdNote = (type === 'movie' && typeof SAME_ID_EXTENDED_NOTES !== 'undefined')
            ? SAME_ID_EXTENDED_NOTES[numId]
            : null;

        this.state.player.editions = editions;
        this.renderMovieEditions(sameIdNote);

        // If not in curated multi-ID groups, auto-check TMDB for any standalone alternate cut entry
        if (!editions.length && type === 'movie' && data) {
            const baseTitle = (data.original_title || data.title || '').trim();
            if (!baseTitle || baseTitle.length < 3) return;
            try {
                const res = await fetch(`https://api.themoviedb.org/3/search/movie?api_key=${CONFIG.TMDB_KEY}&query=${encodeURIComponent(baseTitle)}&language=en-US`);
                if (!res.ok) return;
                const json = await res.json();
                const normBase = baseTitle.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                const cutRe = /\b(extended|director'?s?\s*cut|final\s*cut|ultimate\s*(cut|edition)|special\s*edition|encore|more\s*fun\s*stuff|snyder|unrated|redux|noir|black\s*(&|and)\s*chrome|donner\s*cut|rogue\s*cut)\b/i;

                const discovered = (json.results || []).filter(r => {
                    if (!r || Number(r.id) === numId) return false;
                    const t = (r.original_title || r.title || '').trim();
                    const normT = t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                    return normT.startsWith(normBase) && cutRe.test(t);
                }).slice(0, 3);

                // Ignore stale response if user navigated away
                if (Number(this.state.player?.id) !== numId) return;

                if (discovered.length) {
                    const tr = this.state.settings.language === 'tr';
                    editions = [
                        {
                            id: numId,
                            type: 'movie',
                            tr: 'Orijinal Sürüm',
                            en: 'Original Cut',
                            badge: data.runtime ? `${data.runtime} dk` : ''
                        },
                        ...discovered.map(r => {
                            const rawT = r.original_title || r.title || '';
                            const shortCut = rawT.replace(new RegExp(`^${baseTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[:–—-]?\\s*`, 'i'), '').trim() || rawT;
                            return {
                                id: r.id,
                                type: 'movie',
                                tr: shortCut,
                                en: shortCut,
                                badge: (r.release_date || '').slice(0, 4) || (tr ? 'Özel' : 'Alt')
                            };
                        })
                    ];
                    this.state.player.editions = editions;
                    this.renderMovieEditions(sameIdNote);
                }
            } catch (e) {
                console.warn('Alternate cut lookup skipped:', e);
            }
        }
    }

    renderMovieEditions(sameIdNote = null) {
        const container = document.getElementById('editionControl');
        const chipsEl = document.getElementById('editionChips');
        const noteEl = document.getElementById('editionNote');
        if (!container || !chipsEl || !noteEl) return;

        const tr = this.state.settings.language === 'tr';
        const editions = this.state.player?.editions || [];
        const activeEmbedId = Number(this.state.player?.embedId || this.state.player?.id);
        const activeEmbedType = this.state.player?.embedType || this.state.player?.type;

        if (!editions.length && !sameIdNote) {
            container.style.display = 'none';
            return;
        }

        container.style.display = 'flex';

        if (editions.length) {
            chipsEl.style.display = 'flex';
            chipsEl.innerHTML = editions.map(ed => {
                const isActive = Number(ed.id) === activeEmbedId && ed.type === activeEmbedType;
                const label = tr ? (ed.tr || ed.en) : (ed.en || ed.tr);
                const badge = ed.badge ? `<span class="edition-badge">${this.escapeHtml(ed.badge)}</span>` : '';
                return `
                    <button type="button" class="edition-chip ${isActive ? 'active' : ''}"
                        onclick="app.selectMovieEdition(${ed.id}, '${ed.type}')">
                        <span>${this.escapeHtml(label)}</span>
                        ${badge}
                    </button>`;
            }).join('');
        } else {
            chipsEl.style.display = 'none';
            chipsEl.innerHTML = '';
        }

        if (sameIdNote) {
            noteEl.style.display = 'block';
            const noteText = tr ? sameIdNote.tr : sameIdNote.en;
            noteEl.innerHTML = `<i class="fas fa-circle-info"></i> <strong>${this.escapeHtml(noteText)}</strong> — ${tr
                ? 'Bu sürüm TMDB ve kaynaklarda ayrı bir ID yerine aynı film altında barındırılır; farklı sürüm için oynatıcı içi sunucu değiştirebilirsin.'
                : 'Hosted under the same TMDB ID on embed servers; try switching servers inside the player for the extended rip.'}`;
        } else {
            noteEl.style.display = 'none';
            noteEl.innerHTML = '';
        }
    }

    selectMovieEdition(editionId, editionType) {
        const targetId = Number(editionId);
        const currentEmbedId = Number(this.state.player.embedId || this.state.player.id);
        const currentEmbedType = this.state.player.embedType || this.state.player.type;
        if (targetId === currentEmbedId && editionType === currentEmbedType) return;

        // Switching between movie <-> TV miniseries (e.g. Hateful Eight Theatrical <-> 4-Ep Extended)
        if (editionType !== this.state.player.type) {
            this.playMovie(targetId, editionType);
            return;
        }

        this.state.player.embedId = targetId;
        this.state.player.embedType = editionType;
        this.state.player.selectedSubUrl = '';

        const tr = this.state.settings.language === 'tr';
        const chosen = (this.state.player.editions || []).find(ed => Number(ed.id) === targetId);
        if (chosen) {
            const label = tr ? (chosen.tr || chosen.en) : (chosen.en || chosen.tr);
            this.showToast(tr ? `Sürüm değiştirildi: ${label}` : `Switched cut: ${label}`, 'fa-film');
        }

        this.renderMovieEditions();
        this.updatePlayerSrc();
    }

    updatePlayerSrc() {
        const iframe = document.getElementById('moviePlayer');
        const { id, type, embedId, embedType, season, episode, source, selectedSubUrl } = this.state.player;
        const activeId = embedId || id;
        const activeType = embedType || type;

        // Check saved resume timestamp (>15s and <93% watched)
        const savedProg = this.getSavedProgress(activeType, activeId, season, episode);
        const resumeSec = (savedProg && savedProg.time > 15 && (!savedProg.pct || savedProg.pct < 93))
            ? savedProg.time
            : 0;

        // Save recently played
        if (this.state.currentMovieData && this.state.currentMovieData.id === id) {
            const meta = this.state.currentMovieData;
            const prevEntry = this.state.recentlyPlayed.find(r => r.id === id);
            let list = this.state.recentlyPlayed.filter(r => r.id !== id);
            list.unshift({
                id, type, season, episode,
                timestamp: Date.now(),
                title: meta.original_title || meta.original_name || meta.title || meta.name || '',
                poster_path: meta.poster_path || '',
                progressPct: savedProg?.pct ?? (prevEntry && prevEntry.season == season && prevEntry.episode == episode ? prevEntry.progressPct || 0 : 0),
                resumeAt: savedProg?.time ?? 0,
                duration: savedProg?.duration ?? 0
            });
            if (list.length > 30) list = list.slice(0, 30);
            this.state.recentlyPlayed = list;
            this.saveRecentlyPlayed();
            if (this.state.currentView === 'search') this.renderRecentlyPlayed();
        }

        let embedUrl = '';
        const s = season;
        const e = episode;
        const theme = '6366f1';
        const autoPlayNum = this.state.settings.autoPlay ? '1' : '0';
        const autoTrSub = this.state.settings.autoTurkishSub;

        if (source === 'superembed') {
            let url = activeType === 'movie'
                ? `https://multiembed.mov/?video_id=${activeId}&tmdb=1`
                : `https://multiembed.mov/?video_id=${activeId}&tmdb=1&s=${s}&e=${e}`;
            const subToInject = selectedSubUrl || (autoTrSub && this.state.player.trSubs?.[0]?.url) || '';
            if (subToInject) {
                url += `&sub_url=${encodeURIComponent(subToInject)}&sub_label=Turkce`;
            }
            embedUrl = url;
        } else if (source === 'vidprime') {
            let params = `autoplay=${autoPlayNum}&theme=${theme}`;
            if (resumeSec > 0) params += `&t=${resumeSec}`;
            embedUrl = activeType === 'movie'
                ? `https://vidprime.top/movie/${activeId}?${params}`
                : `https://vidprime.top/tv/${activeId}/${s}/${e}?${params}`;
        } else if (source === 'vidzee') {
            embedUrl = activeType === 'movie'
                ? `https://player.vidzee.wtf/embed/movie/${activeId}`
                : `https://player.vidzee.wtf/embed/tv/${activeId}/${s}/${e}`;
        } else if (source === 'mapple') {
            embedUrl = activeType === 'movie'
                ? `https://mapple.fun/watch/movie/${activeId}`
                : `https://mapple.fun/watch/tv/${activeId}-${s}-${e}`;
        } else {
            // Default: VidSrc (official main domain vidsrc.sh)
            // Uses ds_lang=tr,tur for built-in UTF-8 Turkish tracks, and sub_url when user picks a specific UTF-8 track
            let params = `autoplay=${autoPlayNum}`;
            if (autoTrSub) params += '&ds_lang=tr,tur';
            if (resumeSec > 0) params += `&startAt=${resumeSec}`;
            if (selectedSubUrl) {
                params += `&sub_url=${encodeURIComponent(selectedSubUrl)}&sub_label=${encodeURIComponent('Türkçe (UTF-8)')}&sub_lang=tr`;
            }
            embedUrl = activeType === 'movie'
                ? `https://vidsrc.sh/embed/movie/${activeId}?${params}`
                : `https://vidsrc.sh/embed/tv/${activeId}/${s}/${e}?${params}&autonext=1`;
        }

        if (resumeSec > 0 && (source === 'vidsrc' || source === 'vidprime')) {
            const tr = this.state.settings.language === 'tr';
            this.showToast(
                tr ? `Kaldığın yerden devam ediliyor (${this.formatClock(resumeSec)})` : `Resuming from ${this.formatClock(resumeSec)}`,
                'fa-play-circle'
            );
        }

        if (iframe) {
            iframe.src = embedUrl;
        }
    }

    togglePlayerFullscreen() {
        const wrapper = document.getElementById('videoWrapper');
        if (!wrapper) return;

        const fsElement = document.fullscreenElement || document.webkitFullscreenElement;
        if (fsElement) {
            if (document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
            return;
        }

        if (wrapper.classList.contains('pseudo-fullscreen')) {
            this.exitPlayerFullscreen();
            return;
        }

        const enterPseudo = () => {
            wrapper.classList.add('pseudo-fullscreen');
            document.body.style.overflow = 'hidden';
        };

        if (wrapper.requestFullscreen) {
            wrapper.requestFullscreen().catch(enterPseudo);
        } else if (wrapper.webkitRequestFullscreen) {
            try {
                wrapper.webkitRequestFullscreen();
            } catch (e) {
                enterPseudo();
            }
        } else {
            enterPseudo();
        }
    }

    exitPlayerFullscreen() {
        const wrapper = document.getElementById('videoWrapper');
        if (wrapper?.classList.contains('pseudo-fullscreen')) {
            wrapper.classList.remove('pseudo-fullscreen');
            document.body.style.overflow = '';
        }
        const fsElement = document.fullscreenElement || document.webkitFullscreenElement;
        if (fsElement) {
            if (document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
        }
    }
}
