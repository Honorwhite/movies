const CONFIG = {
    TMDB_KEY: '4a9f3fe6b13e66b0dd355b7318b7e0e4',
    BASE_IMG: 'https://image.tmdb.org/t/p/w500',
    THUMB_IMG: 'https://image.tmdb.org/t/p/w185',
    MODAL_IMG: 'https://image.tmdb.org/t/p/w342',
    BACKDROP_IMG: 'https://image.tmdb.org/t/p/w780',
    HERO_IMG: 'https://image.tmdb.org/t/p/original',
    SUPABASE_URL: 'https://gbdqycgclxhblhhjhpbm.supabase.co',
    AUTH_EMAIL_DOMAIN: 'users.cinetrack.app',
    SUPABASE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdiZHF5Y2djbHhoYmxoaGpocGJtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc0Njk2MjMsImV4cCI6MjA4MzA0NTYyM30.85TIwLzahIY30zRlY_y2afw_eziDaYLhXWCCh1HZu5I'
};

const MIN_PASSWORD_LENGTH = 4;
const sb = (window.supabase && typeof window.supabase.createClient === 'function')
    ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY)
    : null;

const CATALOGS = [
    { id: 'imdb_top', tr: 'IMDB Top', en: 'IMDB Top', icon: 'fa-star', type: 'movie', endpoint: 'discover/movie?sort_by=vote_average.desc&vote_count.gte=10000' },
    { id: 'horror', tr: 'Korku Klasikleri', en: 'Horror Classics', icon: 'fa-ghost', type: 'movie', endpoint: 'discover/movie?with_genres=27&primary_release_date.lte=1999-12-31&sort_by=vote_average.desc&vote_count.gte=1000' },
    { id: 'popular_tv', tr: 'Popüler Diziler', en: 'Popular TV', icon: 'fa-tv', type: 'tv', endpoint: 'discover/tv?sort_by=popularity.desc&vote_count.gte=1000' },
    { id: 'action', tr: 'Aksiyon', en: 'Action', icon: 'fa-fire', type: 'movie', endpoint: 'discover/movie?with_genres=28&sort_by=popularity.desc' },
    { id: 'sci_fi', tr: 'Bilim Kurgu', en: 'Sci-Fi', icon: 'fa-robot', type: 'movie', endpoint: 'discover/movie?with_genres=878&sort_by=popularity.desc' },
    { id: 'comedy', tr: 'Komedi', en: 'Comedy', icon: 'fa-laugh-beam', type: 'movie', endpoint: 'discover/movie?with_genres=35&sort_by=popularity.desc' },
    { id: 'drama', tr: 'Dram', en: 'Drama', icon: 'fa-theater-masks', type: 'movie', endpoint: 'discover/movie?with_genres=18&sort_by=popularity.desc' },
    { id: 'adventure', tr: 'Macera', en: 'Adventure', icon: 'fa-mountain', type: 'movie', endpoint: 'discover/movie?with_genres=12&sort_by=popularity.desc' },
    { id: 'mystery', tr: 'Gizem', en: 'Mystery', icon: 'fa-mask', type: 'movie', endpoint: 'discover/movie?with_genres=9648&sort_by=popularity.desc' },
    { id: 'thriller', tr: 'Gerilim', en: 'Thriller', icon: 'fa-user-secret', type: 'movie', endpoint: 'discover/movie?with_genres=53&sort_by=popularity.desc' },
    { id: 'animation', tr: 'Animasyon', en: 'Animation', icon: 'fa-film', type: 'movie', endpoint: 'discover/movie?with_genres=16&sort_by=popularity.desc' }
];

const LIST_GENRES_CONFIG = [
    { id: 'all', tr: 'Tümü', en: 'All', icon: 'fa-layer-group', genre_ids: [] },
    { id: 'horror', tr: 'Korku', en: 'Horror', icon: 'fa-ghost', genre_ids: [27] },
    { id: 'comedy', tr: 'Komedi', en: 'Comedy', icon: 'fa-laugh-beam', genre_ids: [35] },
    { id: 'action', tr: 'Aksiyon', en: 'Action', icon: 'fa-fire', genre_ids: [28, 10759] },
    { id: 'sci_fi', tr: 'Bilim Kurgu', en: 'Sci-Fi', icon: 'fa-robot', genre_ids: [878, 10765] },
    { id: 'drama', tr: 'Dram', en: 'Drama', icon: 'fa-theater-masks', genre_ids: [18] },
    { id: 'thriller', tr: 'Gerilim', en: 'Thriller', icon: 'fa-user-secret', genre_ids: [53] },
    { id: 'adventure', tr: 'Macera', en: 'Adventure', icon: 'fa-mountain', genre_ids: [12, 10759] },
    { id: 'animation', tr: 'Animasyon', en: 'Animation', icon: 'fa-film', genre_ids: [16] },
    { id: 'romance', tr: 'Romantik', en: 'Romance', icon: 'fa-heart', genre_ids: [10749] },
    { id: 'crime', tr: 'Suç', en: 'Crime', icon: 'fa-fingerprint', genre_ids: [80] },
    { id: 'fantasy', tr: 'Fantastik', en: 'Fantasy', icon: 'fa-wand-magic-sparkles', genre_ids: [14, 10765] },
    { id: 'mystery', tr: 'Gizem', en: 'Mystery', icon: 'fa-mask', genre_ids: [9648] },
    { id: 'documentary', tr: 'Belgesel', en: 'Documentary', icon: 'fa-video', genre_ids: [99] },
    { id: 'family', tr: 'Aile', en: 'Family', icon: 'fa-people-roof', genre_ids: [10751] }
];

