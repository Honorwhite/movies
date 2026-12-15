// Discover page: TMDB genres, trending, search, catalogs, result grid
// These methods are attached to CineTrack in js/app.js.
class DiscoverMethods {
    async fetchGenres() {
        try {
            const [mRes, tRes] = await Promise.all([
                fetch(`https://api.themoviedb.org/3/genre/movie/list?api_key=${CONFIG.TMDB_KEY}&language=en-US`),
                fetch(`https://api.themoviedb.org/3/genre/tv/list?api_key=${CONFIG.TMDB_KEY}&language=en-US`)
            ]);
            const [mList, tList] = await Promise.all([mRes.json(), tRes.json()]);

            [...mList.genres, ...tList.genres].forEach(g => {
                this.state.genres[g.id] = g.name;
            });
        } catch (e) {
            console.error('Genre fetch error:', e);
        }
    }

    hasActiveDiscoverFilters() {
        const f = this.state.discoverFilters;
        if (!f) return false;
        return f.type !== 'all' || !!f.genre || !!f.decade || !!f.minRating || !!f.maxRuntime || !!f.language || f.sortBy !== 'popularity.desc';
    }

    countActiveDiscoverFilters() {
        const f = this.state.discoverFilters;
        if (!f) return 0;
        let c = 0;
        if (f.type !== 'all') c++;
        if (f.genre) c++;
        if (f.decade) c++;
        if (f.minRating) c++;
        if (f.maxRuntime) c++;
        if (f.language) c++;
        if (f.sortBy && f.sortBy !== 'popularity.desc') c++;
        return c;
    }

    toggleAdvancedFilters() {
        if (!this.state.discoverFilters) return;
        this.state.discoverFilters.open = !this.state.discoverFilters.open;
        this.renderAdvancedFiltersUI();
    }

    setDiscoverFilter(key, value) {
        if (!this.state.discoverFilters) return;
        this.state.discoverFilters[key] = value;
        // Selecting advanced filters switches out of preset catalog
        if (this.hasActiveDiscoverFilters()) {
            this.state.currentCatalog = null;
            this.renderCatalogs();
        }
        this.state.page = 1;
        this.state.trending = [];
        this.state.isSearching = false;
        this.renderAdvancedFiltersUI();
        this.renderRecentlyPlayed();
        this.renderWatchlistSpotlightBanner();
        this.renderPersonalRecommendations?.();

        const lang = this.state.settings.language;
        const gridTitle = document.getElementById('gridTitle');
        if (gridTitle) {
            gridTitle.textContent = this.hasActiveDiscoverFilters()
                ? (lang === 'tr' ? 'Filtrelenmiş Keşfet' : 'Filtered Discover')
                : TRANSLATIONS[lang].suggested;
        }
        this.fetchTrending(false);
    }

    resetDiscoverFilters() {
        this.state.discoverFilters = {
            open: this.state.discoverFilters?.open || false,
            type: 'all',
            genre: '',
            decade: '',
            minRating: '',
            maxRuntime: '',
            language: '',
            sortBy: 'popularity.desc'
        };
        this.state.page = 1;
        this.state.trending = [];
        this.renderAdvancedFiltersUI();
        this.renderRecentlyPlayed();
        this.renderWatchlistSpotlightBanner();
        this.renderPersonalRecommendations?.();
        const lang = this.state.settings.language;
        const gridTitle = document.getElementById('gridTitle');
        if (gridTitle) gridTitle.textContent = TRANSLATIONS[lang].suggested;
        this.fetchTrending(false);
    }

