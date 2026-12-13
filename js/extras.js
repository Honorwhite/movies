// Extra cinema features: Personal 1-10 ratings, Watch Date editor, Trailer modal,
// Cast/Director filmography modal, Personal Recommendations shelf, and Yearly Wrapped PNG card.
// Attached to CineTrack in js/app.js.
class ExtrasMethods {

    // =========================================================================
    // 1. PERSONAL 1-10 RATING & WATCH DATE EDITOR
    // =========================================================================

    getUserRating(id) {
        if (!this.state.userRatings) return 0;
        return Number(this.state.userRatings[String(id)] || this.state.userRatings[id] || 0);
    }

    setUserRating(id, score) {
        if (!this.state.userRatings) this.state.userRatings = {};
        const key = String(id);
        const current = Number(this.state.userRatings[key] || 0);
        const tr = this.state.settings.language === 'tr';

        if (current === Number(score)) {
            delete this.state.userRatings[key];
            this.showToast(tr ? 'Puan kaldırıldı' : 'Rating cleared', 'fa-star');
        } else {
            this.state.userRatings[key] = Number(score);
            this.showToast(tr ? `Puanın kaydedildi: ${score}/10` : `Rated ${score}/10`, 'fa-star');
        }

        if (this.state.user) {
            localStorage.setItem(`ct_${this.state.user}_userRatings`, JSON.stringify(this.state.userRatings));
        }
        this.syncWithCloud();
        this.updateWatchPersonalPanel();

        // Refresh visible list views so rating badges update immediately
        if (this.state.currentView === 'watched') this.renderUserList('watched');
        if (this.state.currentView === 'watchlist') this.renderUserList('watchlist');
    }

