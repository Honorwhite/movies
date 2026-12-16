// Loading lists from the browser and Supabase, saving them back
// These methods are attached to CineTrack in js/app.js.
class SyncMethods {
    safeJsonParse(raw, fallback) {
        if (!raw) return fallback;
        try {
            const parsed = JSON.parse(raw);
            return parsed == null ? fallback : parsed;
        } catch (_) {
            return fallback;
        }
    }

    safeStorageSet(key, value) {
        try {
            localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
            return true;
        } catch (e) {
            console.warn('localStorage write failed (quota/private mode):', key, e);
            return false;
        }
    }

    // Strip bloated TMDB fields (credits, videos, full season episode arrays, etc.)
    // so large libraries (600+ items) fit easily within mobile Safari's 5MB localStorage limit
    compactItemForStorage(item) {
        if (!item || typeof item !== 'object') return item;
        const out = {
            id: item.id,
            media_type: item.media_type
        };
        const keep = [
            'title', 'original_title', 'name', 'original_name',
            'poster_path', 'backdrop_path', 'logo_path',
            'release_date', 'first_air_date',
            'vote_average', 'vote_count',
            'runtime', 'episode_run_time', 'episode_runtimes', '_runtimesAt',
            'number_of_seasons', 'number_of_episodes', 'status', 'in_production',
            'genre_ids', 'imdb_id', 'original_language', 'tagline', 'watched_at'
        ];
        keep.forEach(k => {
            if (item[k] !== undefined && item[k] !== null && item[k] !== '') out[k] = item[k];
        });
        if (item.overview) {
            out.overview = item.overview.length > 420 ? item.overview.slice(0, 417) + '...' : item.overview;
        }
        if (Array.isArray(item.genres) && item.genres.length) {
            out.genres = item.genres.map(g => (typeof g === 'object' ? { id: g.id, name: g.name } : g));
        }
        if (Array.isArray(item.seasons) && item.seasons.length) {
            out.seasons = item.seasons.map(s => ({
                season_number: s.season_number,
                episode_count: s.episode_count,
                air_date: s.air_date || null
            }));
        }
        if (item.last_episode_to_air && typeof item.last_episode_to_air === 'object') {
            const ep = item.last_episode_to_air;
            out.last_episode_to_air = {
                season_number: ep.season_number,
                episode_number: ep.episode_number,
                air_date: ep.air_date || null,
                runtime: ep.runtime || null
            };
        }
        if (item.next_episode_to_air && typeof item.next_episode_to_air === 'object') {
            const ep = item.next_episode_to_air;
            out.next_episode_to_air = {
                season_number: ep.season_number,
                episode_number: ep.episode_number,
                air_date: ep.air_date || null,
                runtime: ep.runtime || null
            };
        }
        return out;
    }