    renderAdvancedFiltersUI() {
        const panel = document.getElementById('advFiltersPanel');
        const toggleBtn = document.getElementById('advFiltersToggle');
        const f = this.state.discoverFilters;
        if (!panel || !f) return;

        const tr = this.state.settings.language === 'tr';
        const activeCount = this.countActiveDiscoverFilters();

        if (toggleBtn) {
            toggleBtn.classList.toggle('active', f.open || activeCount > 0);
            toggleBtn.innerHTML = `<i class="fas fa-sliders"></i> <span>${tr ? 'Gelişmiş Filtreler' : 'Advanced Filters'}</span>${activeCount > 0 ? `<span class="adv-filter-badge">${activeCount}</span>` : ''}`;
        }

        panel.style.display = f.open ? 'grid' : 'none';
        if (!f.open) return;

        const movieGenres = [
            { id: '28', tr: 'Aksiyon', en: 'Action' },
            { id: '12', tr: 'Macera', en: 'Adventure' },
            { id: '16', tr: 'Animasyon', en: 'Animation' },
            { id: '35', tr: 'Komedi', en: 'Comedy' },
            { id: '80', tr: 'Suç', en: 'Crime' },
            { id: '99', tr: 'Belgesel', en: 'Documentary' },
            { id: '18', tr: 'Dram', en: 'Drama' },
            { id: '14', tr: 'Fantastik', en: 'Fantasy' },
            { id: '27', tr: 'Korku', en: 'Horror' },
            { id: '9648', tr: 'Gizem', en: 'Mystery' },
            { id: '10749', tr: 'Romantik', en: 'Romance' },
            { id: '878', tr: 'Bilim Kurgu', en: 'Sci-Fi' },
            { id: '53', tr: 'Gerilim', en: 'Thriller' }
        ];

        panel.innerHTML = `
            <div class="adv-filter-field">
                <label>${tr ? 'Tür (Format)' : 'Type'}</label>
                <select onchange="app.setDiscoverFilter('type', this.value)">
                    <option value="all" ${f.type === 'all' ? 'selected' : ''}>${tr ? 'Film & Dizi' : 'Movies & TV'}</option>
                    <option value="movie" ${f.type === 'movie' ? 'selected' : ''}>${tr ? 'Sadece Film' : 'Movies Only'}</option>
                    <option value="tv" ${f.type === 'tv' ? 'selected' : ''}>${tr ? 'Sadece Dizi' : 'TV Only'}</option>
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Kategori' : 'Genre'}</label>
                <select onchange="app.setDiscoverFilter('genre', this.value)">
                    <option value="">${tr ? 'Tümü' : 'All'}</option>
                    ${movieGenres.map(g => `<option value="${g.id}" ${f.genre === g.id ? 'selected' : ''}>${tr ? g.tr : g.en}</option>`).join('')}
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Dönem / Yıl' : 'Decade / Year'}</label>
                <select onchange="app.setDiscoverFilter('decade', this.value)">
                    <option value="">${tr ? 'Tüm Yıllar' : 'Any Year'}</option>
                    <option value="current" ${f.decade === 'current' ? 'selected' : ''}>${new Date().getFullYear()}</option>
                    <option value="2020s" ${f.decade === '2020s' ? 'selected' : ''}>2020 – ${new Date().getFullYear()}</option>
                    <option value="2010s" ${f.decade === '2010s' ? 'selected' : ''}>2010 – 2019</option>
                    <option value="2000s" ${f.decade === '2000s' ? 'selected' : ''}>2000 – 2009</option>
                    <option value="1990s" ${f.decade === '1990s' ? 'selected' : ''}>1990 – 1999</option>
                    <option value="classic" ${f.decade === 'classic' ? 'selected' : ''}>${tr ? 'Klasikler (<1990)' : 'Classics (<1990)'}</option>
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Min. TMDB Puanı' : 'Min Rating'}</label>
                <select onchange="app.setDiscoverFilter('minRating', this.value)">
                    <option value="">${tr ? 'Fark Etmez' : 'Any'}</option>
                    <option value="6" ${f.minRating === '6' ? 'selected' : ''}>6.0+</option>
                    <option value="7" ${f.minRating === '7' ? 'selected' : ''}>7.0+</option>
                    <option value="7.5" ${f.minRating === '7.5' ? 'selected' : ''}>7.5+</option>
                    <option value="8" ${f.minRating === '8' ? 'selected' : ''}>8.0+</option>
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Süre (Film)' : 'Runtime (Movie)'}</label>
                <select onchange="app.setDiscoverFilter('maxRuntime', this.value)" ${f.type === 'tv' ? 'disabled' : ''}>
                    <option value="">${tr ? 'Fark Etmez' : 'Any'}</option>
                    <option value="90" ${f.maxRuntime === '90' ? 'selected' : ''}>≤ 90 ${tr ? 'dk (Kısa)' : 'min (Short)'}</option>
                    <option value="120" ${f.maxRuntime === '120' ? 'selected' : ''}>≤ 120 ${tr ? 'dk' : 'min'}</option>
                    <option value="150plus" ${f.maxRuntime === '150plus' ? 'selected' : ''}>150+ ${tr ? 'dk (Epik)' : 'min (Epic)'}</option>
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Orijinal Dil' : 'Original Language'}</label>
                <select onchange="app.setDiscoverFilter('language', this.value)">
                    <option value="">${tr ? 'Tüm Diller' : 'All Languages'}</option>
                    <option value="tr" ${f.language === 'tr' ? 'selected' : ''}>Türkçe</option>
                    <option value="en" ${f.language === 'en' ? 'selected' : ''}>English</option>
                    <option value="ko" ${f.language === 'ko' ? 'selected' : ''}>${tr ? 'Korece' : 'Korean'}</option>
                    <option value="ja" ${f.language === 'ja' ? 'selected' : ''}>${tr ? 'Japonca' : 'Japanese'}</option>
                    <option value="fr" ${f.language === 'fr' ? 'selected' : ''}>${tr ? 'Fransızca' : 'French'}</option>
                    <option value="es" ${f.language === 'es' ? 'selected' : ''}>${tr ? 'İspanyolca' : 'Spanish'}</option>
                    <option value="de" ${f.language === 'de' ? 'selected' : ''}>${tr ? 'Almanca' : 'German'}</option>
                    <option value="it" ${f.language === 'it' ? 'selected' : ''}>${tr ? 'İtalyanca' : 'Italian'}</option>
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Sıralama' : 'Sort By'}</label>
                <select onchange="app.setDiscoverFilter('sortBy', this.value)">
                    <option value="popularity.desc" ${f.sortBy === 'popularity.desc' ? 'selected' : ''}>${tr ? 'Popülerlik' : 'Popularity'}</option>
                    <option value="vote_average.desc" ${f.sortBy === 'vote_average.desc' ? 'selected' : ''}>${tr ? 'En Yüksek Puan' : 'Highest Rated'}</option>
                    <option value="release_date.desc" ${f.sortBy === 'release_date.desc' ? 'selected' : ''}>${tr ? 'En Yeni' : 'Newest'}</option>
                </select>
            </div>
            ${activeCount > 0 ? `
            <div class="adv-filter-actions">
                <button type="button" class="adv-filter-reset" onclick="app.resetDiscoverFilters()">
                    <i class="fas fa-rotate-left"></i> ${tr ? 'Filtreleri Sıfırla' : 'Reset Filters'}
                </button>
            </div>` : ''}
        `;
    }