    toDateInputValue(ts) {
        if (!ts) return '';
        const d = new Date(ts);
        if (Number.isNaN(d.getTime())) return '';
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    parseLocalDateInput(dateStr) {
        if (!dateStr) return null;
        const parts = dateStr.split('-').map(Number);
        if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
        // Midday local time avoids any DST/UTC date shifting
        return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
    }

    getWatchDateForCurrentPlayer() {
        const { id, type, season, episode } = this.state.player || {};
        if (!id) return { canEdit: false, ts: null, label: '' };
        const tr = this.state.settings.language === 'tr';

        if (type === 'tv') {
            const epKey = `${season}_${episode}`;
            const rec = this.state.watchedEpisodes?.[id];
            const isWatched = Array.isArray(rec?.episodes) && rec.episodes.includes(epKey);
            const ts = (rec?.times && rec.times[epKey]) || (isWatched ? rec?.datedAt : null) || null;
            return {
                canEdit: isWatched,
                ts,
                epKey,
                label: tr ? `S${season}E${episode} İzleme Tarihi` : `S${season}E${episode} Watch Date`
            };
        }

        const movie = (this.state.watched || []).find(m => Number(m.id) === Number(id));
        return {
            canEdit: !!movie,
            ts: movie?.watched_at || null,
            epKey: null,
            label: tr ? 'İzleme Tarihi' : 'Watch Date'
        };
    }

    setCurrentWatchDate(dateStr) {
        const { id, type, season, episode } = this.state.player || {};
        if (!id) return;
        const ts = this.parseLocalDateInput(dateStr);
        if (!ts) return;
        const epKey = type === 'tv' ? `${season}_${episode}` : null;
        this.updateItemWatchDate(type, id, ts, epKey);
    }

    updateItemWatchDate(type, id, ts, epKey = null) {
        const tr = this.state.settings.language === 'tr';
        if (type === 'tv' && epKey) {
            if (!this.state.watchedEpisodes) this.state.watchedEpisodes = {};
            const rec = this.state.watchedEpisodes[id];
            if (!rec) return;
            if (!rec.times || typeof rec.times !== 'object') rec.times = {};
            const keys = Array.isArray(epKey) ? epKey : [epKey];
            keys.forEach(k => { rec.times[k] = ts; });
            this.saveWatchedEpisodes();
        } else {
            const movie = (this.state.watched || []).find(m => Number(m.id) === Number(id));
            if (!movie) return;
            movie.watched_at = ts;
            this.saveMovieData();
        }
        this.renderStats();
        this.updateWatchPersonalPanel();
        this.showToast(tr ? 'İzleme tarihi güncellendi' : 'Watch date updated', 'fa-calendar-check');
    }

    renderWatchPersonalPanelHtml() {
        const { id } = this.state.player || {};
        if (!id) return '';
        const tr = this.state.settings.language === 'tr';
        const rating = this.getUserRating(id);
        const dateInfo = this.getWatchDateForCurrentPlayer();
        const todayMax = this.toDateInputValue(Date.now());
        const dateVal = this.toDateInputValue(dateInfo.ts);

        const ratingButtons = Array.from({ length: 10 }, (_, idx) => {
            const n = idx + 1;
            const isSelected = rating === n;
            const isFilled = rating >= n;
            return `<button type="button" class="user-rate-btn ${isFilled ? 'filled' : ''} ${isSelected ? 'selected' : ''}" onclick="app.setUserRating(${id}, ${n})" title="${n}/10">${n}</button>`;
        }).join('');

        return `
            <div class="personal-panel-grid">
                <div class="personal-rating-block">
                    <div class="personal-block-head">
                        <span class="personal-block-title"><i class="fas fa-award"></i> ${tr ? 'Senin Puanın' : 'Your Rating'}</span>
                        <span class="personal-rating-readout">${rating > 0 ? `${rating} / 10` : (tr ? 'Puanlanmadı' : 'Not rated')}</span>
                    </div>
                    <div class="user-rating-bar">${ratingButtons}</div>
                </div>
                <div class="personal-date-block">
                    <div class="personal-block-head">
                        <span class="personal-block-title"><i class="fas fa-calendar-day"></i> ${dateInfo.label}</span>
                    </div>
                    ${dateInfo.canEdit
                        ? `<input type="date" class="watch-date-input" value="${dateVal}" max="${todayMax}" onchange="app.setCurrentWatchDate(this.value)">`
                        : `<span class="watch-date-hint">${tr
                            ? (this.state.player.type === 'tv' ? 'Tarih düzenlemek için bölümü izlendi işaretle' : 'Tarih düzenlemek için "İzledim" olarak işaretle')
                            : (this.state.player.type === 'tv' ? 'Mark this episode watched to edit its date' : 'Mark as Watched to edit the date')}</span>`}
                </div>
            </div>`;
    }

    updateWatchPersonalPanel() {
        const el = document.getElementById('watchPersonalPanel');
        if (el) el.innerHTML = this.renderWatchPersonalPanelHtml();
    }

    // Modal for editing watch date directly from the Stats Infographic
    openDateEditModal(type, id, title, currentTs, episodesCsv = '') {
        const modal = document.getElementById('dateEditModal');
        const body = document.getElementById('dateEditModalBody');
        if (!modal || !body) return;

        const tr = this.state.settings.language === 'tr';
        const epKeys = episodesCsv ? episodesCsv.split(',').filter(Boolean) : [];
        this._pendingDateEdit = { type, id, epKeys };

        const dateVal = this.toDateInputValue(currentTs || Date.now());
        const todayMax = this.toDateInputValue(Date.now());
        const epBadge = epKeys.length ? ` (${this.formatEpisodeRange(epKeys)})` : '';

        body.innerHTML = `
            <p class="date-edit-target"><strong>${this.escapeHtml(title)}</strong>${epBadge}</p>
            <label class="date-edit-label" for="statsDateEditInput">${tr ? 'Yeni İzleme Tarihi' : 'New Watch Date'}</label>
            <input type="date" id="statsDateEditInput" class="watch-date-input full" value="${dateVal}" max="${todayMax}">
            <div class="date-edit-actions">
                <button type="button" class="action-btn-main" onclick="app.closeDateEditModal()">${tr ? 'Vazgeç' : 'Cancel'}</button>
                <button type="button" class="action-btn-main active" onclick="app.saveDateEditModal()">
                    <i class="fas fa-check"></i> ${tr ? 'Kaydet' : 'Save'}
                </button>
            </div>`;
        modal.style.display = 'flex';
    }

    saveDateEditModal() {
        const pending = this._pendingDateEdit;
        const input = document.getElementById('statsDateEditInput');
        if (!pending || !input || !input.value) return;
        const ts = this.parseLocalDateInput(input.value);
        if (!ts) return;
        this.updateItemWatchDate(pending.type, pending.id, ts, pending.epKeys.length ? pending.epKeys : null);
        this.closeDateEditModal();
    }

    closeDateEditModal() {
        const modal = document.getElementById('dateEditModal');
        if (modal) modal.style.display = 'none';
        this._pendingDateEdit = null;
    }

    // =========================================================================
    // 2. OFFICIAL TRAILER MODAL
    // =========================================================================

    openTrailerModal() {
        const key = this.state.player?.trailerKey;
        const modal = document.getElementById('trailerModal');
        const frame = document.getElementById('trailerIframe');
        const titleEl = document.getElementById('trailerModalTitle');
        if (!key || !modal || !frame) return;

        const meta = this.state.currentMovieData;
        const tr = this.state.settings.language === 'tr';
        if (titleEl) {
            const name = meta?.original_title || meta?.original_name || meta?.title || meta?.name || '';
            titleEl.textContent = `${name} — ${tr ? 'Resmi Fragman' : 'Official Trailer'}`;
        }
        frame.src = `https://www.youtube.com/embed/${encodeURIComponent(key)}?autoplay=1&rel=0`;
        modal.style.display = 'flex';
    }

    closeTrailerModal() {
        const modal = document.getElementById('trailerModal');
        const frame = document.getElementById('trailerIframe');
        if (frame) frame.src = '';
        if (modal) modal.style.display = 'none';
    }

    // =========================================================================
    // 3. PERSON (ACTOR / DIRECTOR) FILMOGRAPHY MODAL
    // =========================================================================

    async openPersonModal(personId) {
        const modal = document.getElementById('personModal');
        const content = document.getElementById('personModalContent');
        if (!modal || !content || !personId) return;

        const tr = this.state.settings.language === 'tr';
        modal.style.display = 'flex';
        content.innerHTML = `<div class="person-loading"><i class="fas fa-spinner fa-spin"></i> ${tr ? 'Filmografi yükleniyor...' : 'Loading filmography...'}</div>`;

        try {
            const apiLang = tr ? 'tr-TR' : 'en-US';
            const res = await fetch(`https://api.themoviedb.org/3/person/${personId}?api_key=${CONFIG.TMDB_KEY}&language=${apiLang}&append_to_response=combined_credits`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const person = await res.json();

            if (!person.biography && apiLang !== 'en-US') {
                try {
                    const enRes = await fetch(`https://api.themoviedb.org/3/person/${personId}?api_key=${CONFIG.TMDB_KEY}&language=en-US`);
                    if (enRes.ok) {
                        const enData = await enRes.json();
                        if (enData.biography) person.biography = enData.biography;
                    }
                } catch (_) {}
            }

            // Combine cast and director/creator crew credits without duplicates
            const creditMap = new Map();
            const addCredit = (item, role, isCrew) => {
                if (!item || !item.id || !item.poster_path) return;
                if (item.media_type !== 'movie' && item.media_type !== 'tv') return;
                const key = `${item.media_type}_${item.id}`;
                const existing = creditMap.get(key);
                if (!existing) {
                    creditMap.set(key, {
                        id: item.id,
                        type: item.media_type,
                        title: item.original_title || item.original_name || item.title || item.name || '',
                        poster: item.poster_path,
                        year: (item.release_date || item.first_air_date || '').slice(0, 4),
                        rating: Number(item.vote_average || 0),
                        popularity: Number(item.popularity || 0) + Math.min(Number(item.vote_count || 0) / 50, 80),
                        roles: role ? [role] : [],
                        isDirected: isCrew
                    });
                } else {
                    if (role && !existing.roles.includes(role)) existing.roles.push(role);
                    if (isCrew) existing.isDirected = true;
                }
            };

            (person.combined_credits?.cast || []).forEach(c => addCredit(c, c.character || '', false));
            (person.combined_credits?.crew || [])
                .filter(c => c.job === 'Director' || c.job === 'Creator' || c.job === 'Executive Producer' || c.job === 'Writer')
                .forEach(c => addCredit(c, c.job, c.job === 'Director' || c.job === 'Creator'));

            const credits = [...creditMap.values()].sort((a, b) => b.popularity - a.popularity);
            this._activePersonData = { person, credits, filter: 'all' };
            this.renderPersonModalBody();
        } catch (e) {
            console.error('Person modal error:', e);
            content.innerHTML = `<div class="person-loading">${tr ? 'Kişi bilgileri alınamadı.' : 'Could not load person details.'}</div>`;
        }
    }

    filterPersonCredits(filter) {
        if (!this._activePersonData) return;
        this._activePersonData.filter = filter;
        this.renderPersonModalBody();
    }

    renderPersonModalBody() {
        const content = document.getElementById('personModalContent');
        if (!content || !this._activePersonData) return;

        const { person, credits, filter } = this._activePersonData;
        const tr = this.state.settings.language === 'tr';

        const movieCount = credits.filter(c => c.type === 'movie').length;
        const tvCount = credits.filter(c => c.type === 'tv').length;
        const dirCount = credits.filter(c => c.isDirected).length;

        const filtered = credits.filter(c => {
            if (filter === 'movie') return c.type === 'movie';
            if (filter === 'tv') return c.type === 'tv';
            if (filter === 'directed') return c.isDirected;
            return true;
        }).slice(0, 48);

        const photoHtml = person.profile_path
            ? `<img src="${CONFIG.BASE_IMG + person.profile_path}" alt="${this.escapeHtml(person.name)}">`
            : `<div class="person-avatar-fb"><i class="fas fa-user"></i></div>`;

        const bioText = person.biography
            ? (person.biography.length > 380 ? person.biography.slice(0, 380) + '…' : person.biography)
            : '';

        const deptMap = { Acting: tr ? 'Oyuncu' : 'Actor', Directing: tr ? 'Yönetmen' : 'Director', Writing: tr ? 'Senarist' : 'Writer', Production: tr ? 'Yapımcı' : 'Producer' };
        const dept = deptMap[person.known_for_department] || person.known_for_department || '';

        const cardsHtml = filtered.map(c => {
            const isWatched = this.isInList('watched', c.id);
            const isWatchlist = this.isInList('watchlist', c.id);
            const roleText = c.roles.slice(0, 2).join(' · ');
            return `
                <div class="person-credit-card" onclick="app.closePersonModal(); app.playMovie(${c.id}, '${c.type}')">
                    <div class="person-credit-poster">
                        <img src="${CONFIG.MODAL_IMG + c.poster}" alt="${this.escapeHtml(c.title)}" loading="lazy">
                        ${c.rating > 0 ? `<span class="person-credit-score"><i class="fas fa-star"></i> ${c.rating.toFixed(1)}</span>` : ''}
                        <span class="person-credit-type">${c.type === 'tv' ? (tr ? 'Dizi' : 'TV') : (tr ? 'Film' : 'Movie')}</span>
                        ${isWatched ? `<span class="similar-status watched"><i class="fas fa-check"></i></span>`
                            : (isWatchlist ? `<span class="similar-status watchlist"><i class="fas fa-bookmark"></i></span>` : '')}
                    </div>
                    <div class="person-credit-info">
                        <div class="person-credit-title" title="${this.escapeHtml(c.title)}">${this.escapeHtml(c.title)}</div>
                        <div class="person-credit-sub">${c.year || '—'}${roleText ? ` · ${this.escapeHtml(roleText)}` : ''}</div>
                        <div class="person-credit-actions">
                            <button type="button" class="col-action-btn ${isWatched ? 'active' : ''}"
                                onclick="event.stopPropagation(); app.toggleList('watched', ${c.id}, '${c.type}').then(() => app.renderPersonModalBody())">
                                <i class="fas fa-check"></i>
                            </button>
                            <button type="button" class="col-action-btn ${isWatchlist ? 'active' : ''}"
                                onclick="event.stopPropagation(); app.toggleList('watchlist', ${c.id}, '${c.type}').then(() => app.renderPersonModalBody())">
                                <i class="fas fa-bookmark"></i>
                            </button>
                        </div>
                    </div>
                </div>`;
        }).join('');

        content.innerHTML = `
            <div class="person-hero">
                <div class="person-photo">${photoHtml}</div>
                <div class="person-meta">
                    <h3>${this.escapeHtml(person.name)}</h3>
                    <div class="person-tags">
                        ${dept ? `<span class="detail-genre-chip">${this.escapeHtml(dept)}</span>` : ''}
                        ${person.birthday ? `<span class="person-meta-pill"><i class="fas fa-cake-candles"></i> ${this.escapeHtml(person.birthday)}</span>` : ''}
                        ${person.place_of_birth ? `<span class="person-meta-pill"><i class="fas fa-location-dot"></i> ${this.escapeHtml(person.place_of_birth)}</span>` : ''}
                    </div>
                    ${bioText ? `<p class="person-bio">${this.escapeHtml(bioText)}</p>` : ''}
                </div>
            </div>
            <div class="person-filter-bar">
                <button type="button" class="source-chip ${filter === 'all' ? 'active' : ''}" onclick="app.filterPersonCredits('all')">
                    ${tr ? 'Tümü' : 'All'} (${credits.length})
                </button>
                ${movieCount ? `<button type="button" class="source-chip ${filter === 'movie' ? 'active' : ''}" onclick="app.filterPersonCredits('movie')">
                    ${tr ? 'Filmler' : 'Movies'} (${movieCount})
                </button>` : ''}
                ${tvCount ? `<button type="button" class="source-chip ${filter === 'tv' ? 'active' : ''}" onclick="app.filterPersonCredits('tv')">
                    ${tr ? 'Diziler' : 'TV Shows'} (${tvCount})
                </button>` : ''}
                ${dirCount ? `<button type="button" class="source-chip ${filter === 'directed' ? 'active' : ''}" onclick="app.filterPersonCredits('directed')">
                    ${tr ? 'Yönetmen / Yaratıcı' : 'Directed / Created'} (${dirCount})
                </button>` : ''}
            </div>
            <div class="person-credits-grid">
                ${cardsHtml || `<p class="ins-note">${tr ? 'Yapım bulunamadı.' : 'No credits found.'}</p>`}
            </div>`;
    }

    closePersonModal() {
        const modal = document.getElementById('personModal');
        if (modal) modal.style.display = 'none';
    }

    // =========================================================================
    // 4. PERSONALIZED RECOMMENDATIONS SHELF (HOME / DISCOVER)
    // =========================================================================

    async renderPersonalRecommendations(forceRefresh = false) {
        const section = document.getElementById('personalRecsSection');
        const container = document.getElementById('personalRecsResults');
        const subEl = document.getElementById('personalRecsSub');
        if (!section || !container) return;

        // Hide during search, catalog browsing, or active advanced filters
        if (this.state.isSearching || this.state.currentCatalog || this.hasActiveDiscoverFilters?.()) {
            section.style.display = 'none';
            return;
        }

        const watched = this.state.watched || [];
        if (watched.length === 0) {
            section.style.display = 'none';
            return;
        }

        const tr = this.state.settings.language === 'tr';

        // Use cached recommendations unless forced or empty
        if (!forceRefresh && this._personalRecsCache?.items?.length) {
            this._paintPersonalRecs(section, container, subEl, this._personalRecsCache, tr);
            return;
        }

        // Prioritize titles with high personal rating (8-10), then high TMDB score / recent
        const rankedSeeds = [...watched]
            .filter(i => i && i.id)
            .sort((a, b) => {
                const urA = this.getUserRating(a.id);
                const urB = this.getUserRating(b.id);
                if (urA !== urB) return urB - urA;
                return Number(b.vote_average || 0) - Number(a.vote_average || 0);
            });

        const topPool = rankedSeeds.slice(0, Math.min(12, rankedSeeds.length));
        const shuffled = forceRefresh ? [...topPool].sort(() => Math.random() - 0.5) : topPool;
        const seeds = shuffled.slice(0, 3);
        if (!seeds.length) {
            section.style.display = 'none';
            return;
        }

        try {
            const responses = await Promise.all(seeds.map(async seed => {
                const type = this.isTvItem(seed) ? 'tv' : 'movie';
                const res = await fetch(`https://api.themoviedb.org/3/${type}/${seed.id}/recommendations?api_key=${CONFIG.TMDB_KEY}&language=en-US&page=1`);
                if (!res.ok) return [];
                const data = await res.json();
                return (data.results || []).map(r => ({ ...r, media_type: r.media_type || type }));
            }));

            const seenIds = new Set();
            const merged = [];
            responses.flat().forEach(item => {
                if (!item || !item.id || !item.poster_path) return;
                if (seenIds.has(item.id)) return;
                if (this.isInList('watched', item.id) || this.isInList('watchlist', item.id) || this.isInList('ignored', item.id)) return;
                seenIds.add(item.id);
                merged.push(item);
            });

            merged.sort((a, b) => Number(b.vote_average || 0) - Number(a.vote_average || 0));
            const topItems = merged.slice(0, 16);

            if (!topItems.length) {
                section.style.display = 'none';
                return;
            }

            const seedNames = seeds.slice(0, 2).map(s => s.original_title || s.original_name || s.title || s.name).filter(Boolean);
            this._personalRecsCache = { items: topItems, seedNames };
            this._paintPersonalRecs(section, container, subEl, this._personalRecsCache, tr);
        } catch (e) {
            console.warn('Personal recommendations failed:', e);
            section.style.display = 'none';
        }
    }

    _paintPersonalRecs(section, container, subEl, cache, tr) {
        const freshItems = cache.items.filter(item =>
            !this.isInList('watched', item.id) && !this.isInList('watchlist', item.id) && !this.isInList('ignored', item.id)
        );
        if (!freshItems.length) {
            section.style.display = 'none';
            return;
        }

        section.style.display = 'block';
        if (subEl && cache.seedNames.length) {
            subEl.textContent = tr
                ? `${cache.seedNames.join(' & ')} izlemelerine göre`
                : `Because you watched ${cache.seedNames.join(' & ')}`;
        }

        container.innerHTML = freshItems.map(movie => {
            const mType = movie.media_type || 'movie';
            const title = movie.original_title || movie.original_name || movie.title || movie.name || '';
            const year = (movie.release_date || movie.first_air_date || '').split('-')[0];
            const score = typeof movie.vote_average === 'number' && movie.vote_average > 0 ? movie.vote_average.toFixed(1) : '—';
            return `
                <div class="movie-card rec-shelf-card" onclick="app.playMovie(${movie.id}, '${mType}')">
                    <div class="poster-wrapper">
                        <img class="movie-poster" src="${CONFIG.BASE_IMG + movie.poster_path}" alt="${this.escapeHtml(title)}" loading="lazy">
                        <div class="movie-info">
                            <div class="movie-title">${this.escapeHtml(title)}</div>
                            <div class="movie-meta">
                                <span class="movie-rating"><i class="fas fa-star"></i> ${score}</span>
                                <span>${year}</span>
                            </div>
                        </div>
                    </div>
                    <div class="card-footer">
                        <button class="action-btn-flat" onclick="event.stopPropagation(); app.toggleList('watchlist', ${movie.id}, '${mType}').then(() => app.renderPersonalRecommendations(false))" title="${tr ? 'Sırada' : 'Watchlist'}">
                            <i class="fas fa-bookmark"></i> <span>${tr ? 'Sırada' : 'Watchlist'}</span>
                        </button>
                        <button class="action-btn-flat" onclick="event.stopPropagation(); app.toggleList('watched', ${movie.id}, '${mType}').then(() => app.renderPersonalRecommendations(false))" title="${tr ? 'İzledim' : 'Watched'}">
                            <i class="fas fa-check"></i>
                        </button>
                    </div>
                </div>`;
        }).join('');
    }

    // =========================================================================
    // 5. SHAREABLE YEARLY WRAPPED SUMMARY CARD (CANVAS PNG)
    // =========================================================================

    openWrappedModal(year = null) {
        const modal = document.getElementById('wrappedModal');
        if (!modal) return;

        const { events } = this.collectWatchEvents();
        const nowYear = new Date().getFullYear();
        const yearSet = new Set([nowYear, ...events.map(e => new Date(e.ts).getFullYear())]);
        const availableYears = [...yearSet].sort((a, b) => b - a);
        const targetYear = year ? Number(year) : availableYears[0];

        const select = document.getElementById('wrappedYearSelect');
        if (select) {
            select.innerHTML = availableYears.map(y => `<option value="${y}" ${y === targetYear ? 'selected' : ''}>${y}</option>`).join('');
        }

        this._wrappedYear = targetYear;
        modal.style.display = 'flex';
        this.renderWrappedCanvas(targetYear);
    }

    closeWrappedModal() {
        const modal = document.getElementById('wrappedModal');
        if (modal) modal.style.display = 'none';
    }

    loadCorsImage(url) {
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = url;
        });
    }

    drawRoundedRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    async renderWrappedCanvas(year) {
        const canvas = document.getElementById('wrappedCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = 1080;
        const H = 1350;
        canvas.width = W;
        canvas.height = H;

        const tr = this.state.settings.language === 'tr';
        const { events } = this.collectWatchEvents();
        const yearEvents = events.filter(e => new Date(e.ts).getFullYear() === Number(year));
        const { movies, episodes, minutes: totalMinutes } = this.countMoviesAndEpisodes(yearEvents);

        const monthTotals = Array(12).fill(0);
        const activeDays = new Set();
        yearEvents.forEach(e => {
            const d = new Date(e.ts);
            monthTotals[d.getMonth()] += e.minutes || 1;
            activeDays.add(`${d.getMonth()}-${d.getDate()}`);
        });

        let peakMonthIdx = -1;
        let peakMonthVal = 0;
        monthTotals.forEach((v, idx) => {
            if (v > peakMonthVal) { peakMonthVal = v; peakMonthIdx = idx; }
        });
        const peakMonthName = peakMonthIdx >= 0
            ? new Date(year, peakMonthIdx, 1).toLocaleDateString(tr ? 'tr-TR' : 'en-US', { month: 'long' })
            : '—';

        // Top genres for titles watched in this year (fallback to all watched if few)
        const allKnown = [...(this.state.watched || []), ...(this.state.watchlist || [])];
        const yearItemIds = new Set(yearEvents.map(e => String(e.id)));
        const genreSourceItems = yearItemIds.size > 0
            ? allKnown.filter(i => yearItemIds.has(String(i.id)))
            : (this.state.watched || []);
        const genreCounts = {};
        genreSourceItems.forEach(item => {
            const ids = (item.genres && item.genres.length)
                ? item.genres.map(g => ({ id: g.id, name: g.name }))
                : (item.genre_ids || []).map(id => ({ id, name: '' }));
            ids.forEach(g => {
                if (!genreCounts[g.id]) genreCounts[g.id] = { id: g.id, name: g.name, count: 0 };
                genreCounts[g.id].count++;
            });
        });
        const topGenres = Object.values(genreCounts).sort((a, b) => b.count - a.count).slice(0, 3);

        // Unique titles for poster collage (prioritize user's highest-rated titles from that year)
        const uniqueTitles = this.groupWatchEvents(yearEvents)
            .sort((a, b) => (this.getUserRating(b.id) - this.getUserRating(a.id)) || (b.minutes - a.minutes))
            .slice(0, 5);

        // Preload poster images via CORS (graceful null fallback if blocked)
        const posterImgs = await Promise.all(uniqueTitles.map(it =>
            it.poster ? this.loadCorsImage(`https://image.tmdb.org/t/p/w342${it.poster}`) : Promise.resolve(null)
        ));

        // 1. Background gradient & nebula glows
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#090916');
        bg.addColorStop(0.5, '#110d29');
        bg.addColorStop(1, '#071422');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        const glow1 = ctx.createRadialGradient(180, 180, 10, 180, 180, 480);
        glow1.addColorStop(0, 'rgba(139, 92, 246, 0.36)');
        glow1.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = glow1;
        ctx.fillRect(0, 0, W, H);

        const glow2 = ctx.createRadialGradient(920, 960, 10, 920, 960, 520);
        glow2.addColorStop(0, 'rgba(6, 182, 212, 0.25)');
        glow2.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.fillStyle = glow2;
        ctx.fillRect(0, 0, W, H);

        // Subtle outer card border
        this.drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 38);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 2. Header badge & brand
        ctx.fillStyle = '#a78bfa';
        ctx.font = '800 26px Outfit, system-ui, sans-serif';
        ctx.fillText('CINETRACK WRAPPED', 84, 118);

        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
        ctx.font = '700 26px Outfit, system-ui, sans-serif';
        ctx.fillText(this.state.user ? `@${this.state.user}` : '', W - 84, 118);
        ctx.textAlign = 'left';

        // Big Year Title
        const yearGrad = ctx.createLinearGradient(84, 140, 500, 250);
        yearGrad.addColorStop(0, '#ffffff');
        yearGrad.addColorStop(0.55, '#c4b5fd');
        yearGrad.addColorStop(1, '#67e8f9');
        ctx.fillStyle = yearGrad;
        ctx.font = '900 116px Outfit, system-ui, sans-serif';
        ctx.fillText(String(year), 80, 232);

        ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
        ctx.font = '500 28px Outfit, system-ui, sans-serif';
        ctx.fillText(tr ? 'Yıllık Sinema & Dizi Özeti' : 'Yearly Movie & TV Recap', 84, 276);

        // 3. Hero Total Watch Time Card
        this.drawRoundedRect(ctx, 80, 314, W - 160, 178, 28);
        const heroFill = ctx.createLinearGradient(80, 314, W - 80, 492);
        heroFill.addColorStop(0, 'rgba(139, 92, 246, 0.28)');
        heroFill.addColorStop(1, 'rgba(6, 182, 212, 0.16)');
        ctx.fillStyle = heroFill;
        ctx.fill();
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.42)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#c4b5fd';
        ctx.font = '700 22px Outfit, system-ui, sans-serif';
        ctx.fillText(tr ? 'TOPLAM İZLEME SÜRESİ' : 'TOTAL WATCH TIME', 120, 362);

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 72px Outfit, system-ui, sans-serif';
        ctx.fillText(this.formatMinutes(totalMinutes), 118, 444);