    async loadMovieData() {
        const prefix = `ct_${this.state.user}_`;
        const legacyPrefix = `user_${this.state.user}_`;

        let watched = null, watchlist = null, ignored = null, watchedEpisodes = null, recentlyPlayed = null, userRatings = null, playbackProgress = null;
        let playedGames = null, backlogGames = null, ignoredGames = null, gameRatings = null;
        try {
            watched = localStorage.getItem(prefix + 'watched');
            watchlist = localStorage.getItem(prefix + 'watchlist');
            ignored = localStorage.getItem(prefix + 'ignored');
            watchedEpisodes = localStorage.getItem(prefix + 'watchedEpisodes');
            recentlyPlayed = localStorage.getItem(prefix + 'recentlyPlayed');
            userRatings = localStorage.getItem(prefix + 'userRatings');
            playbackProgress = localStorage.getItem(prefix + 'playbackProgress');
            playedGames = localStorage.getItem(prefix + 'playedGames');
            backlogGames = localStorage.getItem(prefix + 'backlogGames');
            ignoredGames = localStorage.getItem(prefix + 'ignoredGames');
            gameRatings = localStorage.getItem(prefix + 'gameRatings');

            if (!watched) {
                watched = localStorage.getItem(legacyPrefix + 'watched_list');
                if (watched) this.safeStorageSet(prefix + 'watched', watched);
            }
            if (!watchlist) {
                watchlist = localStorage.getItem(legacyPrefix + 'watchlist_list');
                if (watchlist) this.safeStorageSet(prefix + 'watchlist', watchlist);
            }
            if (!ignored) {
                ignored = localStorage.getItem(legacyPrefix + 'ignored_list');
                if (ignored) this.safeStorageSet(prefix + 'ignored', ignored);
            }
        } catch (_) {}

        this.state.watched = this.safeJsonParse(watched, []);
        this.state.watchlist = this.safeJsonParse(watchlist, []);
        this.state.ignored = this.safeJsonParse(ignored, []);
        this.state.watchedEpisodes = this.safeJsonParse(watchedEpisodes, {});
        this.state.recentlyPlayed = this.safeJsonParse(recentlyPlayed, []);
        this.state.userRatings = this.safeJsonParse(userRatings, {});
        this.state.playbackProgress = this.safeJsonParse(playbackProgress, {});
        this.state.playedGames = this.safeJsonParse(playedGames, []);
        this.state.backlogGames = this.safeJsonParse(backlogGames, []);
        this.state.ignoredGames = this.safeJsonParse(ignoredGames, []);
        this.state.gameRatings = this.safeJsonParse(gameRatings, {});

        // Check and clean: if an item is in watchlist, it must not be in watched
        if (this.ensureListIntegrity()) {
            this.saveMovieData();
        }

        this.renderStats();
        this.renderRecentlyPlayed();
        this.renderWatchlistSpotlightBanner();
        this.renderPersonalRecommendations?.();
        this.renderGameSpotlightBanner?.();
        if (this.state.currentView === 'games') this.renderPersonalGameRecommendations?.(false);
        if (this.state.currentView === 'gamesPlayed') this.renderGameUserList?.('playedGames');
        if (this.state.currentView === 'gamesBacklog') this.renderGameUserList?.('backlogGames');
        if (this.state.currentView === 'gamesStats') this.renderGamesStats?.();
        if (this.state.currentView === 'gamesCollections') this.renderGamesCollections?.(false);
        this.refreshZeroRatings();

        // 3. Fetch from Cloud in background (Non-blocking)
        this.fetchFromCloud().then(() => {
            this.renderStats();
            this.renderRecentlyPlayed();
            this.renderWatchlistSpotlightBanner();
            this.renderPersonalRecommendations?.();
            this.renderGameSpotlightBanner?.();
            if (this.state.currentView === 'watched') this.renderUserList('watched');
            if (this.state.currentView === 'watchlist') this.renderUserList('watchlist');
            if (this.state.currentView === 'games') this.renderPersonalGameRecommendations?.(false);
            if (this.state.currentView === 'gamesPlayed') this.renderGameUserList?.('playedGames');
            if (this.state.currentView === 'gamesBacklog') this.renderGameUserList?.('backlogGames');
            if (this.state.currentView === 'gamesStats') this.renderGamesStats?.();
            if (this.state.currentView === 'gamesCollections') this.renderGamesCollections?.(false);
            this.refreshZeroRatings();
            this.loadEpisodeRuntimes();
            this.checkNewEpisodes();
        });
    }

