// Core: state and startup
class CineTrack {
    constructor() {
        this.state = {
            user: null,
            watched: [],
            watchlist: [],
            trending: [],
            search: [],
            ignored: [],
            watchedEpisodes: {},
            recentlyPlayed: [],
            userRatings: {},
            playbackProgress: {},
            discoverFilters: {
                open: false,
                type: 'all',
                genre: '',
                decade: '',
                minRating: '',
                maxRuntime: '',
                language: '',
                sortBy: 'popularity.desc'
            },
            spotlightPicks: [],
            spotlightActiveIndex: 0,
            page: 1,
            isSearching: false,
            isLoading: false,
            currentView: 'search',
            previousView: 'search',
            settings: {
                compactMode: localStorage.getItem('ct_compact_mode') === 'true',
                language: localStorage.getItem('ct_lang') || 'tr',
                autoTurkishSub: localStorage.getItem('ct_auto_tr_sub') === 'true',
                autoSource: localStorage.getItem('ct_auto_source') === 'true',
                tvMode: localStorage.getItem('ct_tv_mode') === 'true',
                autoPlay: localStorage.getItem('ct_auto_play') !== 'false',
                episodeNotifications: localStorage.getItem('ct_episode_notifications') === 'true',
                shareId: null
            },
            player: {
                id: null,
                type: 'movie',
                season: 1,
                episode: 1
            },
            sortStates: {
                watched: { field: '', direction: 'desc' },
                watchlist: { field: '', direction: 'desc' }
            },
            listFilters: {
                watched: { genre: 'all', query: '', mediaType: 'all' },
                watchlist: { genre: 'all', query: '', mediaType: 'all' }
            },
            genres: {},
            scrollPositions: {},
            collectionsCache: {},
            colFilter: 'ongoing',
            currentCatalog: null,
            universeFilter: 'all',
            universeSearchQuery: '',
            activeUniverseModalId: null,
            activeModalTag: 'all',

            // Games Mode (IGDB v4, same user account)
            appMode: (function () {
                try { return localStorage.getItem('ct_app_mode') === 'games' ? 'games' : 'movies'; }
                catch (_) { return 'movies'; }
            })(),
            playedGames: [],
            backlogGames: [],
            ignoredGames: [],
            gameRatings: {},
            gameDiscover: [],
            gameSearch: [],
            gamePage: 0,
            isGameSearching: false,
            isGameLoading: false,
            currentGameCatalog: null,
            gameFilters: {
                open: false,
                platform: '',
                genre: '',
                decade: '',
                minRating: '',
                sortBy: 'total_rating_count desc'
            },
            gameListFilters: {
                playedGames: { genre: 'all', query: '' },
                backlogGames: { genre: 'all', query: '' }
            },
            gameSortStates: {
                playedGames: { field: '', direction: 'desc' },
                backlogGames: { field: '', direction: 'desc' }
            },
            gameSpotlightPicks: [],
            gameSpotlightIndex: 0,
            currentGameData: null,
            gameStatsMode: 'year',
            gameStatsSelectedBucket: null,
            gameColFilter: 'all',
            gameColSearchQuery: '',
            activeGameColModalFilter: 'all'
        };

        this.init();
    }

    async init() {
        console.log('CineTrack Initializing...');
        const hideLoader = () => {
            const loader = document.getElementById('appLoader');
            if (loader) loader.classList.add('hidden');
        };
        // Hard safety net: never leave the user stuck on the loading screen
        const safetyTimer = setTimeout(hideLoader, 4500);

        try {
            // A shared watchlist link (?share=…) shows a read-only page; no login needed
            if (await this.openSharedListFromUrl()) {
                clearTimeout(safetyTimer);
                return;
            }
            try { localStorage.removeItem('ct_synced_universe_items'); } catch (_) {}
            this.checkDisclaimerState();
            this.applySettings();
            this.applyAppMode?.();
            this.setupEventListeners();
            await this.checkAuth();
            this.initInfiniteScroll();
            this.renderCatalogs();
            this.setLanguageUI();

            // Non-blocking background fetches so slow TMDB/network never blocks startup
            this.fetchGenres().then(() => {
                if (this.state.currentView === 'watched') this.renderUserList('watched');
                if (this.state.currentView === 'watchlist') this.renderUserList('watchlist');
            });
            this.syncCuratedUniverses();
            if (this.state.user) {
                this.loadMovieData();
                if (this.state.appMode === 'games') {
                    this.switchView('games', false);
                    this.initGamesIfNeeded?.();
                } else {
                    this.fetchTrending();
                }
            } else if (this.state.appMode === 'games') {
                this.switchView('games', false);
            }
        } catch (e) {
            console.error('CineTrack init error:', e);
        } finally {
            clearTimeout(safetyTimer);
            setTimeout(hideLoader, 200);
        }
    }
}

// Attach the feature files (js/auth.js, js/lists.js, ...) to CineTrack.
// A method name defined twice is an error, so one copy can never silently replace another.
[
    typeof AuthMethods !== 'undefined' && AuthMethods,
    typeof SyncMethods !== 'undefined' && SyncMethods,
    typeof DiscoverMethods !== 'undefined' && DiscoverMethods,
    typeof StatsMethods !== 'undefined' && StatsMethods,
    typeof UniversesMethods !== 'undefined' && UniversesMethods,
    typeof ListsMethods !== 'undefined' && ListsMethods,
    typeof EpisodesMethods !== 'undefined' && EpisodesMethods,
    typeof SpotlightMethods !== 'undefined' && SpotlightMethods,
    typeof SettingsMethods !== 'undefined' && SettingsMethods,
    typeof ViewsMethods !== 'undefined' && ViewsMethods,
    typeof PlayerMethods !== 'undefined' && PlayerMethods,
    typeof TransferMethods !== 'undefined' && TransferMethods,
    typeof RemindersMethods !== 'undefined' && RemindersMethods,
    typeof ShareMethods !== 'undefined' && ShareMethods,
    typeof ExtrasMethods !== 'undefined' && ExtrasMethods,
    typeof GamesMethods !== 'undefined' && GamesMethods,
    typeof GamesHubMethods !== 'undefined' && GamesHubMethods,
].filter(Boolean).forEach(mixin => {
    Object.getOwnPropertyNames(mixin.prototype).forEach(name => {
        if (name === 'constructor') return;
        if (Object.prototype.hasOwnProperty.call(CineTrack.prototype, name)) {
            throw new Error(`CineTrack: method "${name}" is defined twice (${mixin.name})`);
        }
        Object.defineProperty(CineTrack.prototype, name, Object.getOwnPropertyDescriptor(mixin.prototype, name));
    });
});

// Global instance for onclick handlers
const app = new CineTrack();
window.app = app;