        const eqDays = (totalMinutes / 1440).toFixed(1);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#67e8f9';
        ctx.font = '700 26px Outfit, system-ui, sans-serif';
        ctx.fillText(tr ? `≈ ${eqDays} gün aralıksız` : `≈ ${eqDays} days non-stop`, W - 120, 440);
        ctx.textAlign = 'left';

        // 4. 4 KPI Boxes
        const kpis = [
            { label: tr ? 'FİLM' : 'MOVIES', val: String(movies), color: '#c4b5fd' },
            { label: tr ? 'BÖLÜM' : 'EPISODES', val: String(episodes), color: '#67e8f9' },
            { label: tr ? 'AKTİF GÜN' : 'ACTIVE DAYS', val: String(activeDays.size), color: '#6ee7b7' },
            { label: tr ? 'EN YOĞUN AY' : 'PEAK MONTH', val: peakMonthName.charAt(0).toUpperCase() + peakMonthName.slice(1), color: '#f9a8d4' }
        ];
        const kpiW = (W - 160 - 54) / 4;
        kpis.forEach((k, i) => {
            const x = 80 + i * (kpiW + 18);
            const y = 516;
            this.drawRoundedRect(ctx, x, y, kpiW, 128, 22);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
            ctx.font = '700 18px Outfit, system-ui, sans-serif';
            ctx.fillText(k.label, x + 22, y + 42);

            ctx.fillStyle = k.color;
            ctx.font = k.val.length > 7 ? '800 28px Outfit, system-ui, sans-serif' : '900 44px Outfit, system-ui, sans-serif';
            ctx.fillText(k.val, x + 22, y + 98);
        });