    buildDiscoverQuery(mediaType) {
        const f = this.state.discoverFilters || {};
        const params = new URLSearchParams();
        params.set('api_key', CONFIG.TMDB_KEY);
        params.set('language', 'en-US');
        params.set('page', String(this.state.page));

        let sortBy = f.sortBy || 'popularity.desc';
        if (sortBy === 'release_date.desc') {
            sortBy = mediaType === 'tv' ? 'first_air_date.desc' : 'primary_release_date.desc';
        }
        params.set('sort_by', sortBy);

        const minVotes = sortBy === 'vote_average.desc' ? 500 : (f.language === 'tr' ? 20 : 120);
        params.set('vote_count.gte', String(minVotes));

        if (f.genre) {
            // Map movie-only genre IDs to TV equivalents when querying TV
            const tvGenreMap = { '28': '10759', '12': '10759', '878': '10765', '14': '10765' };
            params.set('with_genres', mediaType === 'tv' ? (tvGenreMap[f.genre] || f.genre) : f.genre);
        }
        if (f.minRating) params.set('vote_average.gte', f.minRating);
        if (f.language) params.set('with_original_language', f.language);

        const datePrefix = mediaType === 'tv' ? 'first_air_date' : 'primary_release_date';
        const nowYear = new Date().getFullYear();
        if (f.decade === 'current') {
            params.set(`${datePrefix}.gte`, `${nowYear}-01-01`);
            params.set(`${datePrefix}.lte`, `${nowYear}-12-31`);
        } else if (f.decade === '2020s') {
            params.set(`${datePrefix}.gte`, '2020-01-01');
        } else if (f.decade === '2010s') {
            params.set(`${datePrefix}.gte`, '2010-01-01');
            params.set(`${datePrefix}.lte`, '2019-12-31');
        } else if (f.decade === '2000s') {
            params.set(`${datePrefix}.gte`, '2000-01-01');
            params.set(`${datePrefix}.lte`, '2009-12-31');
        } else if (f.decade === '1990s') {
            params.set(`${datePrefix}.gte`, '1990-01-01');
            params.set(`${datePrefix}.lte`, '1999-12-31');
        } else if (f.decade === 'classic') {
            params.set(`${datePrefix}.lte`, '1989-12-31');
        }

        if (mediaType === 'movie' && f.maxRuntime) {
            if (f.maxRuntime === '150plus') params.set('with_runtime.gte', '150');
            else params.set('with_runtime.lte', f.maxRuntime);
        }

        return `https://api.themoviedb.org/3/discover/${mediaType}?${params.toString()}`;
    }