// Standalone alternate cuts that have their own TMDB ID (directly switchable on the watch page)
const MOVIE_EDITION_GROUPS = [
    {
        editions: [
            { id: 141052, type: 'movie', tr: 'Sinema Sürümü (2017)', en: 'Theatrical (2017)', badge: '120 dk' },
            { id: 791373, type: 'movie', tr: "Zack Snyder's Cut", en: "Zack Snyder's Cut", badge: '242 dk' }
        ]
    },
    {
        editions: [
            { id: 634649, type: 'movie', tr: 'Sinema Sürümü', en: 'Theatrical Cut', badge: '148 dk' },
            { id: 1874871, type: 'movie', tr: 'Extended (More Fun Stuff)', en: 'The More Fun Stuff Version', badge: '+11 dk' }
        ]
    },
    {
        editions: [
            { id: 383498, type: 'movie', tr: 'Orijinal Sürüm', en: 'Theatrical Cut', badge: '119 dk' },
            { id: 567604, type: 'movie', tr: 'Once Upon a Deadpool', en: 'Once Upon a Deadpool', badge: 'PG-13' }
        ]
    },
    {
        editions: [
            { id: 8536, type: 'movie', tr: 'Sinema Sürümü (1980)', en: 'Theatrical (1980)', badge: '127 dk' },
            { id: 624479, type: 'movie', tr: 'Richard Donner Cut', en: 'Richard Donner Cut', badge: '116 dk' }
        ]
    },
    {
        editions: [
            { id: 24, type: 'movie', tr: 'Vol. 1', en: 'Vol. 1', badge: '111 dk' },
            { id: 393, type: 'movie', tr: 'Vol. 2', en: 'Vol. 2', badge: '136 dk' },
            { id: 414419, type: 'movie', tr: 'The Whole Bloody Affair', en: 'The Whole Bloody Affair', badge: '254 dk' }
        ]
    },
    {
        editions: [
            { id: 273248, type: 'movie', tr: 'Sinema Sürümü', en: 'Theatrical Cut', badge: '168 dk' },
            { id: 320534, type: 'tv', tr: 'Extended Mini Dizi', en: 'Extended Miniseries', badge: '4 Bölüm' }
        ]
    }
];

// Iconic Extended / Director's Cuts that share a single TMDB ID (no separate embed ID exists upstream)
const SAME_ID_EXTENDED_NOTES = {
    299534: { tr: 'Encore Sürümü (+7 dk ek sahne & saygı duruşu)', en: 'Encore Edition (+7 min bonus & tribute)' },
    120:    { tr: 'Extended Edition (+30 dk · 208 dk)', en: 'Extended Edition (+30 min · 208 min)' },
    121:    { tr: 'Extended Edition (+44 dk · 223 dk)', en: 'Extended Edition (+44 min · 223 min)' },
    122:    { tr: 'Extended Edition (+51 dk · 252 dk)', en: 'Extended Edition (+51 min · 252 min)' },
    49051:  { tr: 'Extended Edition (+13 dk)', en: 'Extended Edition (+13 min)' },
    57158:  { tr: 'Extended Edition (+25 dk)', en: 'Extended Edition (+25 min)' },
    122917: { tr: 'Extended Edition (+20 dk)', en: 'Extended Edition (+20 min)' },
    209112: { tr: 'Ultimate Edition (+31 dk · 182 dk)', en: 'Ultimate Edition (+31 min · 182 min)' },
    1495:   { tr: "Director's Cut (+45 dk · 190 dk)", en: "Director's Cut (+45 min · 190 min)" },
    19995:  { tr: "Collector's Extended Cut (+16 dk)", en: "Collector's Extended Cut (+16 min)" },
    13183:  { tr: 'Ultimate Cut (+53 dk · 215 dk)', en: 'Ultimate Cut (+53 min · 215 min)' },
    78:     { tr: 'The Final Cut (117 dk)', en: 'The Final Cut (117 min)' },
    28:     { tr: 'Final Cut (183 dk) / Redux (202 dk)', en: 'Final Cut (183 min) / Redux (202 min)' },
    679:    { tr: 'Special Edition (+17 dk)', en: 'Special Edition (+17 min)' },
    530385: { tr: "Director's Cut (+24 dk · 171 dk)", en: "Director's Cut (+24 min · 171 min)" },
    297761: { tr: 'Extended Cut (+11 dk)', en: 'Extended Cut (+11 min)' },
    848326: { tr: "Director's Cut — Chalice of Blood (+70 dk)", en: "Director's Cut — Chalice of Blood (+70 min)" },
    934632: { tr: "Director's Cut — Curse of Forgiveness (+51 dk)", en: "Director's Cut — Curse of Forgiveness (+51 min)" },
    127585: { tr: 'The Rogue Cut (+17 dk)', en: 'The Rogue Cut (+17 min)' },
    558:    { tr: 'Spider-Man 2.1 Extended (+8 dk)', en: 'Spider-Man 2.1 Extended (+8 min)' },
    141:    { tr: "Director's Cut (+20 dk)", en: "Director's Cut (+20 min)" }
};
