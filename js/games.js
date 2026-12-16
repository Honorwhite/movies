// Games mode powered by IGDB v4 (via Supabase Edge Function `igdb-proxy` or local `dev-server.py`).
// Mirrors CineTrack's movie interface 1-to-1 using the same user account and Supabase sync.
// Attached to CineTrack in js/app.js.

const GAME_CATALOGS = [
    { id: 'igdb_top', tr: 'IGDB Top', en: 'IGDB Top', icon: 'fa-star', where: 'total_rating >= 82 & total_rating_count >= 120', sort: 'total_rating desc' },
    { id: 'new_hot', tr: 'Yeni & Popüler', en: 'New & Popular', icon: 'fa-fire', where: 'first_release_date >= 1704067200 & total_rating_count >= 15', sort: 'total_rating_count desc' },
    { id: 'rpg', tr: 'RPG', en: 'RPG', icon: 'fa-hat-wizard', where: 'genres = (12) & total_rating_count >= 40', sort: 'total_rating desc' },
    { id: 'adventure', tr: 'Macera', en: 'Adventure', icon: 'fa-compass', where: 'genres = (31) & total_rating_count >= 50', sort: 'total_rating desc' },
    { id: 'shooter', tr: 'Nişancı (FPS)', en: 'Shooter', icon: 'fa-crosshairs', where: 'genres = (5) & total_rating_count >= 50', sort: 'total_rating desc' },
    { id: 'action', tr: 'Hack & Slash', en: 'Hack & Slash', icon: 'fa-khanda', where: 'genres = (25) & total_rating_count >= 30', sort: 'total_rating desc' },
    { id: 'strategy', tr: 'Strateji', en: 'Strategy', icon: 'fa-chess', where: 'genres = (15) & total_rating_count >= 35', sort: 'total_rating desc' },
    { id: 'horror', tr: 'Korku', en: 'Horror', icon: 'fa-ghost', where: 'themes = (19) & total_rating_count >= 30', sort: 'total_rating desc' },
    { id: 'indie', tr: 'Indie', en: 'Indie', icon: 'fa-gem', where: 'genres = (32) & total_rating_count >= 45', sort: 'total_rating desc' },
    { id: 'platform', tr: 'Platform', en: 'Platformer', icon: 'fa-person-running', where: 'genres = (8) & total_rating_count >= 40', sort: 'total_rating desc' },
    { id: 'racing', tr: 'Yarış', en: 'Racing', icon: 'fa-flag-checkered', where: 'genres = (10) & total_rating_count >= 30', sort: 'total_rating desc' },
    { id: 'fighting', tr: 'Dövüş', en: 'Fighting', icon: 'fa-hand-fist', where: 'genres = (4) & total_rating_count >= 25', sort: 'total_rating desc' }
];

const GAME_FIELDS = 'id,name,summary,total_rating,total_rating_count,rating,first_release_date,game_type,version_parent,collections.id,collections.name,cover.image_id,artworks.image_id,screenshots.image_id,genres.id,genres.name,platforms.id,platforms.abbreviation,platforms.name,videos.video_id,similar_games';