    async fetchTrending(append = false) {
        if (this.state.isLoading) return;
        this.state.isLoading = true;

        try {
            let newResults = [];

            if (this.hasActiveDiscoverFilters()) {
                const f = this.state.discoverFilters;
                // Runtime filter applies to movies only
                const effectiveType = f.maxRuntime && f.type === 'all' ? 'movie' : f.type;
                if (effectiveType === 'movie' || effectiveType === 'tv') {
                    const res = await fetch(this.buildDiscoverQuery(effectiveType));
                    const data = await res.json();
                    newResults = (data.results || []).map(m => ({ ...m, media_type: effectiveType }));
                } else {
                    const [mRes, tRes] = await Promise.all([
                        fetch(this.buildDiscoverQuery('movie')),
                        fetch(this.buildDiscoverQuery('tv'))
                    ]);
                    const [mData, tData] = await Promise.all([mRes.json(), tRes.json()]);
                    const movies = (mData.results || []).map(m => ({ ...m, media_type: 'movie' }));
                    const tv = (tData.results || []).map(t => ({ ...t, media_type: 'tv' }));
                    const interleaved = [];
                    const maxLen = Math.max(movies.length, tv.length);
                    for (let i = 0; i < maxLen; i++) {
                        if (movies[i]) interleaved.push(movies[i]);
                        if (tv[i]) interleaved.push(tv[i]);
                    }
                    newResults = interleaved;
                }
            } else if (this.state.currentCatalog) {
                // Fetch specific catalog with pagination
                const catalog = CATALOGS.find(c => c.id === this.state.currentCatalog);
                if (catalog) {
                    const connector = catalog.endpoint.includes('?') ? '&' : '?';
                    const url = `https://api.themoviedb.org/3/${catalog.endpoint}${connector}api_key=${CONFIG.TMDB_KEY}&page=${this.state.page}&language=en-US`;
                    const res = await fetch(url);
                    const data = await res.json();
                    if (data.results) {
                        newResults = data.results.map(m => ({ ...m, media_type: m.media_type || catalog.type }));
                    }
                }
            } else {
                // Fetch popular movies and TV shows for mixed suggested feed
                const [mRes, tRes] = await Promise.all([
                    fetch(`https://api.themoviedb.org/3/discover/movie?api_key=${CONFIG.TMDB_KEY}&sort_by=popularity.desc&vote_count.gte=1500&with_original_language=en|fr|de|it|es|ko|ja&page=${this.state.page}&language=en-US`),
                    fetch(`https://api.themoviedb.org/3/discover/tv?api_key=${CONFIG.TMDB_KEY}&sort_by=popularity.desc&vote_count.gte=1000&with_original_language=en|fr|de|it|es|ko|ja&page=${this.state.page}&language=en-US`)
                ]);

                const [mData, tData] = await Promise.all([mRes.json(), tRes.json()]);

                const movies = (mData.results || []).map(m => ({ ...m, media_type: 'movie' }));
                const tv = (tData.results || []).map(t => ({ ...t, media_type: 'tv' }));

                const interleaved = [];
                const maxLen = Math.max(movies.length, tv.length);
                for (let i = 0; i < maxLen; i++) {
                    if (movies[i]) interleaved.push(movies[i]);
                    if (tv[i]) interleaved.push(tv[i]);
                }
                newResults = interleaved;
            }

            // Filter out existing trending results to avoid duplicates in DOM
            const filteredResults = newResults.filter(item =>
                !this.state.trending.some(existing => existing.id === item.id)
            );

            if (append) {
                this.state.trending = [...this.state.trending, ...filteredResults];
                this.renderGrid(filteredResults);
            } else {
                this.state.trending = filteredResults;
                this.renderGrid(this.state.trending, 'searchResults', true);
            }

            this.state.page++;
        } catch (e) {
            console.error('Fetch error:', e);
        } finally {
            this.state.isLoading = false;
        }
    }