        // 5. 12-Month Mini Bar Chart + Top 3 Genres side-by-side
        const chartY = 674;
        const chartH = 228;
        // Left: Monthly Rhythm
        this.drawRoundedRect(ctx, 80, chartY, 540, chartH, 24);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.038)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 22px Outfit, system-ui, sans-serif';
        ctx.fillText(tr ? 'Aylık İzleme Ritmi' : 'Monthly Rhythm', 108, chartY + 42);

        const maxM = Math.max(1, ...monthTotals);
        const barAreaY = chartY + 66;
        const barAreaH = 114;
        for (let m = 0; m < 12; m++) {
            const bx = 112 + m * 41;
            const bw = 24;
            this.drawRoundedRect(ctx, bx, barAreaY, bw, barAreaH, 6);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.fill();

            if (monthTotals[m] > 0) {
                const bh = Math.max(12, Math.round((monthTotals[m] / maxM) * barAreaH));
                this.drawRoundedRect(ctx, bx, barAreaY + barAreaH - bh, bw, bh, 6);
                const bGrad = ctx.createLinearGradient(bx, barAreaY, bx, barAreaY + barAreaH);
                bGrad.addColorStop(0, '#67e8f9');
                bGrad.addColorStop(1, '#8b5cf6');
                ctx.fillStyle = bGrad;
                ctx.fill();
            }

            const mLbl = new Date(year, m, 1).toLocaleDateString(tr ? 'tr-TR' : 'en-US', { month: 'short' }).slice(0, 3);
            ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
            ctx.font = '600 15px Outfit, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(mLbl, bx + bw / 2, chartY + 206);
        }
        ctx.textAlign = 'left';

        // Right: Top 3 Genres
        this.drawRoundedRect(ctx, 642, chartY, 358, chartH, 24);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.038)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 22px Outfit, system-ui, sans-serif';
        ctx.fillText(tr ? 'Favori Türler' : 'Top Genres', 670, chartY + 42);

        const maxG = topGenres.length ? topGenres[0].count : 1;
        topGenres.forEach((g, idx) => {
            const gy = chartY + 78 + idx * 48;
            const gName = this.genreName(g.id, g.name) || '—';
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '700 20px Outfit, system-ui, sans-serif';
            ctx.fillText(gName, 670, gy);

            ctx.textAlign = 'right';
            ctx.fillStyle = '#a78bfa';
            ctx.fillText(`${g.count}`, 972, gy);
            ctx.textAlign = 'left';

            this.drawRoundedRect(ctx, 670, gy + 10, 302, 12, 6);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
            ctx.fill();

            this.drawRoundedRect(ctx, 670, gy + 10, Math.max(24, Math.round((g.count / maxG) * 302)), 12, 6);
            const gGrad = ctx.createLinearGradient(670, gy, 972, gy);
            gGrad.addColorStop(0, '#8b5cf6');
            gGrad.addColorStop(1, '#ec4899');
            ctx.fillStyle = gGrad;
            ctx.fill();
        });

        // 6. Top 5 Poster Collage
        const posterSectionY = 934;
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 24px Outfit, system-ui, sans-serif';
        ctx.fillText(tr ? `${year} Öne Çıkan Yapımlar` : `${year} Highlight Titles`, 84, posterSectionY + 22);

        const cardW = 168;
        const cardH = 248;
        const gap = 20;
        if (uniqueTitles.length) {
            uniqueTitles.forEach((it, idx) => {
                const px = 80 + idx * (cardW + gap);
                const py = posterSectionY + 44;
                ctx.save();
                this.drawRoundedRect(ctx, px, py, cardW, cardH, 16);
                ctx.clip();
                const img = posterImgs[idx];
                if (img) {
                    ctx.drawImage(img, px, py, cardW, cardH);
                } else {
                    ctx.fillStyle = 'rgba(139, 92, 246, 0.22)';
                    ctx.fillRect(px, py, cardW, cardH);
                    ctx.fillStyle = '#e2e8f0';
                    ctx.font = '700 18px Outfit, system-ui, sans-serif';
                    ctx.fillText((it.title || '').slice(0, 14), px + 14, py + cardH / 2);
                }
                ctx.restore();

                this.drawRoundedRect(ctx, px, py, cardW, cardH, 16);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
                ctx.lineWidth = 2;
                ctx.stroke();

                const ur = this.getUserRating(it.id);
                if (ur > 0) {
                    this.drawRoundedRect(ctx, px + 10, py + 10, 62, 30, 10);
                    ctx.fillStyle = 'rgba(6, 7, 13, 0.82)';
                    ctx.fill();
                    ctx.fillStyle = '#fbbf24';
                    ctx.font = '800 17px Outfit, system-ui, sans-serif';
                    ctx.fillText(`★ ${ur}`, px + 20, py + 31);
                }
            });
        } else {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
            ctx.font = '500 24px Outfit, system-ui, sans-serif';
            ctx.fillText(tr ? 'Bu yıl için tarihli izleme kaydı bulunmuyor.' : 'No dated watch entries for this year yet.', 84, posterSectionY + 110);
        }

        // 7. Footer
        ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
        ctx.font = '600 20px Outfit, system-ui, sans-serif';
        ctx.fillText('cinetrack · personal cinema tracker', 84, H - 72);
        ctx.textAlign = 'right';
        ctx.fillText(new Date().toLocaleDateString(tr ? 'tr-TR' : 'en-US'), W - 84, H - 72);
        ctx.textAlign = 'left';
    }

    downloadWrappedCard() {
        const canvas = document.getElementById('wrappedCanvas');
        if (!canvas) return;
        const tr = this.state.settings.language === 'tr';
        try {
            const url = canvas.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = url;
            a.download = `cinetrack-wrapped-${this._wrappedYear || new Date().getFullYear()}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            this.showToast(tr ? 'Yıllık özet kartı indirildi!' : 'Yearly summary card downloaded!', 'fa-download');
        } catch (e) {
            console.error('Wrapped export error:', e);
            this.showToast(tr ? 'Görsel dışa aktarılamadı' : 'Could not export image', 'fa-exclamation-circle');
        }
    }

    async shareWrappedCard() {
        const canvas = document.getElementById('wrappedCanvas');
        if (!canvas) return;
        const tr = this.state.settings.language === 'tr';
        if (!navigator.share || !canvas.toBlob) {
            this.downloadWrappedCard();
            return;
        }
        canvas.toBlob(async (blob) => {
            if (!blob) return this.downloadWrappedCard();
            const file = new File([blob], `cinetrack-wrapped-${this._wrappedYear}.png`, { type: 'image/png' });
            try {
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        title: `CineTrack Wrapped ${this._wrappedYear}`,
                        text: tr ? `${this._wrappedYear} CineTrack izleme özetim!` : `My ${this._wrappedYear} CineTrack watch recap!`,
                        files: [file]
                    });
                } else {
                    this.downloadWrappedCard();
                }
            } catch (_) {}
        }, 'image/png');
    }
}