// Only standalone Main Games (0), Remakes (8), and Remasters (9) — excludes DLCs (1),
// Expansions (2), Bundles (3), Standalone Expansions (4), Mods (5), Episodes (6),
// Seasons (7), Expanded/GOTY Editions (10), Ports (11), Packs (13), Updates (14),
// and any alternate edition pointing to a version_parent.
const GAME_CLEAN_WHERE = 'game_type = (0,8,9) & version_parent = null';
const GAME_EDITION_JUNK_RE = /\b(game of the year|goty|anniversary edition|deluxe edition|digital deluxe|ultimate edition|collector'?s edition|complete edition|gold edition|premium edition|bundle|double pack|triple pack|starter pack|season pass|expansion pass|add-on|soundtrack|artbook)\b/i;

class GamesMethods {
    // =========================================================================
    // 1. MODE SWITCHING (MOVIES <-> GAMES, SAME ACCOUNT)
    // =========================================================================

    applyAppMode() {
        const isGames = this.state.appMode === 'games';
        document.body.classList.toggle('games-mode', isGames);

        const navIcon = document.getElementById('navBrandIcon');
        const navTitle = document.getElementById('navBrandTitle');
        const mobIcon = document.getElementById('mobileBrandIcon');
        const mobTitle = document.getElementById('mobileBrandTitle');
        if (navIcon) navIcon.className = isGames ? 'fas fa-gamepad' : 'fas fa-play';
        if (mobIcon) mobIcon.className = isGames ? 'fas fa-gamepad' : 'fas fa-play';
        if (navTitle) navTitle.textContent = isGames ? 'GameTrack' : 'CineTrack';
        if (mobTitle) mobTitle.textContent = isGames ? 'GameTrack' : 'CineTrack';

        const btnMovies = document.getElementById('modeBtnMovies');
        const btnGames = document.getElementById('modeBtnGames');
        if (btnMovies) btnMovies.classList.toggle('active', !isGames);
        if (btnGames) btnGames.classList.toggle('active', isGames);
    }

    setAppMode(mode) {
        const next = mode === 'games' ? 'games' : 'movies';
        this.state.appMode = next;
        this.safeStorageSet?.('ct_app_mode', next);
        this.applyAppMode();

        const tr = this.state.settings.language === 'tr';
        if (next === 'games') {
            this.switchView('games');
            this.initGamesIfNeeded();
            this.showToast(tr ? 'Oyunlar moduna geçildi' : 'Switched to Games mode', 'fa-gamepad');
        } else {
            this.switchView('search');
            this.showToast(tr ? 'Filmler & Diziler moduna geçildi' : 'Switched to Movies & TV mode', 'fa-film');
        }
    }

    goHome() {
        this.switchView(this.state.appMode === 'games' ? 'games' : 'search');
    }

    initGamesIfNeeded() {
        this.setupGameEventListeners();
        this.renderGameCatalogs();
        this.renderGameAdvancedFiltersUI();
        this.renderGameSpotlightBanner();
        this.renderPersonalGameRecommendations();
        if (!this.state.gameDiscover.length && !this.state.isGameLoading) {
            this.fetchDiscoverGames(false);
        }
    }

    setupGameEventListeners() {
        if (this._gameEventsBound) return;
        this._gameEventsBound = true;

        const input = document.getElementById('gameSearchInput');
        const clearBtn = document.getElementById('clearGameSearch');
        let timer;

        input?.addEventListener('input', (e) => {
            const val = e.target.value;
            if (clearBtn) clearBtn.style.display = val ? 'block' : 'none';
            clearTimeout(timer);
            timer = setTimeout(() => this.searchGames(val), 450);
        });

        clearBtn?.addEventListener('click', () => {
            clearTimeout(timer);
            if (input) input.value = '';
            clearBtn.style.display = 'none';
            this.searchGames('');
        });

        // Infinite scroll for Games Discover
        const trigger = document.getElementById('gameLoadMoreTrigger');
        if (trigger && 'IntersectionObserver' in window) {
            const obs = new IntersectionObserver((entries) => {
                if (
                    entries[0].isIntersecting &&
                    this.state.currentView === 'games' &&
                    !this.state.isGameSearching &&
                    !this.state.isGameLoading
                ) {
                    this.fetchDiscoverGames(true);
                }
            }, { threshold: 0.1 });
            obs.observe(trigger);
        }
    }

    // =========================================================================
    // 2. IGDB API PROXY CLIENT (SUPABASE EDGE FUNCTION + LOCAL DEV FALLBACK)
    // =========================================================================

    igdbCoverUrl(imageId, size = 't_cover_big') {
        if (!imageId) return '';
        return `https://images.igdb.com/igdb/image/upload/${size}/${imageId}.jpg`;
    }

    igdbBackdropUrl(imageId) {
        if (!imageId) return '';
        return `https://images.igdb.com/igdb/image/upload/t_screenshot_huge/${imageId}.jpg`;
    }

    igdbScore10(game) {
        const raw = Number(game?.total_rating || game?.rating || 0);
        return raw > 0 ? (raw / 10).toFixed(1) : '—';
    }

    igdbYear(game) {
        if (!game?.first_release_date) return '';
        return String(new Date(game.first_release_date * 1000).getFullYear());
    }

    isCleanGameEntry(raw) {
        if (!raw || !raw.name) return false;
        if (raw.version_parent != null) return false;
        if (raw.game_type != null && ![0, 8, 9].includes(Number(raw.game_type))) return false;
        const name = String(raw.name);
        const isRemakeOrRemaster = Number(raw.game_type) === 8 || Number(raw.game_type) === 9 || /\b(remake|remaster(ed)?)\b/i.test(name);
        if (!isRemakeOrRemaster && GAME_EDITION_JUNK_RE.test(name)) return false;
        return true;
    }

    normalizeGame(raw) {
        if (!raw) return null;
        const coverId = raw.cover_id || raw.cover?.image_id || '';
        const backdropId =
            raw.backdrop_id ||
            raw.artworks?.[0]?.image_id ||
            raw.screenshots?.[0]?.image_id ||
            '';
        const genres = Array.isArray(raw.genres)
            ? raw.genres.map(g => (typeof g === 'object' ? { id: g.id, name: g.name } : { id: g, name: '' }))
            : [];
        const platforms = Array.isArray(raw.platforms)
            ? raw.platforms.map(p => (typeof p === 'object' ? (p.abbreviation || p.name || '') : String(p))).filter(Boolean)
            : [];
        return {
            id: Number(raw.id),
            name: raw.name || '',
            summary: raw.summary || '',
            storyline: raw.storyline || '',
            total_rating: Number(raw.total_rating || raw.rating || 0),
            total_rating_count: Number(raw.total_rating_count || 0),
            first_release_date: raw.first_release_date || null,
            cover_id: coverId,
            backdrop_id: backdropId,
            genres,
            platforms: [...new Set(platforms)].slice(0, 6),
            screenshots: Array.isArray(raw.screenshots) ? raw.screenshots.map(s => s.image_id || s).filter(Boolean).slice(0, 8) : [],
            artworks: Array.isArray(raw.artworks) ? raw.artworks.map(a => a.image_id || a).filter(Boolean).slice(0, 4) : [],
            videos: Array.isArray(raw.videos) ? raw.videos.map(v => v.video_id || v).filter(Boolean).slice(0, 3) : [],
            similar_games: Array.isArray(raw.similar_games) ? raw.similar_games : [],
            involved_companies: Array.isArray(raw.involved_companies) ? raw.involved_companies : [],
            collections: Array.isArray(raw.collections) ? raw.collections.map(c => (typeof c === 'object' ? { id: c.id, name: c.name } : { id: c, name: '' })).filter(c => c.id) : undefined,
            game_modes: Array.isArray(raw.game_modes) ? raw.game_modes.map(m => m.name || m).filter(Boolean) : [],
            played_at: raw.played_at || null
        };
    }

    async igdbQuery(endpoint, query) {
        const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
        const endpoints = [
            {
                url: `${CONFIG.SUPABASE_URL}/functions/v1/smart-task`,
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': CONFIG.SUPABASE_KEY,
                    'Authorization': `Bearer ${CONFIG.SUPABASE_KEY}`
                }
            }
        ];
        if (isLocal) {
            endpoints.push({
                url: '/api/igdb',
                headers: { 'Content-Type': 'application/json' }
            });
        }

        let lastErr = null;
        for (const ep of endpoints) {
            try {
                const res = await fetch(ep.url, {
                    method: 'POST',
                    headers: ep.headers,
                    body: JSON.stringify({ endpoint, query })
                });
                if (!res.ok) {
                    lastErr = new Error(`IGDB proxy ${res.status}`);
                    continue;
                }
                const data = await res.json();
                if (Array.isArray(data)) {
                    this.hideGameProxyNotice();
                    return data;
                }
                if (data && data.error) {
                    lastErr = new Error(data.error);
                    continue;
                }
                return [];
            } catch (e) {
                lastErr = e;
            }
        }

        this.showGameProxyNotice(lastErr);
        throw lastErr || new Error('IGDB proxy unreachable');
    }

    showGameProxyNotice() {
        const el = document.getElementById('gameProxyNotice');
        if (!el) return;
        const tr = this.state.settings.language === 'tr';
        el.style.display = 'block';
        el.innerHTML = `
            <div class="game-proxy-card">
                <i class="fas fa-plug-circle-exclamation"></i>
                <div>
                    <h4>${tr ? 'IGDB Bağlantısı Bekleniyor' : 'IGDB Proxy Setup Needed'}</h4>
                    <p>${tr
                        ? 'IGDB API tarayıcıdan doğrudan CORS isteklerini engellediği için projenizdeki <code>supabase/functions/igdb-proxy/index.ts</code> fonksiyonunu Supabase Dashboard → Edge Functions kısmına ekleyip <code>IGDB_CLIENT_ID</code> &amp; <code>IGDB_CLIENT_SECRET</code> gizli anahtarlarını tanımlayın. Yerelde hemen test etmek için terminalde <code>python3 dev-server.py</code> çalıştırıp <code>http://127.0.0.1:8080</code> adresinden açabilirsiniz.'
                        : 'IGDB blocks direct browser CORS requests. Deploy <code>supabase/functions/igdb-proxy/index.ts</code> to Supabase Edge Functions with <code>IGDB_CLIENT_ID</code> and <code>IGDB_CLIENT_SECRET</code> secrets, or run <code>python3 dev-server.py</code> locally.'}</p>
                </div>
            </div>`;
    }

    hideGameProxyNotice() {
        const el = document.getElementById('gameProxyNotice');
        if (el) el.style.display = 'none';
    }

    // =========================================================================
    // 3. DISCOVER, SEARCH, CATALOGS & ADVANCED FILTERS
    // =========================================================================

    hasActiveGameFilters() {
        const f = this.state.gameFilters;
        if (!f) return false;
        return !!f.platform || !!f.genre || !!f.decade || !!f.minRating || f.sortBy !== 'total_rating_count desc';
    }

    countActiveGameFilters() {
        const f = this.state.gameFilters;
        if (!f) return 0;
        let c = 0;
        if (f.platform) c++;
        if (f.genre) c++;
        if (f.decade) c++;
        if (f.minRating) c++;
        if (f.sortBy && f.sortBy !== 'total_rating_count desc') c++;
        return c;
    }

    toggleGameAdvancedFilters() {
        if (!this.state.gameFilters) return;
        this.state.gameFilters.open = !this.state.gameFilters.open;
        this.renderGameAdvancedFiltersUI();
    }

    setGameFilter(key, value) {
        if (!this.state.gameFilters) return;
        this.state.gameFilters[key] = value;
        if (this.hasActiveGameFilters()) {
            this.state.currentGameCatalog = null;
            this.renderGameCatalogs();
        }
        this.state.gamePage = 0;
        this.state.gameDiscover = [];
        this.state.isGameSearching = false;
        this.renderGameAdvancedFiltersUI();
        this.renderGameSpotlightBanner();
        this.renderPersonalGameRecommendations();

        const tr = this.state.settings.language === 'tr';
        const titleEl = document.getElementById('gameGridTitle');
        if (titleEl) {
            titleEl.textContent = this.hasActiveGameFilters()
                ? (tr ? 'Filtrelenmiş Oyunlar' : 'Filtered Games')
                : (tr ? 'Önerilen Oyunlar' : 'Recommended Games');
        }
        this.fetchDiscoverGames(false);
    }

    resetGameFilters() {
        this.state.gameFilters = {
            open: this.state.gameFilters?.open || false,
            platform: '',
            genre: '',
            decade: '',
            minRating: '',
            sortBy: 'total_rating_count desc'
        };
        this.state.gamePage = 0;
        this.state.gameDiscover = [];
        this.renderGameAdvancedFiltersUI();
        this.renderGameSpotlightBanner();
        this.renderPersonalGameRecommendations();
        const tr = this.state.settings.language === 'tr';
        const titleEl = document.getElementById('gameGridTitle');
        if (titleEl) titleEl.textContent = tr ? 'Önerilen Oyunlar' : 'Recommended Games';
        this.fetchDiscoverGames(false);
    }

    renderGameAdvancedFiltersUI() {
        const panel = document.getElementById('gameAdvFiltersPanel');
        const toggleBtn = document.getElementById('gameAdvFiltersToggle');
        const f = this.state.gameFilters;
        if (!panel || !f) return;

        const tr = this.state.settings.language === 'tr';
        const activeCount = this.countActiveGameFilters();
        if (toggleBtn) {
            toggleBtn.classList.toggle('active', f.open || activeCount > 0);
            toggleBtn.innerHTML = `<i class="fas fa-sliders"></i> <span>${tr ? 'Gelişmiş Filtreler' : 'Advanced Filters'}</span>${activeCount > 0 ? `<span class="adv-filter-badge">${activeCount}</span>` : ''}`;
        }

        panel.style.display = f.open ? 'grid' : 'none';
        if (!f.open) return;

        const platforms = [
            { id: '6', label: 'PC (Windows)' },
            { id: '167', label: 'PlayStation 5' },
            { id: '48', label: 'PlayStation 4' },
            { id: '169', label: 'Xbox Series X|S' },
            { id: '130', label: 'Nintendo Switch' },
            { id: '34,39', label: 'iOS / Android' }
        ];
        const genres = [
            { id: '12', tr: 'RPG', en: 'RPG' },
            { id: '31', tr: 'Macera', en: 'Adventure' },
            { id: '5', tr: 'Nişancı (FPS)', en: 'Shooter' },
            { id: '25', tr: 'Hack & Slash', en: 'Hack & Slash' },
            { id: '15', tr: 'Strateji', en: 'Strategy' },
            { id: '32', tr: 'Indie', en: 'Indie' },
            { id: '8', tr: 'Platform', en: 'Platformer' },
            { id: '10', tr: 'Yarış', en: 'Racing' },
            { id: '4', tr: 'Dövüş', en: 'Fighting' },
            { id: '13', tr: 'Simülasyon', en: 'Simulator' },
            { id: '14', tr: 'Spor', en: 'Sport' },
            { id: '9', tr: 'Bulmaca', en: 'Puzzle' }
        ];

        panel.innerHTML = `
            <div class="adv-filter-field">
                <label>${tr ? 'Platform' : 'Platform'}</label>
                <select onchange="app.setGameFilter('platform', this.value)">
                    <option value="">${tr ? 'Tüm Platformlar' : 'All Platforms'}</option>
                    ${platforms.map(p => `<option value="${p.id}" ${f.platform === p.id ? 'selected' : ''}>${p.label}</option>`).join('')}
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Tür' : 'Genre'}</label>
                <select onchange="app.setGameFilter('genre', this.value)">
                    <option value="">${tr ? 'Tümü' : 'All'}</option>
                    ${genres.map(g => `<option value="${g.id}" ${f.genre === g.id ? 'selected' : ''}>${tr ? g.tr : g.en}</option>`).join('')}
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Dönem / Yıl' : 'Decade / Year'}</label>
                <select onchange="app.setGameFilter('decade', this.value)">
                    <option value="">${tr ? 'Tüm Yıllar' : 'Any Year'}</option>
                    <option value="2025s" ${f.decade === '2025s' ? 'selected' : ''}>2025 – 2026</option>
                    <option value="2020s" ${f.decade === '2020s' ? 'selected' : ''}>2020 – 2026</option>
                    <option value="2010s" ${f.decade === '2010s' ? 'selected' : ''}>2010 – 2019</option>
                    <option value="2000s" ${f.decade === '2000s' ? 'selected' : ''}>2000 – 2009</option>
                    <option value="classic" ${f.decade === 'classic' ? 'selected' : ''}>${tr ? 'Klasikler (<2000)' : 'Classics (<2000)'}</option>
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Min. IGDB Puanı' : 'Min IGDB Score'}</label>
                <select onchange="app.setGameFilter('minRating', this.value)">
                    <option value="">${tr ? 'Fark Etmez' : 'Any'}</option>
                    <option value="70" ${f.minRating === '70' ? 'selected' : ''}>7.0+</option>
                    <option value="80" ${f.minRating === '80' ? 'selected' : ''}>8.0+</option>
                    <option value="85" ${f.minRating === '85' ? 'selected' : ''}>8.5+</option>
                </select>
            </div>
            <div class="adv-filter-field">
                <label>${tr ? 'Sıralama' : 'Sort By'}</label>
                <select onchange="app.setGameFilter('sortBy', this.value)">
                    <option value="total_rating_count desc" ${f.sortBy === 'total_rating_count desc' ? 'selected' : ''}>${tr ? 'Popülerlik' : 'Popularity'}</option>
                    <option value="total_rating desc" ${f.sortBy === 'total_rating desc' ? 'selected' : ''}>${tr ? 'En Yüksek Puan' : 'Highest Rated'}</option>
                    <option value="first_release_date desc" ${f.sortBy === 'first_release_date desc' ? 'selected' : ''}>${tr ? 'En Yeni' : 'Newest'}</option>
                </select>
            </div>
            ${activeCount > 0 ? `
            <div class="adv-filter-actions">
                <button type="button" class="adv-filter-reset" onclick="app.resetGameFilters()">
                    <i class="fas fa-rotate-left"></i> ${tr ? 'Filtreleri Sıfırla' : 'Reset Filters'}
                </button>
            </div>` : ''}
        `;
    }

    renderGameCatalogs() {
        const container = document.getElementById('gameCatalogChips');
        if (!container) return;
        const lang = this.state.settings.language || 'tr';
        container.innerHTML = GAME_CATALOGS.map(cat => `
            <button class="chip ${this.state.currentGameCatalog === cat.id ? 'active' : ''}"
                    onclick="app.selectGameCatalog('${cat.id}')">
                <i class="fas ${cat.icon}"></i>
                <span>${cat[lang] || cat.tr}</span>
            </button>
        `).join('');
    }

    async selectGameCatalog(catalogId) {
        if (this.state.isGameLoading) return;
        this.state.currentGameCatalog = this.state.currentGameCatalog === catalogId ? null : catalogId;
        this.state.gamePage = 0;
        this.state.gameDiscover = [];
        this.state.isGameSearching = false;
        if (this.state.gameFilters && this.hasActiveGameFilters()) {
            this.state.gameFilters = { open: false, platform: '', genre: '', decade: '', minRating: '', sortBy: 'total_rating_count desc' };
        }

        const lang = this.state.settings.language || 'tr';
        const cat = GAME_CATALOGS.find(c => c.id === this.state.currentGameCatalog);
        const titleEl = document.getElementById('gameGridTitle');
        if (titleEl) titleEl.textContent = cat ? (cat[lang] || cat.tr) : (lang === 'tr' ? 'Önerilen Oyunlar' : 'Recommended Games');

        const input = document.getElementById('gameSearchInput');
        if (input) input.value = '';
        const clearBtn = document.getElementById('clearGameSearch');
        if (clearBtn) clearBtn.style.display = 'none';

        this.renderGameCatalogs();
        this.renderGameAdvancedFiltersUI();
        this.renderGameSpotlightBanner();
        this.renderPersonalGameRecommendations();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        await this.fetchDiscoverGames(false);
    }

    buildGameDiscoverQuery(offset, limit = 24) {
        const clauses = ['cover != null', GAME_CLEAN_WHERE];
        let sort = 'total_rating_count desc';

        if (this.hasActiveGameFilters()) {
            const f = this.state.gameFilters;
            sort = f.sortBy || 'total_rating_count desc';
            clauses.push(sort === 'total_rating desc' ? 'total_rating_count >= 50' : 'total_rating_count >= 15');
            if (f.platform) clauses.push(`platforms = (${f.platform})`);
            if (f.genre) clauses.push(`genres = (${f.genre})`);
            if (f.minRating) clauses.push(`total_rating >= ${f.minRating}`);

            const unix = (y, m = 1, d = 1) => Math.floor(Date.UTC(y, m - 1, d) / 1000);
            if (f.decade === '2025s') clauses.push(`first_release_date >= ${unix(2025)}`);
            else if (f.decade === '2020s') clauses.push(`first_release_date >= ${unix(2020)}`);
            else if (f.decade === '2010s') clauses.push(`first_release_date >= ${unix(2010)} & first_release_date < ${unix(2020)}`);
            else if (f.decade === '2000s') clauses.push(`first_release_date >= ${unix(2000)} & first_release_date < ${unix(2010)}`);
            else if (f.decade === 'classic') clauses.push(`first_release_date < ${unix(2000)}`);
        } else if (this.state.currentGameCatalog) {
            const cat = GAME_CATALOGS.find(c => c.id === this.state.currentGameCatalog);
            if (cat) {
                clauses.push(cat.where);
                sort = cat.sort;
            }
        } else {
            // Default popular & acclaimed games feed
            clauses.push('total_rating >= 72 & total_rating_count >= 80');
            sort = 'total_rating_count desc';
        }

        return `fields ${GAME_FIELDS}; where ${clauses.join(' & ')}; sort ${sort}; limit ${limit}; offset ${offset};`;
    }

    createGameDiscoverBuckets() {
        const randOffset = (max) => Math.floor(Math.random() * max);
        const spotlightGenres = [
            'genres = (12)',  // RPG
            'genres = (31)',  // Adventure
            'genres = (5)',   // Shooter
            'genres = (32)',  // Indie
            'genres = (15)',  // Strategy
            'genres = (8)',   // Platformer
            'genres = (25)',  // Hack & Slash
            'themes = (19)'   // Horror
        ];
        const randomGenreClause = spotlightGenres[Math.floor(Math.random() * spotlightGenres.length)];

        const buckets = [
            {
                where: 'first_release_date >= 1609459200 & total_rating >= 74 & total_rating_count >= 25',
                sort: 'total_rating_count desc',
                offset: randOffset(70)
            },
            {
                where: 'first_release_date >= 1672531200 & total_rating >= 76 & total_rating_count >= 15',
                sort: 'total_rating desc',
                offset: randOffset(50)
            },
            {
                where: 'total_rating >= 82 & total_rating_count >= 50',
                sort: 'total_rating desc',
                offset: randOffset(140)
            },
            {
                where: 'first_release_date >= 1420070400 & total_rating >= 75 & total_rating_count >= 70',
                sort: 'total_rating_count desc',
                offset: randOffset(160)
            },
            {
                where: `${randomGenreClause} & total_rating >= 76 & total_rating_count >= 35`,
                sort: 'total_rating desc',
                offset: randOffset(45)
            },
            {
                where: 'total_rating >= 74 & total_rating_count >= 100',
                sort: 'total_rating_count desc',
                offset: randOffset(220)
            }
        ];

        // Shuffle bucket order so each visit opens with a different mix
        for (let i = buckets.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [buckets[i], buckets[j]] = [buckets[j], buckets[i]];
        }
        return buckets;
    }

    _shuffleArray(arr) {
        const out = [...arr];
        for (let i = out.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [out[i], out[j]] = [out[j], out[i]];
        }
        return out;
    }

    async shuffleDiscoverGames() {
        if (this.state.isGameLoading) return;
        this.state.currentGameCatalog = null;
        this.state.isGameSearching = false;
        this.state.gamePage = 0;
        this.state.gameDiscover = [];
        this._gameFeedBuckets = null;
        this._gameFeedBucketCursor = 0;
        if (this.state.gameFilters && this.hasActiveGameFilters()) {
            this.state.gameFilters = { open: false, platform: '', genre: '', decade: '', minRating: '', sortBy: 'total_rating_count desc' };
        }
        const input = document.getElementById('gameSearchInput');
        if (input) input.value = '';
        const clearBtn = document.getElementById('clearGameSearch');
        if (clearBtn) clearBtn.style.display = 'none';
        const tr = this.state.settings.language === 'tr';
        const titleEl = document.getElementById('gameGridTitle');
        if (titleEl) titleEl.textContent = tr ? 'Önerilen Oyunlar' : 'Recommended Games';
        this.renderGameCatalogs();
        this.renderGameAdvancedFiltersUI();
        this.renderGameSpotlightBanner();
        this.renderPersonalGameRecommendations(false);
        await this.fetchDiscoverGames(false);
        this.showToast(tr ? 'Yeni oyun önerileri getirildi' : 'Loaded fresh game recommendations', 'fa-shuffle');
    }

    async fetchDiscoverGames(append = false) {
        if (this.state.isGameLoading) return;
        this.state.isGameLoading = true;
        const limit = 24;
        const offset = (this.state.gamePage || 0) * limit;
        const isDefaultFeed = !this.hasActiveGameFilters() && !this.state.currentGameCatalog;

        try {
            let raw = [];
            if (isDefaultFeed) {
                if (!append || !this._gameFeedBuckets) {
                    this._gameFeedBuckets = this.createGameDiscoverBuckets();
                    this._gameFeedBucketCursor = 0;
                }
                const buckets = this._gameFeedBuckets;
                // On initial load, blend 2 diverse buckets in parallel; on scroll, rotate buckets
                const picksCount = append ? 1 : 2;
                const selected = [];
                for (let k = 0; k < picksCount; k++) {
                    const b = buckets[this._gameFeedBucketCursor % buckets.length];
                    this._gameFeedBucketCursor++;
                    selected.push({ ...b });
                    b.offset += append ? 24 : 18;
                }
                const perBucketLimit = append ? 24 : 16;
                const batches = await Promise.all(
                    selected.map(b =>
                        this.igdbQuery(
                            'games',
                            `fields ${GAME_FIELDS}; where cover != null & ${GAME_CLEAN_WHERE} & ${b.where}; sort ${b.sort}; limit ${perBucketLimit}; offset ${b.offset};`
                        ).catch(() => [])
                    )
                );
                raw = this._shuffleArray(batches.flat());
            } else {
                raw = await this.igdbQuery('games', this.buildGameDiscoverQuery(offset, limit));
            }

            const seenIds = new Set(append ? (this.state.gameDiscover || []).map(x => x.id) : []);
            const fresh = [];
            for (const g of raw) {
                if (!this.isCleanGameEntry(g)) continue;
                const norm = this.normalizeGame(g);
                if (!norm || !norm.cover_id || seenIds.has(norm.id)) continue;
                seenIds.add(norm.id);
                fresh.push(norm);
            }

            if (append) {
                this.state.gameDiscover = [...this.state.gameDiscover, ...fresh];
                this.renderGameGrid(fresh, 'gameDiscoverResults', false);
            } else {
                this.state.gameDiscover = fresh;
                this.renderGameGrid(fresh, 'gameDiscoverResults', true);
            }
            this.state.gamePage = (this.state.gamePage || 0) + 1;
        } catch (e) {
            console.warn('IGDB discover failed:', e);
        } finally {
            this.state.isGameLoading = false;
        }
    }

    async searchGames(query) {
        const tr = this.state.settings.language === 'tr';
        const q = (query || '').trim();
        if (!q) {
            this.state.isGameSearching = false;
            const titleEl = document.getElementById('gameGridTitle');
            if (titleEl) titleEl.textContent = tr ? 'Önerilen Oyunlar' : 'Recommended Games';
            this.renderGameGrid(this.state.gameDiscover, 'gameDiscoverResults', true);
            this.renderGameSpotlightBanner();
            this.renderPersonalGameRecommendations();
            return;
        }

        this.state.isGameSearching = true;
        this.state.currentGameCatalog = null;
        this.renderGameCatalogs();
        this.renderGameSpotlightBanner();
        this.renderPersonalGameRecommendations();

        const safeQ = q.replace(/"/g, '\\"');
        try {
            const raw = await this.igdbQuery(
                'games',
                `search "${safeQ}"; fields ${GAME_FIELDS}; where cover != null & ${GAME_CLEAN_WHERE}; limit 30;`
            );
            const normalized = raw
                .filter(g => this.isCleanGameEntry(g))
                .map(g => this.normalizeGame(g))
                .filter(g => g && g.cover_id);
            this.state.gameSearch = normalized;
            this.renderGameGrid(normalized, 'gameDiscoverResults', true);
            const titleEl = document.getElementById('gameGridTitle');
            if (titleEl) titleEl.textContent = `"${q}" ${tr ? 'için oyun sonuçları' : 'game results'}`;
        } catch (e) {
            console.warn('IGDB search failed:', e);
        }
    }

    // =========================================================================
    // 4. GAME GRID & LISTS (OYNADIKLARIM / OYNANACAKLAR)
    // =========================================================================

    isGameInList(listKey, id) {
        return (this.state[listKey] || []).some(g => Number(g.id) === Number(id));
    }

    getGameUserRating(id) {
        return Number(this.state.gameRatings?.[String(id)] || 0);
    }

    setGameUserRating(id, score) {
        if (!this.state.gameRatings) this.state.gameRatings = {};
        const key = String(id);
        const tr = this.state.settings.language === 'tr';
        if (Number(this.state.gameRatings[key]) === Number(score)) {
            delete this.state.gameRatings[key];
            this.showToast(tr ? 'Oyun puanı kaldırıldı' : 'Game rating cleared', 'fa-star');
        } else {
            this.state.gameRatings[key] = Number(score);
            this.showToast(tr ? `Puanın kaydedildi: ${score}/10` : `Rated ${score}/10`, 'fa-star');
        }
        this.saveGameData();
        this.updateGameDetailPersonalPanel();
        if (this.state.currentView === 'gamesPlayed') this.renderGameUserList('playedGames');
        if (this.state.currentView === 'gamesBacklog') this.renderGameUserList('backlogGames');
        if (this.state.currentView === 'gamesStats') this.renderGamesStats?.();
        if (this.state.currentView === 'gamesCollections') this.renderGamesCollections?.(false);
    }

    setGamePlayDate(id, dateStr) {
        const ts = this.parseLocalDateInput?.(dateStr);
        if (!ts) return;
        const item = (this.state.playedGames || []).find(g => Number(g.id) === Number(id));
        if (!item) return;
        item.played_at = ts;
        this.saveGameData();
        this.updateGameDetailPersonalPanel();
        const tr = this.state.settings.language === 'tr';
        this.showToast(tr ? 'Oynama tarihi güncellendi' : 'Play date updated', 'fa-calendar-check');
    }

    saveGameData() {
        if (!this.state.user) return;
        const compact = list => (list || []).map(g => this.compactGameForStorage(g));
        this.safeStorageSet?.(`ct_${this.state.user}_playedGames`, compact(this.state.playedGames));
        this.safeStorageSet?.(`ct_${this.state.user}_backlogGames`, compact(this.state.backlogGames));
        this.safeStorageSet?.(`ct_${this.state.user}_ignoredGames`, compact(this.state.ignoredGames));
        this.safeStorageSet?.(`ct_${this.state.user}_gameRatings`, this.state.gameRatings || {});
        this.syncWithCloud();
    }

    compactGameForStorage(g) {
        if (!g || typeof g !== 'object') return g;
        return {
            id: Number(g.id),
            name: g.name || '',
            summary: g.summary ? (g.summary.length > 360 ? g.summary.slice(0, 357) + '...' : g.summary) : '',
            total_rating: Number(g.total_rating || 0),
            total_rating_count: Number(g.total_rating_count || 0),
            first_release_date: g.first_release_date || null,
            cover_id: g.cover_id || g.cover?.image_id || '',
            backdrop_id: g.backdrop_id || '',
            genres: Array.isArray(g.genres) ? g.genres.map(x => ({ id: x.id, name: x.name })) : [],
            platforms: Array.isArray(g.platforms) ? g.platforms.slice(0, 6) : [],
            similar_games: Array.isArray(g.similar_games) ? g.similar_games.slice(0, 10) : [],
            collections: Array.isArray(g.collections) ? g.collections.map(c => ({ id: c.id, name: c.name })) : undefined,
            played_at: g.played_at || null
        };
    }

    findGameObject(id) {
        const numId = Number(id);
        const pools = [
            this.state.currentGameData ? [this.state.currentGameData] : [],
            this.state.gameDiscover || [],
            this.state.gameSearch || [],
            this.state.playedGames || [],
            this.state.backlogGames || [],
            this._gamePersonalRecsCache?.items || []
        ];
        for (const p of pools) {
            const hit = p.find(g => g && Number(g.id) === numId);
            if (hit) return hit;
        }
        return null;
    }

    async toggleGameList(listKey, id) {
        const numId = Number(id);
        if (!Array.isArray(this.state[listKey])) this.state[listKey] = [];
        const list = this.state[listKey];
        const idx = list.findIndex(g => Number(g.id) === numId);
        const tr = this.state.settings.language === 'tr';

        if (idx > -1) {
            list.splice(idx, 1);
        } else {
            let game = this.findGameObject(numId);
            if (!game) {
                try {
                    const res = await this.igdbQuery('games', `fields ${GAME_FIELDS}; where id = ${numId}; limit 1;`);
                    if (res[0]) game = this.normalizeGame(res[0]);
                } catch (_) {}
            }
            if (!game) game = { id: numId, name: '' };
            const copy = this.compactGameForStorage(game);
            if (listKey === 'playedGames') copy.played_at = Date.now();
            list.push(copy);

            // Mutual exclusion between playedGames and backlogGames (and un-ignore if explicitly added)
            if (listKey === 'playedGames') {
                this.state.backlogGames = (this.state.backlogGames || []).filter(g => Number(g.id) !== numId);
                this.state.ignoredGames = (this.state.ignoredGames || []).filter(g => Number(g.id) !== numId);
            } else if (listKey === 'backlogGames') {
                this.state.playedGames = (this.state.playedGames || []).filter(g => Number(g.id) !== numId);
                this.state.ignoredGames = (this.state.ignoredGames || []).filter(g => Number(g.id) !== numId);
            }
        }

        this.saveGameData();

        const inPlayed = this.isGameInList('playedGames', numId);
        const inBacklog = this.isGameInList('backlogGames', numId);
        const inIgnored = this.isGameInList('ignoredGames', numId);

        // Update or immediately remove matching cards in DOM
        document.querySelectorAll(`.game-card[data-game-id="${numId}"]`).forEach(card => {
            const inDiscoverRecs = !!card.closest('#gameDiscoverResults') && !this.state.isGameSearching;
            const inPersonalRecs = !!card.closest('#gamePersonalRecsResults');
            if ((inIgnored || inPlayed || inBacklog) && (inDiscoverRecs || inPersonalRecs)) {
                card.remove();
                return;
            }
            card.classList.toggle('is-added', inPlayed || inBacklog);
            const pBtn = card.querySelector('[data-game-action="playedGames"]');
            const bBtn = card.querySelector('[data-game-action="backlogGames"]');
            const iBtn = card.querySelector('[data-game-action="ignoredGames"]');
            if (pBtn) pBtn.classList.toggle('active', inPlayed);
            if (bBtn) bBtn.classList.toggle('active', inBacklog);
            if (iBtn) {
                iBtn.classList.toggle('active', inIgnored);
                const icon = iBtn.querySelector('i');
                const label = iBtn.querySelector('span');
                if (icon) icon.className = inIgnored ? 'fas fa-eye' : 'fas fa-eye-slash';
                if (label) label.textContent = inIgnored ? (tr ? 'Öner' : 'Unhide') : (tr ? 'Gizle' : 'Hide');
            }
        });

        // If removing cards thinned out the Recommended Games feed, top it up automatically
        if (this.state.currentView === 'games' && !this.state.isGameSearching && !this.state.isGameLoading) {
            const discoverGrid = document.getElementById('gameDiscoverResults');
            if (discoverGrid && discoverGrid.children.length < 12) {
                this.fetchDiscoverGames(true);
            }
        }

        if (this.state.currentView === 'gamesPlayed') this.renderGameUserList('playedGames');
        if (this.state.currentView === 'gamesBacklog') this.renderGameUserList('backlogGames');
        if (this.state.currentView === 'gamesStats') this.renderGamesStats?.();
        if (this.state.currentView === 'gamesCollections') this.renderGamesCollections?.(false);
        if (this.state.currentView === 'gameDetail' && Number(this.state.currentGameData?.id) === numId) {
            this.updateGameDetailActionsUI();
            this.updateGameDetailPersonalPanel();
        }
        this.renderGameSpotlightBanner();
        this.renderPersonalGameRecommendations(false);

        if (listKey === 'playedGames' && this.isGameInList('playedGames', numId)) {
            this.showToast(tr ? 'Oynadıklarım listesine eklendi' : 'Added to Played games', 'fa-trophy');
        } else if (listKey === 'backlogGames' && this.isGameInList('backlogGames', numId)) {
            this.showToast(tr ? 'Oynanacaklar listesine eklendi' : 'Added to Backlog', 'fa-bookmark');
        } else if (listKey === 'ignoredGames') {
            this.showToast(
                inIgnored
                    ? (tr ? 'Önerilerden gizlendi (aramada görünür)' : 'Hidden from recommendations (still searchable)')
                    : (tr ? 'Önerilere tekrar açıldı' : 'Shown in recommendations again'),
                inIgnored ? 'fa-eye-slash' : 'fa-eye'
            );
        }
    }

    async moveGameToPlayed(id) {
        if (!this.isGameInList('playedGames', id)) {
            await this.toggleGameList('playedGames', id);
        } else {
            this.state.backlogGames = (this.state.backlogGames || []).filter(g => Number(g.id) !== Number(id));
            this.saveGameData();
            this.renderGameUserList('backlogGames');
        }
    }

    renderGameGrid(games, containerId = 'gameDiscoverResults', clear = false) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const tr = this.state.settings.language === 'tr';
        const fragment = document.createDocumentFragment();

        (games || []).forEach(game => {
            if (!game || !game.cover_id) return;
            const inIgnored = this.isGameInList('ignoredGames', game.id);
            const isSearchGrid = containerId === 'gameDiscoverResults' && this.state.isGameSearching;
            // Hidden games only disappear from recommendations/discover — still visible when explicitly searched
            if (inIgnored && !isSearchGrid) return;
            const inPlayed = this.isGameInList('playedGames', game.id);
            const inBacklog = this.isGameInList('backlogGames', game.id);
            const isAdded = inPlayed || inBacklog;

            // Hide already-tracked games from discover feed (not from search)
            if (containerId === 'gameDiscoverResults' && !this.state.isGameSearching && isAdded) return;

            const score = this.igdbScore10(game);
            const year = this.igdbYear(game);
            const isUnreleased = game.first_release_date && (game.first_release_date * 1000) > Date.now();
            const userScore = this.getGameUserRating(game.id);
            const userPill = (containerId === 'playedGamesList' && userScore > 0)
                ? `<div class="user-score-pill"><i class="fas fa-award"></i> ${userScore}/10</div>`
                : '';
            const comingBadge = isUnreleased
                ? `<div class="movie-badge">${tr ? 'YAKINDA' : 'UPCOMING'}</div>`
                : '';
            const genreLine = (game.genres || []).slice(0, 2).map(g => g.name).filter(Boolean).join(' / ');

            let footerHtml = '';
            if (containerId === 'gameDiscoverResults') {
                footerHtml = `
                    <button class="action-btn-flat ${inPlayed ? 'active' : ''}" data-game-action="playedGames"
                        onclick="event.stopPropagation(); app.toggleGameList('playedGames', ${game.id})" title="${tr ? 'Oynadım' : 'Played'}">
                        <i class="fas fa-trophy"></i> <span>${tr ? 'Oynadım' : 'Played'}</span>
                    </button>
                    <button class="action-btn-flat ${inBacklog ? 'active' : ''}" data-game-action="backlogGames"
                        onclick="event.stopPropagation(); app.toggleGameList('backlogGames', ${game.id})" title="${tr ? 'Oynanacak' : 'Backlog'}">
                        <i class="fas fa-bookmark"></i> <span>${tr ? 'Oynanacak' : 'Backlog'}</span>
                    </button>
                    <button class="action-btn-flat ${inIgnored ? 'active' : ''}" data-game-action="ignoredGames"
                        onclick="event.stopPropagation(); app.toggleGameList('ignoredGames', ${game.id})" title="${inIgnored ? (tr ? 'Önerilere geri aç' : 'Unhide') : (tr ? 'Önerilerden gizle' : 'Hide')}">
                        <i class="fas ${inIgnored ? 'fa-eye' : 'fa-eye-slash'}"></i> <span>${inIgnored ? (tr ? 'Öner' : 'Unhide') : (tr ? 'Gizle' : 'Hide')}</span>
                    </button>`;
            } else if (containerId === 'backlogGamesList') {
                footerHtml = `
                    <button class="action-btn-flat" onclick="event.stopPropagation(); app.moveGameToPlayed(${game.id})" title="${tr ? 'Oynadım' : 'Played'}">
                        <i class="fas fa-trophy"></i> <span>${tr ? 'Oynadım' : 'Played'}</span>
                    </button>
                    <button class="action-btn-flat" onclick="event.stopPropagation(); app.toggleGameList('backlogGames', ${game.id})" title="${tr ? 'Kaldır' : 'Remove'}">
                        <i class="fas fa-trash"></i> <span>${tr ? 'Kaldır' : 'Remove'}</span>
                    </button>`;
            } else if (containerId === 'playedGamesList') {
                footerHtml = `
                    <button class="action-btn-flat" onclick="event.stopPropagation(); app.toggleGameList('playedGames', ${game.id})" title="${tr ? 'Kaldır' : 'Remove'}">
                        <i class="fas fa-trash"></i> <span>${tr ? 'Kaldır' : 'Remove'}</span>
                    </button>`;
            }

            const card = document.createElement('div');
            card.className = `movie-card game-card ${isAdded ? 'is-added' : ''}`;
            card.dataset.gameId = game.id;
            card.innerHTML = `
                <div class="poster-wrapper">
                    ${comingBadge}${userPill}
                    <img class="movie-poster" src="${this.igdbCoverUrl(game.cover_id)}" alt="${this.escapeHtml(game.name)}" loading="lazy">
                    <div class="movie-info">
                        <div class="movie-title">${this.escapeHtml(game.name)}</div>
                        <div class="movie-meta">
                            <span class="movie-rating"><i class="fas fa-star"></i> ${score}</span>
                            <span>${year}</span>
                        </div>
                        <div class="movie-genres">${this.escapeHtml(genreLine)}</div>
                    </div>
                </div>
                <div class="card-footer">${footerHtml}</div>`;

            card.onclick = () => this.openGameDetail(game.id);
            fragment.appendChild(card);
        });

        if (clear || this.state.isGameSearching || containerId !== 'gameDiscoverResults') {
            container.innerHTML = '';
        }
        container.appendChild(fragment);
    }

    renderGameListStats(listKey) {
        const statsId = listKey === 'playedGames' ? 'playedGamesStats' : 'backlogGamesStats';
        const container = document.getElementById(statsId);
        if (!container) return;

        const list = this.state[listKey] || [];
        const tr = this.state.settings.language === 'tr';

        const ratedByUser = list.map(g => this.getGameUserRating(g.id)).filter(r => r > 0);
        const avgUser = ratedByUser.length
            ? (ratedByUser.reduce((a, b) => a + b, 0) / ratedByUser.length).toFixed(1)
            : '—';
        const ratedIgdb = list.map(g => Number(g.total_rating || 0)).filter(r => r > 0);
        const avgIgdb = ratedIgdb.length
            ? (ratedIgdb.reduce((a, b) => a + b, 0) / ratedIgdb.length / 10).toFixed(1)
            : '—';

        const gCounts = {};
        list.forEach(g => (g.genres || []).forEach(gn => {
            if (gn?.name) gCounts[gn.name] = (gCounts[gn.name] || 0) + 1;
        }));
        const topGenre = Object.entries(gCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

        container.innerHTML = `
            <div class="stat-item">
                <div class="stat-main">
                    <span class="stat-value">${list.length}</span>
                    <span class="stat-label">${tr ? (listKey === 'playedGames' ? 'Oynanan Oyun' : 'Oynanacak Oyun') : (listKey === 'playedGames' ? 'Games Played' : 'Backlog Games')}</span>
                </div>
            </div>
            <div class="stat-item">
                <div class="stat-main">
                    <span class="stat-value">${listKey === 'playedGames' && ratedByUser.length ? `${avgUser}/10` : avgIgdb}</span>
                    <span class="stat-label">${listKey === 'playedGames' && ratedByUser.length ? (tr ? 'Ortalama Puanın' : 'Your Avg Score') : (tr ? 'IGDB Ortalaması' : 'Avg IGDB Score')}</span>
                </div>
            </div>
            <div class="stat-item primary">
                <div class="stat-main">
                    <span class="stat-value" style="font-size:1.35rem;">${this.escapeHtml(topGenre)}</span>
                    <span class="stat-label">${tr ? 'En Çok Tür' : 'Top Genre'}</span>
                </div>
            </div>`;
    }

    renderGameListGenres(listKey) {
        const containerId = listKey === 'playedGames' ? 'playedGamesGenreFilter' : 'backlogGamesGenreFilter';
        const container = document.getElementById(containerId);
        if (!container) return;

        const list = this.state[listKey] || [];
        const activeGenre = this.state.gameListFilters?.[listKey]?.genre || 'all';
        const tr = this.state.settings.language === 'tr';

        const counts = {};
        list.forEach(g => (g.genres || []).forEach(gn => {
            if (gn?.name) counts[gn.name] = (counts[gn.name] || 0) + 1;
        }));
        const topGenres = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12);

        const chips = [
            `<button class="chip ${activeGenre === 'all' ? 'active' : ''}" onclick="app.setGameListGenreFilter('${listKey}', 'all')">
                <i class="fas fa-layer-group"></i><span>${tr ? 'Tümü' : 'All'}</span><span class="chip-count">${list.length}</span>
            </button>`,
            ...topGenres.map(([name, count]) => `
                <button class="chip ${activeGenre === name ? 'active' : ''}" onclick="app.setGameListGenreFilter('${listKey}', '${this.escapeHtml(name).replace(/'/g, '&#39;')}')">
                    <span>${this.escapeHtml(name)}</span><span class="chip-count">${count}</span>
                </button>`)
        ];
        container.innerHTML = chips.join('');
    }

    setGameListGenreFilter(listKey, genreName) {
        if (!this.state.gameListFilters) {
            this.state.gameListFilters = { playedGames: { genre: 'all', query: '' }, backlogGames: { genre: 'all', query: '' } };
        }
        const cur = this.state.gameListFilters[listKey].genre;
        this.state.gameListFilters[listKey].genre = (cur === genreName && genreName !== 'all') ? 'all' : genreName;
        this.renderGameUserList(listKey);
    }

    filterGameList(listKey, query) {
        if (!this.state.gameListFilters) {
            this.state.gameListFilters = { playedGames: { genre: 'all', query: '' }, backlogGames: { genre: 'all', query: '' } };
        }
        this.state.gameListFilters[listKey].query = query || '';
        this.renderGameUserList(listKey);
    }

    sortGameList(listKey, field) {
        const list = this.state[listKey];
        if (!list || !list.length) return;
        if (!this.state.gameSortStates) {
            this.state.gameSortStates = { playedGames: { field: '', direction: 'desc' }, backlogGames: { field: '', direction: 'desc' } };
        }
        const st = this.state.gameSortStates[listKey];
        if (st.field === field) st.direction = st.direction === 'desc' ? 'asc' : 'desc';
        else { st.field = field; st.direction = field === 'name' ? 'asc' : 'desc'; }

        list.sort((a, b) => {
            let va = '', vb = '';
            if (field === 'name') { va = (a.name || '').toLowerCase(); vb = (b.name || '').toLowerCase(); }
            else if (field === 'rating') { va = Number(a.total_rating || 0); vb = Number(b.total_rating || 0); }
            else if (field === 'user_rating') { va = this.getGameUserRating(a.id); vb = this.getGameUserRating(b.id); }
            else if (field === 'release_date') { va = Number(a.first_release_date || 0); vb = Number(b.first_release_date || 0); }
            if (va < vb) return st.direction === 'asc' ? -1 : 1;
            if (va > vb) return st.direction === 'asc' ? 1 : -1;
            return 0;
        });

        const viewId = listKey === 'playedGames' ? 'gamesPlayedView' : 'gamesBacklogView';
        document.querySelectorAll(`#${viewId} .sort-btn`).forEach(btn => {
            btn.classList.toggle('active', (btn.getAttribute('onclick') || '').includes(`'${field}'`));
        });
        this.renderGameUserList(listKey);
    }

    renderGameUserList(listKey) {
        const containerId = listKey === 'playedGames' ? 'playedGamesList' : 'backlogGamesList';
        const container = document.getElementById(containerId);
        if (!container) return;

        this.renderGameListStats(listKey);
        this.renderGameListGenres(listKey);

        const filter = this.state.gameListFilters?.[listKey] || { genre: 'all', query: '' };
        let items = [...(this.state[listKey] || [])];
        if (filter.genre && filter.genre !== 'all') {
            items = items.filter(g => (g.genres || []).some(gn => gn.name === filter.genre));
        }
        if (filter.query && filter.query.trim()) {
            const q = filter.query.trim().toLowerCase();
            items = items.filter(g => (g.name || '').toLowerCase().includes(q));
        }

        if (!items.length) {
            const tr = this.state.settings.language === 'tr';
            container.innerHTML = `
                <div class="list-empty-state">
                    <div class="empty-icon-wrap"><i class="fas fa-gamepad"></i></div>
                    <div class="empty-title">${tr ? 'Oyun Bulunamadı' : 'No Games Found'}</div>
                    <p class="empty-desc">${tr ? 'Keşfet ekranından oyunları Oynadım veya Oynanacak listene ekleyebilirsin.' : 'Add games from Discover to populate this list.'}</p>
                </div>`;
            return;
        }
        this.renderGameGrid(items, containerId, true);
    }

    // =========================================================================
    // 5. BACKLOG SPOTLIGHT & PERSONAL GAME RECOMMENDATIONS
    // =========================================================================

    renderGameSpotlightBanner(forceNew = false) {
        const section = document.getElementById('gameSpotlightBannerSection');
        if (!section) return;

        if (this.state.isGameSearching || this.state.currentGameCatalog || this.hasActiveGameFilters()) {
            section.style.display = 'none';
            return;
        }

        const backlog = (this.state.backlogGames || []).filter(g => g && g.name);
        if (!backlog.length) {
            section.style.display = 'none';
            return;
        }

        if (this.state.gameSpotlightPicks?.length) {
            const ids = new Set(backlog.map(g => Number(g.id)));
            this.state.gameSpotlightPicks = this.state.gameSpotlightPicks.filter(g => ids.has(Number(g.id)));
        }

        if (forceNew || !this.state.gameSpotlightPicks?.length) {
            this.state.gameSpotlightPicks = [...backlog].sort(() => 0.5 - Math.random()).slice(0, Math.min(5, backlog.length));
            this.state.gameSpotlightIndex = 0;
        }

        const idx = (this.state.gameSpotlightIndex || 0) % this.state.gameSpotlightPicks.length;
        const active = this.state.gameSpotlightPicks[idx];
        const tr = this.state.settings.language === 'tr';
        const bgUrl = active.backdrop_id ? this.igdbBackdropUrl(active.backdrop_id) : this.igdbCoverUrl(active.cover_id);
        const score = this.igdbScore10(active);
        const year = this.igdbYear(active);
        const genres = (active.genres || []).slice(0, 2).map(g => g.name).join(' • ');
        const brief = active.summary ? (active.summary.length > 140 ? active.summary.slice(0, 137) + '...' : active.summary) : '';

        const thumbsHtml = this.state.gameSpotlightPicks.map((p, i) => {
            const pBg = p.backdrop_id ? this.igdbBackdropUrl(p.backdrop_id) : this.igdbCoverUrl(p.cover_id);
            return `
                <div class="landscape-mini-thumb ${i === idx ? 'active' : ''}" onclick="app.selectGameSpotlight(${i})" title="${this.escapeHtml(p.name)}">
                    <div class="mini-thumb-img-wrap" style="background-image: url('${pBg}');">
                        <div class="mini-thumb-overlay"></div>
                        ${p.total_rating > 0 ? `<span class="mini-thumb-score"><i class="fas fa-star"></i> ${this.igdbScore10(p)}</span>` : ''}
                    </div>
                    <span class="mini-thumb-title">${this.escapeHtml(p.name)}</span>
                </div>`;
        }).join('');

        section.style.display = 'block';
        section.innerHTML = `
            <div class="spotlight-landscape-hero">
                <div class="spotlight-hero-artwork" style="background-image: url('${bgUrl}');"></div>
                <div class="spotlight-hero-vignette"></div>
                <div class="spotlight-hero-content">
                    <div class="spotlight-hero-left">
                        <div class="spotlight-hero-badge-row">
                            <div class="spotlight-pill-tag"><i class="fas fa-gamepad"></i> <span>${tr ? 'Oynanacaklar Listenden' : 'From Your Backlog'}</span></div>
                            <span class="spotlight-hero-type">${tr ? 'Oyun' : 'Game'}</span>
                        </div>
                        <h2 class="spotlight-landscape-title" onclick="app.openGameDetail(${active.id})">${this.escapeHtml(active.name)}</h2>
                        <div class="spotlight-hero-meta">
                            ${score !== '—' ? `<span class="hero-rating"><i class="fas fa-star"></i> ${score}</span>` : ''}
                            ${year ? `<span class="hero-meta-dot">•</span><span class="hero-meta-item">${year}</span>` : ''}
                            ${genres ? `<span class="hero-meta-dot">•</span><span class="hero-meta-item hero-genres">${this.escapeHtml(genres)}</span>` : ''}
                        </div>
                        ${brief ? `<p class="spotlight-hero-tagline">${this.escapeHtml(brief)}</p>` : ''}
                        <div class="spotlight-hero-actions">
                            <button class="hero-btn-play" onclick="app.openGameDetail(${active.id})">
                                <i class="fas fa-gamepad"></i> <span>${tr ? 'İncele' : 'Explore'}</span>
                            </button>
                            <div class="hero-secondary-actions">
                                <button class="hero-btn-shuffle" onclick="app.shuffleGameSpotlight(this)">
                                    <i class="fas fa-shuffle"></i> <span>${tr ? 'Başka Öner' : 'Suggest Another'}</span>
                                </button>
                                <button class="hero-btn-check" onclick="app.moveGameToPlayed(${active.id})">
                                    <i class="fas fa-trophy"></i> <span>${tr ? 'Oynadım' : 'Played'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                    ${this.state.gameSpotlightPicks.length > 1 ? `
                    <div class="spotlight-hero-right">
                        <div class="hero-thumbs-header">
                            <span>${tr ? 'Listenden Diğer Öneriler' : 'More From Backlog'}</span>
                            <button class="hero-thumbs-refresh" onclick="app.renderGameSpotlightBanner(true)" title="${tr ? 'Yeni Seçimler' : 'Refresh'}"><i class="fas fa-rotate"></i></button>
                        </div>
                        <div class="hero-thumbs-row">${thumbsHtml}</div>
                    </div>` : ''}
                </div>
            </div>`;
    }

    selectGameSpotlight(idx) {
        this.state.gameSpotlightIndex = idx;
        this.renderGameSpotlightBanner(false);
    }

    shuffleGameSpotlight() {
        const len = this.state.gameSpotlightPicks?.length || 0;
        if (len <= 1) return this.renderGameSpotlightBanner(true);
        this.state.gameSpotlightIndex = ((this.state.gameSpotlightIndex || 0) + 1) % len;
        this.renderGameSpotlightBanner(false);
    }

    async renderPersonalGameRecommendations(forceRefresh = false) {
        const section = document.getElementById('gamePersonalRecsSection');
        const container = document.getElementById('gamePersonalRecsResults');
        const subEl = document.getElementById('gamePersonalRecsSub');
        if (!section || !container) return;

        if (this.state.isGameSearching || this.state.currentGameCatalog || this.hasActiveGameFilters()) {
            section.style.display = 'none';
            return;
        }

        const played = this.state.playedGames || [];
        if (!played.length) {
            section.style.display = 'none';
            return;
        }

        const tr = this.state.settings.language === 'tr';
        if (!forceRefresh && this._gamePersonalRecsCache?.items?.length) {
            this._paintGamePersonalRecs(section, container, subEl, this._gamePersonalRecsCache, tr);
            return;
        }

        const ranked = [...played].sort((a, b) =>
            (this.getGameUserRating(b.id) - this.getGameUserRating(a.id)) || (Number(b.total_rating || 0) - Number(a.total_rating || 0))
        );
        const pool = ranked.slice(0, Math.min(10, ranked.length));
        const seeds = (forceRefresh ? [...pool].sort(() => Math.random() - 0.5) : pool).slice(0, 3);

        const simIds = new Set();
        seeds.forEach(s => (s.similar_games || []).forEach(id => {
            const num = typeof id === 'object' ? id.id : Number(id);
            if (num && !this.isGameInList('playedGames', num) && !this.isGameInList('backlogGames', num) && !this.isGameInList('ignoredGames', num)) {
                simIds.add(num);
            }
        }));

        const idsArr = [...simIds].slice(0, 18);
        if (!idsArr.length) {
            section.style.display = 'none';
            return;
        }

        try {
            const raw = await this.igdbQuery('games', `fields ${GAME_FIELDS}; where id = (${idsArr.join(',')}) & cover != null & ${GAME_CLEAN_WHERE}; sort total_rating desc; limit 16;`);
            const items = raw
                .filter(g => this.isCleanGameEntry(g))
                .map(g => this.normalizeGame(g))
                .filter(g => g && g.cover_id);
            const seedNames = seeds.slice(0, 2).map(s => s.name).filter(Boolean);
            this._gamePersonalRecsCache = { items, seedNames };
            this._paintGamePersonalRecs(section, container, subEl, this._gamePersonalRecsCache, tr);
        } catch (e) {
            section.style.display = 'none';
        }
    }

    _paintGamePersonalRecs(section, container, subEl, cache, tr) {
        const fresh = cache.items.filter(g =>
            !this.isGameInList('playedGames', g.id) && !this.isGameInList('backlogGames', g.id) && !this.isGameInList('ignoredGames', g.id)
        );
        if (!fresh.length) {
            section.style.display = 'none';
            return;
        }
        section.style.display = 'block';
        if (subEl && cache.seedNames.length) {
            subEl.textContent = tr
                ? `${cache.seedNames.join(' & ')} oyunlarına göre`
                : `Because you played ${cache.seedNames.join(' & ')}`;
        }
        container.innerHTML = fresh.map(game => `
            <div class="movie-card game-card rec-shelf-card" data-game-id="${game.id}" onclick="app.openGameDetail(${game.id})">
                <div class="poster-wrapper">
                    <img class="movie-poster" src="${this.igdbCoverUrl(game.cover_id)}" alt="${this.escapeHtml(game.name)}" loading="lazy">
                    <div class="movie-info">
                        <div class="movie-title">${this.escapeHtml(game.name)}</div>
                        <div class="movie-meta">
                            <span class="movie-rating"><i class="fas fa-star"></i> ${this.igdbScore10(game)}</span>
                            <span>${this.igdbYear(game)}</span>
                        </div>
                    </div>
                </div>
                <div class="card-footer">
                    <button class="action-btn-flat" onclick="event.stopPropagation(); app.toggleGameList('backlogGames', ${game.id})" title="${tr ? 'Oynanacak' : 'Backlog'}">
                        <i class="fas fa-bookmark"></i> <span>${tr ? 'Oynanacak' : 'Backlog'}</span>
                    </button>
                    <button class="action-btn-flat" onclick="event.stopPropagation(); app.toggleGameList('playedGames', ${game.id})" title="${tr ? 'Oynadım' : 'Played'}">
                        <i class="fas fa-trophy"></i>
                    </button>
                </div>
            </div>`).join('');
    }

    // =========================================================================
    // 6. GAME DETAIL VIEW (MIRROR OF WATCH VIEW)
    // =========================================================================

    async openGameDetail(id, pushState = true) {
        const numId = Number(id);
        this.switchView('gameDetail', pushState, { gameId: numId });

        const titleEl = document.getElementById('gameDetailTitle');
        const metaEl = document.getElementById('gameDetailMeta');
        const stageEl = document.getElementById('gameMediaStage');
        const bodyEl = document.getElementById('gameDetailsBody');
        const trailerBtn = document.getElementById('gameDetailTrailerBtn');
        const tr = this.state.settings.language === 'tr';

        if (trailerBtn) trailerBtn.style.display = 'none';
        if (stageEl) stageEl.innerHTML = `<div class="person-loading"><i class="fas fa-spinner fa-spin"></i> ${tr ? 'Oyun bilgileri yükleniyor...' : 'Loading game details...'}</div>`;
        if (bodyEl) bodyEl.innerHTML = '';

        try {
            const detailFields = `${GAME_FIELDS},storyline,game_modes.name,involved_companies.developer,involved_companies.publisher,involved_companies.company.name,similar_games.id,similar_games.name,similar_games.game_type,similar_games.version_parent,similar_games.cover.image_id,similar_games.total_rating,similar_games.first_release_date`;
            const res = await this.igdbQuery('games', `fields ${detailFields}; where id = ${numId}; limit 1;`);
            const raw = res[0];
            if (!raw) throw new Error('Game not found');
            const game = this.normalizeGame(raw);
            game._similarRich = Array.isArray(raw.similar_games)
                ? raw.similar_games.filter(s => this.isCleanGameEntry(s) && s.cover?.image_id).slice(0, 14)
                : [];
            this.state.currentGameData = game;

            if (titleEl) titleEl.textContent = game.name;
            const year = this.igdbYear(game);
            const score = this.igdbScore10(game);
            if (metaEl) {
                metaEl.innerHTML = `
                    ${year ? `<span><i class="fas fa-calendar"></i> ${year}</span>` : ''}
                    ${score !== '—' ? `<span><i class="fas fa-star" style="color:var(--star);"></i> ${score}</span>` : ''}
                    ${game.platforms.length ? `<span><i class="fas fa-gamepad"></i> ${this.escapeHtml(game.platforms.slice(0, 4).join(' · '))}</span>` : ''}`;
            }

            if (trailerBtn) trailerBtn.style.display = game.videos.length ? 'flex' : 'none';

            this.renderGameMediaStage(game);
            this.renderGameDetailsBody(game);
            this.updateGameDetailActionsUI();
        } catch (e) {
            console.error('Game detail load failed:', e);
            if (stageEl) stageEl.innerHTML = `<div class="person-loading">${tr ? 'Oyun detayları yüklenemedi.' : 'Could not load game details.'}</div>`;
        }
    }

    renderGameMediaStage(game) {
        const stageEl = document.getElementById('gameMediaStage');
        if (!stageEl) return;
        const images = [...game.artworks, ...game.screenshots];
        const heroImg = images[0] ? this.igdbBackdropUrl(images[0]) : this.igdbCoverUrl(game.cover_id);

        const thumbsHtml = images.length > 1
            ? `<div class="game-gallery-strip">${images.slice(0, 8).map((imgId, i) => `
                <button type="button" class="game-gallery-thumb ${i === 0 ? 'active' : ''}" onclick="app.selectGameStageImage('${imgId}', this)">
                    <img src="${this.igdbCoverUrl(imgId, 't_screenshot_med')}" alt="" loading="lazy">
                </button>`).join('')}</div>`
            : '';

        stageEl.innerHTML = `
            <div class="game-hero-frame">
                <img id="gameStageHeroImg" src="${heroImg}" alt="${this.escapeHtml(game.name)}">
                ${game.videos.length ? `<button type="button" class="game-stage-play-trailer" onclick="app.openGameTrailerModal()"><i class="fas fa-play"></i> <span>${this.state.settings.language === 'tr' ? 'Fragmanı İzle' : 'Watch Trailer'}</span></button>` : ''}
            </div>
            ${thumbsHtml}`;
    }

    selectGameStageImage(imgId, btn) {
        const hero = document.getElementById('gameStageHeroImg');
        if (hero) hero.src = this.igdbBackdropUrl(imgId);
        document.querySelectorAll('.game-gallery-thumb').forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');
    }

    openGameTrailerModal() {
        const key = this.state.currentGameData?.videos?.[0];
        const modal = document.getElementById('trailerModal');
        const frame = document.getElementById('trailerIframe');
        const titleEl = document.getElementById('trailerModalTitle');
        if (!key || !modal || !frame) return;
        const tr = this.state.settings.language === 'tr';
        if (titleEl) titleEl.textContent = `${this.state.currentGameData.name} — ${tr ? 'Resmi Fragman' : 'Official Trailer'}`;
        frame.src = `https://www.youtube.com/embed/${encodeURIComponent(key)}?autoplay=1&rel=0`;
        modal.style.display = 'flex';
    }

    renderGameDetailPersonalPanelHtml() {
        const game = this.state.currentGameData;
        if (!game) return '';
        const tr = this.state.settings.language === 'tr';
        const rating = this.getGameUserRating(game.id);
        const playedEntry = (this.state.playedGames || []).find(g => Number(g.id) === Number(game.id));
        const todayMax = this.toDateInputValue?.(Date.now()) || '';
        const dateVal = this.toDateInputValue?.(playedEntry?.played_at) || '';

        const ratingBtns = Array.from({ length: 10 }, (_, idx) => {
            const n = idx + 1;
            return `<button type="button" class="user-rate-btn ${rating >= n ? 'filled' : ''} ${rating === n ? 'selected' : ''}" onclick="app.setGameUserRating(${game.id}, ${n})">${n}</button>`;
        }).join('');

        return `
            <div class="personal-panel-grid">
                <div class="personal-rating-block">
                    <div class="personal-block-head">
                        <span class="personal-block-title"><i class="fas fa-award"></i> ${tr ? 'Senin Puanın' : 'Your Rating'}</span>
                        <span class="personal-rating-readout">${rating > 0 ? `${rating} / 10` : (tr ? 'Puanlanmadı' : 'Not rated')}</span>
                    </div>
                    <div class="user-rating-bar">${ratingBtns}</div>
                </div>
                <div class="personal-date-block">
                    <div class="personal-block-head">
                        <span class="personal-block-title"><i class="fas fa-calendar-day"></i> ${tr ? 'Oynama Tarihi' : 'Play Date'}</span>
                    </div>
                    ${playedEntry
                        ? `<input type="date" class="watch-date-input" value="${dateVal}" max="${todayMax}" onchange="app.setGamePlayDate(${game.id}, this.value)">`
                        : `<span class="watch-date-hint">${tr ? 'Tarih düzenlemek için "Oynadım" olarak işaretle' : 'Mark as Played to set play date'}</span>`}
                </div>
            </div>`;
    }

    updateGameDetailPersonalPanel() {
        const el = document.getElementById('gamePersonalPanel');
        if (el) el.innerHTML = this.renderGameDetailPersonalPanelHtml();
    }

    renderGameDetailsBody(game) {
        const bodyEl = document.getElementById('gameDetailsBody');
        if (!bodyEl) return;
        const tr = this.state.settings.language === 'tr';

        const devs = (game.involved_companies || []).filter(c => c.developer && c.company?.name).map(c => c.company.name);
        const pubs = (game.involved_companies || []).filter(c => c.publisher && c.company?.name).map(c => c.company.name);
        const releaseDate = game.first_release_date
            ? new Date(game.first_release_date * 1000).toLocaleDateString(tr ? 'tr-TR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })
            : '—';
        const genresHtml = (game.genres || []).map(g => `<span class="detail-genre-chip">${this.escapeHtml(g.name)}</span>`).join('');
        const platformsHtml = (game.platforms || []).map(p => `<span class="detail-genre-chip game-plat-chip">${this.escapeHtml(p)}</span>`).join('');

        const similarHtml = (game._similarRich || []).map(s => {
            const sScore = s.total_rating ? (s.total_rating / 10).toFixed(1) : '';
            const sYear = s.first_release_date ? new Date(s.first_release_date * 1000).getFullYear() : '';
            const inPlayed = this.isGameInList('playedGames', s.id);
            const inBacklog = this.isGameInList('backlogGames', s.id);
            return `
                <div class="similar-card" onclick="app.openGameDetail(${s.id})" title="${this.escapeHtml(s.name)}">
                    <div class="similar-poster">
                        <img src="${this.igdbCoverUrl(s.cover.image_id)}" alt="${this.escapeHtml(s.name)}" loading="lazy">
                        ${sScore ? `<span class="similar-score"><i class="fas fa-star"></i> ${sScore}</span>` : ''}
                        ${inPlayed ? `<span class="similar-status watched"><i class="fas fa-trophy"></i></span>`
                            : (inBacklog ? `<span class="similar-status watchlist"><i class="fas fa-bookmark"></i></span>` : '')}
                    </div>
                    <div class="similar-title">${this.escapeHtml(s.name)}</div>
                    <div class="similar-year">${sYear}</div>
                </div>`;
        }).join('');

        bodyEl.innerHTML = `
            <div class="details-section personal-panel-section" id="gamePersonalPanel">
                ${this.renderGameDetailPersonalPanelHtml()}
            </div>

            <div class="details-section overview-section">
                <div class="details-section-header">
                    <h3><i class="fas fa-align-left"></i> ${tr ? 'Özet ve Hikaye' : 'Summary & Storyline'}</h3>
                </div>
                <p class="details-overview-text">${this.escapeHtml(game.summary || game.storyline || (tr ? 'Bu oyun için açıklama bulunmuyor.' : 'No summary available.'))}</p>
            </div>

            <div class="details-section info-section">
                <div class="details-section-header">
                    <h3><i class="fas fa-circle-info"></i> ${tr ? 'Oyun Künyesi' : 'Game Info'}</h3>
                </div>
                <div class="details-bento-grid">
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-code"></i> ${tr ? 'Geliştirici' : 'Developer'}</span>
                        <span class="bento-value">${this.escapeHtml([...new Set(devs)].join(', ') || '—')}</span>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-building"></i> ${tr ? 'Yayıncı' : 'Publisher'}</span>
                        <span class="bento-value">${this.escapeHtml([...new Set(pubs)].join(', ') || '—')}</span>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-star"></i> ${tr ? 'IGDB Puanı' : 'IGDB Rating'}</span>
                        <span class="bento-value"><i class="fas fa-star" style="color:var(--star);"></i> ${this.igdbScore10(game)} <small class="bento-sub">(${game.total_rating_count || 0} ${tr ? 'oy' : 'votes'})</small></span>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-calendar-day"></i> ${tr ? 'Çıkış Tarihi' : 'Release Date'}</span>
                        <span class="bento-value">${releaseDate}</span>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-tags"></i> ${tr ? 'Türler' : 'Genres'}</span>
                        <div class="bento-tags">${genresHtml || '—'}</div>
                    </div>
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-gamepad"></i> ${tr ? 'Platformlar' : 'Platforms'}</span>
                        <div class="bento-tags">${platformsHtml || '—'}</div>
                    </div>
                    ${game.game_modes.length ? `
                    <div class="bento-info-card">
                        <span class="bento-label"><i class="fas fa-users"></i> ${tr ? 'Oyun Modları' : 'Game Modes'}</span>
                        <span class="bento-value">${this.escapeHtml(game.game_modes.join(', '))}</span>
                    </div>` : ''}
                </div>
            </div>

            ${similarHtml ? `
            <div class="details-section similar-section">
                <div class="details-section-header">
                    <h3><i class="fas fa-sparkles"></i> ${tr ? 'Benzer Oyunlar' : 'Similar Games'}</h3>
                    <span class="details-section-sub">${game._similarRich.length} ${tr ? 'Öneri' : 'Picks'}</span>
                </div>
                <div class="similar-scroll">${similarHtml}</div>
            </div>` : ''}`;
    }

    handleGameDetailAction(listKey) {
        if (!this.state.currentGameData?.id) return;
        this.toggleGameList(listKey, this.state.currentGameData.id);
    }

    updateGameDetailActionsUI() {
        const id = this.state.currentGameData?.id;
        if (!id) return;
        const tr = this.state.settings.language === 'tr';
        const playedBtn = document.getElementById('gameTogglePlayedBtn');
        const backlogBtn = document.getElementById('gameToggleBacklogBtn');

        if (playedBtn) {
            const isPlayed = this.isGameInList('playedGames', id);
            playedBtn.classList.toggle('active', isPlayed);
            playedBtn.querySelector('span').textContent = isPlayed
                ? (tr ? 'Oynadım ✓' : 'Played ✓')
                : (tr ? 'Oynadım' : 'Played');
        }
        if (backlogBtn) {
            const isBacklog = this.isGameInList('backlogGames', id);
            backlogBtn.classList.toggle('active', isBacklog);
            backlogBtn.querySelector('span').textContent = isBacklog
                ? (tr ? 'Oynanacak ✓' : 'Backlog ✓')
                : (tr ? 'Oynanacak' : 'Backlog');
        }
    }

    goBackFromGame() {
        const prev = this.state.previousView;
        const gameViews = ['games', 'gamesPlayed', 'gamesBacklog', 'gamesStats', 'gamesCollections'];
        this.switchView(gameViews.includes(prev) ? prev : 'games');
    }
}