    async searchMovies(query) {
        if (!query) {
            this.state.isSearching = false;
            this.state.page = 1;
            this.renderGrid(this.state.trending, 'searchResults', true);
            document.getElementById('gridTitle').textContent = TRANSLATIONS[this.state.settings.language].suggested;
            this.renderRecentlyPlayed();
            this.renderWatchlistSpotlightBanner();
            this.renderPersonalRecommendations?.();
            return;
        }

        this.state.isSearching = true;
        this.renderWatchlistSpotlightBanner();
        this.renderPersonalRecommendations?.();
        try {
            const res = await fetch(`https://api.themoviedb.org/3/search/multi?api_key=${CONFIG.TMDB_KEY}&query=${encodeURIComponent(query)}&language=en-US`);
            const data = await res.json();
            this.state.search = data.results.filter(movie => !this.isInList('ignored', movie.id));
            this.renderGrid(this.state.search);
            document.getElementById('gridTitle').textContent = `"${query}" ${TRANSLATIONS[this.state.settings.language].searchResults}`;

            // Clear catalog selection on search
            this.state.currentCatalog = null;
            this.renderCatalogs();
            this.renderRecentlyPlayed();
            this.renderWatchlistSpotlightBanner();
        } catch (e) {
            console.error('Search error:', e);
        }
    }

    renderCatalogs() {
        const container = document.getElementById('genreChips');
        if (!container) return;

        const lang = this.state.settings.language;

        container.innerHTML = CATALOGS.map(cat => `
            <button class="chip ${this.state.currentCatalog === cat.id ? 'active' : ''}" 
                    onclick="app.fetchCatalog('${cat.id}')">
                <i class="fas ${cat.icon}"></i>
                <span>${cat[lang]}</span>
            </button>
        `).join('');
    }