    async fetchFromCloud() {
        if (!this.state.user || !sb) return;

        try {
            const { data, error } = await sb
                .from('movie_tracker')
                .select('content')
                .eq('id', this.cloudRowId());
            if (error) console.error('Failed to fetch from cloud:', error);

            if (!error) {
                if (data.length > 0) {
                    const cloudData = data[0].content;

                    this.state.watched = (cloudData.watched || []).map(i => this.compactItemForStorage(i));
                    this.state.watchlist = (cloudData.watchlist || []).map(i => this.compactItemForStorage(i));
                    this.state.ignored = (cloudData.ignored || []).map(i => this.compactItemForStorage(i));

                    // Check and clean: if an item is in watchlist, it must not be in watched
                    const cleaned = this.ensureListIntegrity();

                    if (cloudData.watchedEpisodes) {
                        this.state.watchedEpisodes = cloudData.watchedEpisodes;
                        this.safeStorageSet(`ct_${this.state.user}_watchedEpisodes`, this.state.watchedEpisodes);
                    }
                    if (cloudData.userRatings && typeof cloudData.userRatings === 'object') {
                        this.state.userRatings = { ...this.state.userRatings, ...cloudData.userRatings };
                        this.safeStorageSet(`ct_${this.state.user}_userRatings`, this.state.userRatings);
                    }
                    if (cloudData.playbackProgress && typeof cloudData.playbackProgress === 'object') {
                        this.state.playbackProgress = { ...this.state.playbackProgress, ...cloudData.playbackProgress };
                        this.safeStorageSet(`ct_${this.state.user}_playbackProgress`, this.state.playbackProgress);
                    }

                    // Games Mode lists (same Supabase account row)
                    const compactGame = g => (this.compactGameForStorage ? this.compactGameForStorage(g) : g);
                    if (Array.isArray(cloudData.playedGames)) {
                        this.state.playedGames = cloudData.playedGames.map(compactGame);
                        this.safeStorageSet(`ct_${this.state.user}_playedGames`, this.state.playedGames);
                    }
                    if (Array.isArray(cloudData.backlogGames)) {
                        this.state.backlogGames = cloudData.backlogGames.map(compactGame);
                        this.safeStorageSet(`ct_${this.state.user}_backlogGames`, this.state.backlogGames);
                    }
                    if (Array.isArray(cloudData.ignoredGames)) {
                        this.state.ignoredGames = cloudData.ignoredGames.map(compactGame);
                        this.safeStorageSet(`ct_${this.state.user}_ignoredGames`, this.state.ignoredGames);
                    }
                    if (cloudData.gameRatings && typeof cloudData.gameRatings === 'object') {
                        this.state.gameRatings = { ...this.state.gameRatings, ...cloudData.gameRatings };
                        this.safeStorageSet(`ct_${this.state.user}_gameRatings`, this.state.gameRatings);
                    }

                    // Save compact lists back to local storage
                    this.safeStorageSet(`ct_${this.state.user}_watched`, this.state.watched);
                    this.safeStorageSet(`ct_${this.state.user}_watchlist`, this.state.watchlist);
                    this.safeStorageSet(`ct_${this.state.user}_ignored`, this.state.ignored);

                    if (cleaned) {
                        this.syncWithCloud();
                    }

                    if (cloudData.settings) {
                        this.state.settings = { ...this.state.settings, ...cloudData.settings };
                        this.safeStorageSet('ct_compact_mode', String(this.state.settings.compactMode));
                        this.safeStorageSet('ct_lang', String(this.state.settings.language));
                        this.safeStorageSet('ct_auto_tr_sub', String(this.state.settings.autoTurkishSub));
                        this.safeStorageSet('ct_auto_source', String(this.state.settings.autoSource === true));
                        this.applySettings();
                        this.updateProfileUI();
                    }

                    console.log('Data restored from Supabase');
                }
            }
        } catch (e) {
            console.error('Failed to fetch from cloud:', e);
        }
    }

    syncWithCloud() {
        if (!this.state.user || !sb) return;
        clearTimeout(this._syncTimer);
        this._syncTimer = setTimeout(() => this.flushCloudSync(), 1500);
    }

    async flushCloudSync() {
        if (!this.state.user || !sb) return;

        try {
            const compactWatched = (this.state.watched || []).map(i => this.compactItemForStorage(i));
            const compactWatchlist = (this.state.watchlist || []).map(i => this.compactItemForStorage(i));
            const compactIgnored = (this.state.ignored || []).map(i => this.compactItemForStorage(i));
            const compactGame = g => (this.compactGameForStorage ? this.compactGameForStorage(g) : g);
            const compactPlayedGames = (this.state.playedGames || []).map(compactGame);
            const compactBacklogGames = (this.state.backlogGames || []).map(compactGame);
            const compactIgnoredGames = (this.state.ignoredGames || []).map(compactGame);

            const { error } = await sb
                .from('movie_tracker')
                .upsert({
                    id: this.cloudRowId(),
                    owner: this.state.uid,
                    content: {
                        watched: compactWatched,
                        watchlist: compactWatchlist,
                        ignored: compactIgnored,
                        watchedEpisodes: this.state.watchedEpisodes || {},
                        userRatings: this.state.userRatings || {},
                        playbackProgress: this.state.playbackProgress || {},
                        playedGames: compactPlayedGames,
                        backlogGames: compactBacklogGames,
                        ignoredGames: compactIgnoredGames,
                        gameRatings: this.state.gameRatings || {},
                        settings: this.state.settings,
                        lastUpdated: Date.now()
                    }
                });
            if (error) console.warn('Cloud sync failed:', error);
            else this.scheduleSharedListUpdate();
        } catch (e) {
            console.warn('Cloud sync failed:', e);
        }
    }
}