    async fetchCatalog(catalogId) {
        if (this.state.isLoading) return;

        // If clicking the same active catalog, toggle back to trending mixed feed
        if (this.state.currentCatalog === catalogId) {
            this.state.currentCatalog = null;
        } else {
            this.state.currentCatalog = catalogId;
        }

        this.state.page = 1;
        this.state.trending = [];
        this.state.isSearching = false;
        if (this.state.discoverFilters && this.hasActiveDiscoverFilters()) {
            this.state.discoverFilters = {
                open: false,
                type: 'all',
                genre: '',
                decade: '',
                minRating: '',
                maxRuntime: '',
                language: '',
                sortBy: 'popularity.desc'
            };
        }

        const lang = this.state.settings.language;
        const catalog = CATALOGS.find(c => c.id === this.state.currentCatalog);
        document.getElementById('gridTitle').textContent = catalog ? catalog[lang] : TRANSLATIONS[lang].suggested;

        this.renderCatalogs();
        this.renderAdvancedFiltersUI();
        this.renderRecentlyPlayed();
        this.renderWatchlistSpotlightBanner();
        this.renderPersonalRecommendations?.();

        // Clear search input
        const searchInput = document.getElementById('movieSearch');
        if (searchInput) searchInput.value = '';
        const clearBtn = document.getElementById('clearSearch');
        if (clearBtn) clearBtn.style.display = 'none';

        window.scrollTo({ top: 0, behavior: 'smooth' });
        await this.fetchTrending(false);
    }

    renderGrid(movies, containerId = 'searchResults', clear = false) {
        const container = document.getElementById(containerId);
        if (!container) return;

        // Use DocumentFragment for better performance
        const fragment = document.createDocumentFragment();

        const lang = this.state.settings.language;

        movies.forEach(movie => {
            if (!movie.poster_path) return;
            const isIgnored = this.isInList('ignored', movie.id);
            const isSearchGrid = containerId === 'searchResults' && this.state.isSearching;
            if (isIgnored && !isSearchGrid) return;

            const isAdded = this.isInList('watched', movie.id) || this.isInList('watchlist', movie.id);

            // Only hide from discovery (trending) section, not search results
            if (containerId === 'searchResults' && !this.state.isSearching && isAdded) return;

            let footerHtml = '';
            const mType = movie.media_type || 'movie';

            // Check if unreleased
            const releaseDate = movie.release_date || movie.first_air_date;
            const isUnreleased = releaseDate && new Date(releaseDate) > new Date();
            const userScore = this.getUserRating ? this.getUserRating(movie.id) : 0;
            const userRatingBadge = (containerId === 'watchedList' && userScore > 0)
                ? `<div class="user-score-pill" title="${lang === 'tr' ? 'Senin puanın' : 'Your rating'}"><i class="fas fa-award"></i> ${userScore}/10</div>`
                : '';
            const badgeHtml = (isUnreleased ? `<div class="movie-badge">${TRANSLATIONS[lang].comingSoon}</div>` : '') + userRatingBadge;

            if (containerId === 'searchResults') {
                const tr_watched = lang === 'tr' ? 'İzledim' : 'Watched';
                const tr_watchlist = lang === 'tr' ? 'Sırada' : 'Watchlist';
                const tr_hide = isIgnored ? (lang === 'tr' ? 'Öner' : 'Unhide') : (lang === 'tr' ? 'Gizle' : 'Hide');

                footerHtml = `
                    <button class="action-btn-flat ${this.isInList('watched', movie.id) ? 'active' : ''}" onclick="event.stopPropagation(); app.toggleList('watched', ${movie.id}, '${mType}')" title="${tr_watched}">
                        <i class="fas fa-check"></i> <span>${tr_watched}</span>
                    </button>
                    <button class="action-btn-flat ${this.isInList('watchlist', movie.id) ? 'active' : ''}" onclick="event.stopPropagation(); app.toggleList('watchlist', ${movie.id}, '${mType}')" title="${tr_watchlist}">
                        <i class="fas fa-bookmark"></i> <span>${tr_watchlist}</span>
                    </button>
                    <button class="action-btn-flat ${isIgnored ? 'active' : ''}" onclick="event.stopPropagation(); app.toggleList('ignored', ${movie.id}, '${mType}')" title="${tr_hide}">
                        <i class="fas ${isIgnored ? 'fa-eye' : 'fa-eye-slash'}"></i> <span>${tr_hide}</span>
                    </button>
                `;
            } else if (containerId === 'watchlist') {
                const tr_watched = lang === 'tr' ? 'İzledim' : 'Watched';
                const tr_remove = lang === 'tr' ? 'Kaldır' : 'Remove';

                footerHtml = `
                    <button class="action-btn-flat" onclick="event.stopPropagation(); app.moveToWatched(${movie.id}, '${mType}')" title="${tr_watched}">
                        <i class="fas fa-check"></i> <span>${tr_watched}</span>
                    </button>
                    <button class="action-btn-flat" onclick="event.stopPropagation(); app.toggleList('watchlist', ${movie.id}, '${mType}')" title="${tr_remove}">
                        <i class="fas fa-trash"></i> <span>${tr_remove}</span>
                    </button>
                `;
            } else if (containerId === 'watchedList') {
                const tr_remove = lang === 'tr' ? 'Kaldır' : 'Remove';
                footerHtml = `
                    <button class="action-btn-flat" onclick="event.stopPropagation(); app.toggleList('watched', ${movie.id}, '${mType}')" title="${tr_remove}">
                        <i class="fas fa-trash"></i> <span>${tr_remove}</span>
                    </button>
                `;
            }

            const card = document.createElement('div');
            card.className = `movie-card ${isAdded ? 'is-added' : ''} ${isUnreleased ? 'is-unreleased' : ''}`;
            card.dataset.id = movie.id;
            const scoreText = (typeof movie.vote_average === 'number' && movie.vote_average > 0)
                ? movie.vote_average.toFixed(1)
                : '—';
            card.innerHTML = `
                <div class="poster-wrapper">
                    ${badgeHtml}
                    <img class="movie-poster" src="${CONFIG.BASE_IMG + movie.poster_path}" alt="${movie.original_title || movie.original_name || movie.title || movie.name}" loading="lazy">
                    <div class="movie-info">
                        <div class="movie-title">${movie.original_title || movie.original_name || movie.title || movie.name}</div>
                        <div class="movie-meta">
                            <span class="movie-rating"><i class="fas fa-star"></i> ${scoreText}</span>
                            <span>${(movie.release_date || movie.first_air_date || '').split('-')[0]}</span>
                        </div>
                        <div class="movie-genres">
                            ${((movie.genres && movie.genres.length > 0)
                                ? movie.genres.slice(0, 2).map(g => typeof g === 'object' ? (g.name || g.tr || g.en) : g).filter(Boolean)
                                : (movie.genre_ids || []).slice(0, 2).map(id => this.state.genres[id]).filter(Boolean)
                            ).join(' / ')}
                        </div>
                    </div>
                </div>
                <div class="card-footer">
                    ${footerHtml}
                </div>
            `;

            card.onclick = () => {
                if (isUnreleased) return;
                this.playMovie(movie.id, movie.media_type || 'movie');
            };
            fragment.appendChild(card);
        });

        if (clear || this.state.isSearching || containerId !== 'searchResults') {
            container.innerHTML = '';
        }
        container.appendChild(fragment);
    }

    initInfiniteScroll() {
        const trigger = document.getElementById('loadMoreTrigger');
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !this.state.isSearching && !this.state.isLoading && this.state.currentView === 'search') {
                this.fetchTrending(true);
            }
        }, { threshold: 0.1 });

        if (trigger) observer.observe(trigger);
    }
}
