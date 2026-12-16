// Games Statistics (Release-Year Analytics) & Games Collections / Franchises (IGDB v4)
// Attached to CineTrack in js/app.js.

const GAME_CURATED_COLLECTIONS = [
    // --- Iconic Game Series ---
    {
        id: 'gcol-metal-gear',
        category: 'series',
        collections: [44, 2128],
        minVotes: 20,
        name: 'Metal Gear Serisi',
        nameEn: 'Metal Gear Series',
        creator: 'Hideo Kojima · Konami',
        tagline: 'Gizlilik aksiyon türünü yaratan efsanevi taktiksel casusluk serisi.',
        taglineEn: 'The legendary tactical espionage action series that defined stealth gaming.',
        accent: '#10b981',
        icon: 'fa-user-secret',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-witcher',
        category: 'series',
        collections: [62],
        minVotes: 20,
        name: 'The Witcher Serisi',
        nameEn: 'The Witcher Series',
        creator: 'CD Projekt RED',
        tagline: 'Rivialı Geralt’ın canavarlar, büyü ve politik entrikalarla dolu destanı.',
        taglineEn: 'Geralt of Rivia’s dark fantasy saga of monsters, choices, and destiny.',
        accent: '#ef4444',
        icon: 'fa-khanda',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-gta',
        category: 'series',
        collections: [847],
        minVotes: 40,
        name: 'Grand Theft Auto Serisi',
        nameEn: 'Grand Theft Auto Series',
        creator: 'Rockstar North',
        tagline: 'Açık dünya oyunculuğuna yön veren suç ve özgürlük efsanesi.',
        taglineEn: 'The open-world crime saga that reshaped modern video games.',
        accent: '#f59e0b',
        icon: 'fa-car-burst',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-red-dead',
        category: 'series',
        collections: [366, 2100],
        minVotes: 20,
        name: 'Red Dead Serisi',
        nameEn: 'Red Dead Series',
        creator: 'Rockstar Games',
        tagline: 'Vahşi Batı’nın son günlerinde geçen sinematik hayatta kalma ve kefaret hikayeleri.',
        taglineEn: 'Cinematic tales of outlaws, loyalty, and redemption in the dying Wild West.',
        accent: '#dc2626',
        icon: 'fa-hat-cowboy',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-god-of-war',
        category: 'series',
        collections: [70],
        minVotes: 25,
        name: 'God of War Serisi',
        nameEn: 'God of War Series',
        creator: 'Santa Monica Studio',
        tagline: 'Kratos’un Yunan mitolojisinden İskandinav diyarlarına uzanan destansı yolculuğu.',
        taglineEn: 'Kratos’s mythic journey from Olympus to the Norse realms.',
        accent: '#3b82f6',
        icon: 'fa-shield-halved',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-last-of-us',
        category: 'series',
        collections: [864],
        minVotes: 20,
        name: 'The Last of Us Serisi',
        nameEn: 'The Last of Us Series',
        creator: 'Naughty Dog',
        tagline: 'Salgın sonrası dünyada hayatta kalma, bağ ve insanlık üzerine unutulmaz hikaye.',
        taglineEn: 'An unforgettable post-apocalyptic tale of survival and humanity.',
        accent: '#22c55e',
        icon: 'fa-leaf',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-resident-evil',
        category: 'series',
        collections: [83],
        minVotes: 45,
        name: 'Resident Evil Serisi',
        nameEn: 'Resident Evil Series',
        creator: 'Capcom',
        tagline: 'Hayatta kalma korku türünün kralı: Raccoon City’den modern remake’lere.',
        taglineEn: 'The king of survival horror from Raccoon City to modern remakes.',
        accent: '#e11d48',
        icon: 'fa-biohazard',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-dark-souls',
        category: 'series',
        collections: [543],
        minVotes: 20,
        name: 'Dark Souls Üçlemesi',
        nameEn: 'Dark Souls Trilogy',
        creator: 'FromSoftware',
        tagline: 'Karanlık fantezi atmosferi ve acımasız dövüş sistemiyle Soulslike türünün doğuşu.',
        taglineEn: 'The dark fantasy trilogy that birthed the Soulslike genre.',
        accent: '#f97316',
        icon: 'fa-fire-flame-curved',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-elder-scrolls',
        category: 'series',
        collections: [6],
        minVotes: 30,
        name: 'The Elder Scrolls Serisi',
        nameEn: 'The Elder Scrolls Series',
        creator: 'Bethesda Game Studios',
        tagline: 'Tamriel kıtasında sınırsız özgürlük sunan efsanevi açık dünya RPG serisi.',
        taglineEn: 'Boundless open-world fantasy RPG adventures across Tamriel.',
        accent: '#eab308',
        icon: 'fa-dragon',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-assassins-creed',
        category: 'series',
        collections: [18],
        minVotes: 60,
        name: "Assassin's Creed Serisi",
        nameEn: "Assassin's Creed Series",
        creator: 'Ubisoft',
        tagline: 'Tarihin en önemli dönemlerinde Suikastçılar ve Tapınakçılar arasındaki gizli savaş.',
        taglineEn: 'The secret war between Assassins and Templars across human history.',
        accent: '#06b6d4',
        icon: 'fa-feather-pointed',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-mass-effect',
        category: 'series',
        collections: [25],
        minVotes: 25,
        name: 'Mass Effect Serisi',
        nameEn: 'Mass Effect Series',
        creator: 'BioWare',
        tagline: 'Komutan Shepard’ın galaksiyi kurtarmak için verdiği karar odaklı bilim kurgu destanı.',
        taglineEn: 'Commander Shepard’s choice-driven sci-fi space opera.',
        accent: '#38bdf8',
        icon: 'fa-rocket',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-halflife-portal',
        category: 'series',
        collections: [35, 87],
        minVotes: 25,
        name: 'Half-Life & Portal Evreni',
        nameEn: 'Half-Life & Portal Universe',
        creator: 'Valve',
        tagline: 'Black Mesa ve Aperture Science evreninde geçen FPS ve bulmaca başyapıtları.',
        taglineEn: 'Groundbreaking FPS and puzzle masterpieces set in the Black Mesa / Aperture universe.',
        accent: '#fb923c',
        icon: 'fa-atom',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-batman-arkham',
        category: 'series',
        collections: [68],
        minVotes: 25,
        name: 'Batman: Arkham Serisi',
        nameEn: 'Batman: Arkham Series',
        creator: 'Rocksteady Studios',
        tagline: 'Süper kahraman oyunlarının çıtasını belirleyen karanlık Gotham destanı.',
        taglineEn: 'The definitive dark superhero saga across Gotham City.',
        accent: '#6366f1',
        icon: 'fa-mask',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-bioshock',
        category: 'series',
        collections: [1],
        minVotes: 25,
        name: 'BioShock Serisi',
        nameEn: 'BioShock Series',
        creator: 'Irrational Games · 2K',
        tagline: 'Okyanusun dibindeki Rapture’dan gökyüzündeki Columbia’ya distopik başyapıtlar.',
        taglineEn: 'Dystopian FPS masterpieces from undersea Rapture to floating Columbia.',
        accent: '#0ea5e9',
        icon: 'fa-water',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-uncharted',
        category: 'series',
        collections: [97],
        minVotes: 25,
        name: 'Uncharted Serisi',
        nameEn: 'Uncharted Series',
        creator: 'Naughty Dog',
        tagline: 'Nathan Drake ile kayıp hazinelerin peşinde nefes kesen aksiyon macera.',
        taglineEn: 'Globetrotting treasure-hunting adventures starring Nathan Drake.',
        accent: '#d97706',
        icon: 'fa-compass',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-fallout',
        category: 'series',
        collections: [3],
        minVotes: 35,
        name: 'Fallout Serisi',
        nameEn: 'Fallout Series',
        creator: 'Interplay · Bethesda · Obsidian',
        tagline: 'Nükleer kıyamet sonrası retro-fütüristik çorak topraklarda hayatta kalma RPG’si.',
        taglineEn: 'Retro-futuristic post-nuclear RPG survival across the Wasteland.',
        accent: '#84cc16',
        icon: 'fa-radiation',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-silent-hill',
        category: 'series',
        collections: [63],
        minVotes: 25,
        name: 'Silent Hill Serisi',
        nameEn: 'Silent Hill Series',
        creator: 'Team Silent · Konami',
        tagline: 'Sisli kasabanın derinliklerinde geçen psikolojik korku başyapıtları.',
        taglineEn: 'Atmospheric psychological horror hidden beneath the fog.',
        accent: '#94a3b8',
        icon: 'fa-ghost',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-doom',
        category: 'series',
        collections: [129],
        minVotes: 30,
        name: 'DOOM Serisi',
        nameEn: 'DOOM Series',
        creator: 'id Software',
        tagline: 'Birinci şahıs nişancı türünün atası ve saf adrenalin kaynağı.',
        taglineEn: 'The pioneer of first-person shooters and relentless demon-slaying action.',
        accent: '#dc2626',
        icon: 'fa-skull',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-halo',
        category: 'series',
        collections: [173],
        minVotes: 35,
        name: 'Halo Serisi',
        nameEn: 'Halo Series',
        creator: 'Bungie · 343 Industries',
        tagline: 'Master Chief’in insanlığı korumak için verdiği bilim kurgu FPS destanı.',
        taglineEn: 'Master Chief’s iconic sci-fi saga across the Halo rings.',
        accent: '#14b8a6',
        icon: 'fa-ring',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-zelda',
        category: 'series',
        collections: [106],
        minVotes: 60,
        name: 'The Legend of Zelda Serisi',
        nameEn: 'The Legend of Zelda Series',
        creator: 'Nintendo',
        tagline: 'Hyrule krallığında nesiller boyu süren keşif, zindan ve macera efsanesi.',
        taglineEn: 'Generations of timeless adventure and discovery across Hyrule.',
        accent: '#10b981',
        icon: 'fa-gem',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-spiderman',
        category: 'series',
        collections: [7292],
        minVotes: 15,
        name: "Marvel's Spider-Man Serisi",
        nameEn: "Marvel's Spider-Man Series",
        creator: 'Insomniac Games',
        tagline: 'Peter Parker ve Miles Morales ile New York gökdelenleri arasında ağ atma keyfi.',
        taglineEn: 'Web-swinging through New York with Peter Parker and Miles Morales.',
        accent: '#ef4444',
        icon: 'fa-spider',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },
    {
        id: 'gcol-tomb-raider',
        category: 'series',
        collections: [183],
        minVotes: 40,
        name: 'Tomb Raider Serisi',
        nameEn: 'Tomb Raider Series',
        creator: 'Core Design · Crystal Dynamics',
        tagline: 'Lara Croft’un antik mezarlarda geçen efsanevi arkeoloji ve aksiyon serüvenleri.',
        taglineEn: 'Lara Croft’s iconic tomb-raiding adventures across the globe.',
        accent: '#f59e0b',
        icon: 'fa-mountain',
        badge: 'Efsane Seri',
        badgeEn: 'Iconic Series'
    },

    // --- Master Studios ---
    {
        id: 'gcol-studio-fromsoft',
        category: 'studio',
        companies: [1012],
        minVotes: 40,
        name: 'FromSoftware',
        nameEn: 'FromSoftware',
        creator: 'Hidetaka Miyazaki · Tokyo',
        tagline: 'Demon’s Souls, Dark Souls, Bloodborne, Sekiro ve Elden Ring’in yaratıcısı.',
        taglineEn: 'Creators of Dark Souls, Bloodborne, Sekiro, and Elden Ring.',
        accent: '#f59e0b',
        icon: 'fa-crown',
        badge: 'Usta Stüdyo',
        badgeEn: 'Master Studio'
    },
    {
        id: 'gcol-studio-rockstar',
        category: 'studio',
        companies: [29, 365],
        minVotes: 50,
        name: 'Rockstar Games',
        nameEn: 'Rockstar Games',
        creator: 'Rockstar Games / North',
        tagline: 'GTA, Red Dead Redemption, Bully ve Max Payne ile açık dünya standardını belirleyen stüdyo.',
        taglineEn: 'The studio behind GTA, Red Dead Redemption, Bully, and Max Payne.',
        accent: '#eab308',
        icon: 'fa-star',
        badge: 'Usta Stüdyo',
        badgeEn: 'Master Studio'
    },
    {
        id: 'gcol-studio-naughtydog',
        category: 'studio',
        companies: [401],
        minVotes: 40,
        name: 'Naughty Dog',
        nameEn: 'Naughty Dog',
        creator: 'Santa Monica · PlayStation Studios',
        tagline: 'Crash Bandicoot’tan Uncharted ve The Last of Us’a hikaye anlatımının ustası.',
        taglineEn: 'Masters of cinematic storytelling from Uncharted to The Last of Us.',
        accent: '#ef4444',
        icon: 'fa-paw',
        badge: 'Usta Stüdyo',
        badgeEn: 'Master Studio'
    },
    {
        id: 'gcol-studio-cdpr',
        category: 'studio',
        companies: [908],
        minVotes: 25,
        name: 'CD Projekt RED',
        nameEn: 'CD Projekt RED',
        creator: 'Varşova · Polonya',
        tagline: 'The Witcher ve Cyberpunk 2077 ile derin anlatımlı devasa RPG dünyaları.',
        taglineEn: 'Deep narrative RPG worlds behind The Witcher and Cyberpunk 2077.',
        accent: '#dc2626',
        icon: 'fa-bolt',
        badge: 'Usta Stüdyo',
        badgeEn: 'Master Studio'
    },
    {
        id: 'gcol-studio-valve',
        category: 'studio',
        companies: [56],
        minVotes: 40,
        name: 'Valve',
        nameEn: 'Valve',
        creator: 'Bellevue · Washington',
        tagline: 'Half-Life, Portal, Counter-Strike, Left 4 Dead ve Dota 2’nin efsanevi stüdyosu.',
        taglineEn: 'Legends behind Half-Life, Portal, Left 4 Dead, and Counter-Strike.',
        accent: '#f97316',
        icon: 'fa-gears',
        badge: 'Usta Stüdyo',
        badgeEn: 'Master Studio'
    },
    {
        id: 'gcol-studio-kojima',
        category: 'studio',
        companies: [170, 312],
        minVotes: 20,
        name: 'Kojima Productions',
        nameEn: 'Kojima Productions',
        creator: 'Hideo Kojima',
        tagline: 'Metal Gear Solid’den Death Stranding’e sınırları zorlayan auteur oyun tasarımı.',
        taglineEn: 'Boundary-pushing auteur game design from Metal Gear Solid to Death Stranding.',
        accent: '#06b6d4',
        icon: 'fa-eye',
        badge: 'Usta Stüdyo',
        badgeEn: 'Master Studio'
    },
    {
        id: 'gcol-studio-bethesda',
        category: 'studio',
        companies: [126],
        minVotes: 40,
        name: 'Bethesda Game Studios',
        nameEn: 'Bethesda Game Studios',
        creator: 'Todd Howard · Maryland',
        tagline: 'Morrowind, Oblivion, Skyrim, Fallout ve Starfield’ın devasa sandbox RPG’leri.',
        taglineEn: 'Massive open-world RPGs including Skyrim, Fallout, and Starfield.',
        accent: '#8b5cf6',
        icon: 'fa-globe',
        badge: 'Usta Stüdyo',
        badgeEn: 'Master Studio'
    },
    {
        id: 'gcol-studio-bioware',
        category: 'studio',
        companies: [2, 222],
        minVotes: 40,
        name: 'BioWare',
        nameEn: 'BioWare',
        creator: 'Edmonton · Kanada',
        tagline: 'Mass Effect, Dragon Age, KOTOR ve Baldur’s Gate ile rol yapma tarihine damga vurdu.',
        taglineEn: 'RPG pioneers behind Mass Effect, Dragon Age, KOTOR, and Baldur’s Gate.',
        accent: '#3b82f6',
        icon: 'fa-book-open',
        badge: 'Usta Stüdyo',
        badgeEn: 'Master Studio'
    }
];

const GAME_COLS_CACHE_KEY = 'ct_game_curated_cols_v1';
const GAME_COLS_CACHE_TTL = 24 * 60 * 60 * 1000;

class GamesHubMethods {
    // =========================================================================
    // 1. GAMES STATS VIEW (RELEASE-YEAR CHART + GENRES + PLATFORMS + TOP RATED)
    // =========================================================================

    setGameStatsChartMode(mode) {
        this.state.gameStatsMode = mode === 'decade' ? 'decade' : 'year';
        this.state.gameStatsSelectedBucket = null;
        this.renderGamesStats();
    }

    selectGameStatsBucket(key) {
        const next = String(key);
        this.state.gameStatsSelectedBucket = this.state.gameStatsSelectedBucket === next ? null : next;
        this.renderGamesStats();
        if (this.state.gameStatsSelectedBucket) {
            const panel = document.getElementById('gameStatsYearDetail');
            if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    renderGamesStats() {
        const summaryEl = document.getElementById('gamesStatsSummary');
        const insightsEl = document.getElementById('gamesStatsInsights');
        if (!summaryEl || !insightsEl) return;

        const tr = this.state.settings.language === 'tr';
        const played = this.state.playedGames || [];
        const backlog = this.state.backlogGames || [];
        const totalTracked = played.length + backlog.length;
        const completionPct = totalTracked > 0 ? Math.round((played.length / totalTracked) * 100) : 0;

        // Ratings averages
        const personalScores = played.map(g => this.getGameUserRating(g.id)).filter(n => n > 0);
        const avgPersonal = personalScores.length
            ? (personalScores.reduce((a, b) => a + b, 0) / personalScores.length).toFixed(1)
            : null;
        const igdbScores = played.map(g => Number(g.total_rating || 0)).filter(n => n > 0);
        const avgIgdb = igdbScores.length
            ? (igdbScores.reduce((a, b) => a + b, 0) / igdbScores.length / 10).toFixed(1)
            : '—';

        // Group played games by release year
        const byYear = new Map();
        let undatedCount = 0;
        played.forEach(g => {
            const y = g.first_release_date ? new Date(g.first_release_date * 1000).getFullYear() : null;
            if (!y || Number.isNaN(y) || y < 1970 || y > 2035) {
                undatedCount++;
                return;
            }
            if (!byYear.has(y)) byYear.set(y, []);
            byYear.get(y).push(g);
        });

        const sortedYears = [...byYear.keys()].sort((a, b) => a - b);
        let peakYear = null;
        let peakYearCount = 0;
        sortedYears.forEach(y => {
            const c = byYear.get(y).length;
            if (c > peakYearCount || (c === peakYearCount && y > (peakYear || 0))) {
                peakYearCount = c;
                peakYear = y;
            }
        });

        const oldestYear = sortedYears.length ? sortedYears[0] : null;
        const newestYear = sortedYears.length ? sortedYears[sortedYears.length - 1] : null;

        // Summary KPI Cards
        summaryEl.innerHTML = `
            <div class="stat-card">
                <span class="stat-value">${played.length}</span>
                <span class="stat-label">${tr ? 'Oynanan Oyun' : 'Games Played'}</span>
                ${totalTracked > 0 ? `<div class="stat-sub">%${completionPct} ${tr ? 'tamamlandı' : 'completed'}</div>` : ''}
            </div>
            <div class="stat-card">
                <span class="stat-value">${backlog.length}</span>
                <span class="stat-label">${tr ? 'Oynanacak' : 'In Backlog'}</span>
                ${totalTracked > 0 ? `<div class="stat-sub">${tr ? `Toplam ${totalTracked} oyun` : `${totalTracked} tracked`}</div>` : ''}
            </div>
            <div class="stat-card">
                <span class="stat-value"><i class="fas fa-star" style="color:#fbbf24;font-size:1.15rem;margin-right:4px;"></i>${avgPersonal || avgIgdb}</span>
                <span class="stat-label">${avgPersonal ? (tr ? 'Senin Ortalaman' : 'Your Average') : (tr ? 'Ort. IGDB Puanı' : 'Avg IGDB Score')}</span>
                <div class="stat-sub">${avgPersonal ? `IGDB: ${avgIgdb} · ${personalScores.length} ${tr ? 'puan' : 'rated'}` : (tr ? 'Oynadığın oyunlar' : 'Across played games')}</div>
            </div>
            <div class="stat-card">
                <span class="stat-value">${peakYear || '—'}</span>
                <span class="stat-label">${tr ? 'En Çok Oynanan Yıl' : 'Top Release Year'}</span>
                <div class="stat-sub">${peakYear ? (tr ? `${peakYearCount} oyun çıktı` : `${peakYearCount} games released`) : (tr ? 'Henüz veri yok' : 'No data yet')}</div>
            </div>`;

        if (!played.length) {
            insightsEl.innerHTML = `
                <div class="ins-card" style="grid-column: 1 / -1; text-align:center; padding: 3rem 1.5rem;">
                    <i class="fas fa-gamepad" style="font-size:2.5rem; color:#34d399; opacity:0.65; margin-bottom:0.9rem;"></i>
                    <h3 style="margin-bottom:0.4rem;">${tr ? 'Henüz oyun istatistiğin oluşmadı' : 'No game stats yet'}</h3>
                    <p class="ins-sub">${tr ? 'Oynadığın oyunları ekledikçe çıkış yılına göre dağılımın, favori türlerin ve platform istatistiklerin burada görünecek.' : 'Add games to your Played list to see your release-year chart, top genres, and platform stats.'}</p>
                </div>`;
            return;
        }

        // Release-Year OR Decade buckets
        const mode = this.state.gameStatsMode || 'year';
        const buckets = [];
        if (mode === 'decade') {
            const byDecade = new Map();
            sortedYears.forEach(y => {
                const dec = Math.floor(y / 10) * 10;
                if (!byDecade.has(dec)) byDecade.set(dec, []);
                byDecade.get(dec).push(...byYear.get(y));
            });
            [...byDecade.keys()].sort((a, b) => a - b).forEach(dec => {
                buckets.push({
                    key: String(dec),
                    label: `${dec}s`,
                    title: tr ? `${dec}'ler (${dec}–${dec + 9})` : `${dec}s (${dec}–${dec + 9})`,
                    games: byDecade.get(dec)
                });
            });
        } else {
            sortedYears.forEach(y => {
                buckets.push({
                    key: String(y),
                    label: String(y),
                    title: tr ? `${y} Yılında Çıkan Oyunlar` : `Games Released in ${y}`,
                    games: byYear.get(y)
                });
            });
        }

        const maxBucket = Math.max(1, ...buckets.map(b => b.games.length));
        // Auto-select peak bucket if user hasn't picked one yet so they immediately see the rich card!
        let selectedKey = this.state.gameStatsSelectedBucket;
        if (selectedKey && !buckets.some(b => b.key === selectedKey)) {
            selectedKey = null;
        }
        const selectedBucket = selectedKey ? buckets.find(b => b.key === selectedKey) : null;

        const barsHtml = buckets.map(b => {
            const count = b.games.length;
            const pct = Math.max(10, Math.round((count / maxBucket) * 100));
            const isSel = selectedBucket && selectedBucket.key === b.key;
            return `
                <button type="button" class="game-yr-col ${isSel ? 'is-selected' : ''}"
                    onclick="app.selectGameStatsBucket('${b.key}')"
                    title="${this.escapeHtml(b.title)}: ${count} ${tr ? 'oyun' : 'games'}">
                    <span class="game-yr-count">${count}</span>
                    <div class="game-yr-track">
                        <div class="game-yr-fill" style="height:${pct}%"></div>
                    </div>
                    <span class="game-yr-lbl">${b.label}</span>
                </button>`;
        }).join('');

        let detailPanelHtml = '';
        if (selectedBucket) {
            const sortedGames = [...selectedBucket.games].sort((a, b) =>
                (this.getGameUserRating(b.id) - this.getGameUserRating(a.id)) ||
                (Number(b.total_rating || 0) - Number(a.total_rating || 0))
            );
            detailPanelHtml = `
                <div id="gameStatsYearDetail" class="game-yr-detail-panel">
                    <div class="game-yr-detail-head">
                        <div>
                            <h4><i class="fas fa-calendar-star"></i> ${this.escapeHtml(selectedBucket.title)}</h4>
                            <span class="ins-sub">${sortedGames.length} ${tr ? 'oyun oynandı' : 'games played'}</span>
                        </div>
                        <button type="button" class="ins-crumb" onclick="app.selectGameStatsBucket('${selectedBucket.key}')">
                            <i class="fas fa-times"></i> ${tr ? 'Kapat' : 'Close'}
                        </button>
                    </div>
                    <div class="game-yr-games-grid">
                        ${sortedGames.map(g => {
                            const myScore = this.getGameUserRating(g.id);
                            const igdb = this.igdbScore10(g);
                            const yr = this.igdbYear(g);
                            return `
                                <div class="game-yr-item" onclick="app.openGameDetail(${g.id})">
                                    <img src="${this.igdbCoverUrl(g.cover_id)}" alt="${this.escapeHtml(g.name)}" loading="lazy">
                                    <div class="game-yr-item-info">
                                        <div class="game-yr-item-title">${this.escapeHtml(g.name)}</div>
                                        <div class="game-yr-item-meta">
                                            ${yr ? `<span>${yr}</span>` : ''}
                                            <span><i class="fas fa-star" style="color:#fbbf24;"></i> ${igdb}</span>
                                            ${myScore > 0 ? `<span class="game-yr-my-pill"><i class="fas fa-award"></i> ${myScore}/10</span>` : ''}
                                        </div>
                                    </div>
                                </div>`;
                        }).join('')}
                    </div>
                </div>`;
        }

        // Top Genres
        const genreMap = {};
        played.forEach(g => {
            (g.genres || []).forEach(gn => {
                if (!gn?.name) return;
                genreMap[gn.name] = (genreMap[gn.name] || 0) + 1;
            });
        });
        const topGenres = Object.entries(genreMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
        const maxGenre = topGenres.length ? topGenres[0][1] : 1;
        const genresHtml = topGenres.length
            ? topGenres.map(([name, cnt]) => `
                <div class="ins-genre-row">
                    <span class="ins-genre-name">${this.escapeHtml(name)}</span>
                    <div class="ins-genre-track"><div class="ins-genre-bar game-bar-emerald" style="width:${Math.round((cnt / maxGenre) * 100)}%"></div></div>
                    <span class="ins-genre-count">${cnt}</span>
                </div>`).join('')
            : `<p class="ins-note">${tr ? 'Tür bilgisi yok.' : 'No genre data.'}</p>`;

        // Top Platforms
        const platMap = {};
        played.forEach(g => {
            (g.platforms || []).forEach(p => {
                if (!p) return;
                platMap[p] = (platMap[p] || 0) + 1;
            });
        });
        const topPlats = Object.entries(platMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
        const maxPlat = topPlats.length ? topPlats[0][1] : 1;
        const platsHtml = topPlats.length
            ? topPlats.map(([name, cnt]) => `
                <div class="ins-genre-row">
                    <span class="ins-genre-name">${this.escapeHtml(name)}</span>
                    <div class="ins-genre-track"><div class="ins-genre-bar game-bar-cyan" style="width:${Math.round((cnt / maxPlat) * 100)}%"></div></div>
                    <span class="ins-genre-count">${cnt}</span>
                </div>`).join('')
            : `<p class="ins-note">${tr ? 'Platform bilgisi yok.' : 'No platform data.'}</p>`;

        // Top Rated Played Games
        const topRated = [...played]
            .sort((a, b) =>
                (this.getGameUserRating(b.id) - this.getGameUserRating(a.id)) ||
                (Number(b.total_rating || 0) - Number(a.total_rating || 0))
            )
            .slice(0, 8);

        const topRatedHtml = topRated.map((g, i) => {
            const myScore = this.getGameUserRating(g.id);
            const igdb = this.igdbScore10(g);
            return `
                <div class="game-top-card" onclick="app.openGameDetail(${g.id})">
                    <span class="game-top-rank">#${i + 1}</span>
                    <img src="${this.igdbCoverUrl(g.cover_id)}" alt="${this.escapeHtml(g.name)}" loading="lazy">
                    <div class="game-top-name">${this.escapeHtml(g.name)}</div>
                    <div class="game-top-score">
                        ${myScore > 0
                            ? `<span class="game-yr-my-pill"><i class="fas fa-award"></i> ${myScore}/10</span>`
                            : `<span><i class="fas fa-star" style="color:#fbbf24;"></i> ${igdb}</span>`}
                        <span>${this.igdbYear(g)}</span>
                    </div>
                </div>`;
        }).join('');

        insightsEl.innerHTML = `
            <div class="ins-card ins-chart-card" style="grid-column: 1 / -1;">
                <div class="ins-card-head">
                    <div>
                        <h3><i class="fas fa-chart-column" style="color:#34d399;margin-right:6px;"></i>${tr ? 'Çıkış Yılına Göre Oynanan Oyunlar' : 'Played Games by Release Year'}</h3>
                        <span class="ins-sub">${tr
                            ? 'Hangi yılda çıkan kaç oyunu oynadığını gör — oyunları listelemek için herhangi bir yıla tıkla'
                            : 'See how many games you played from each release year — click any bar to inspect'}</span>
                    </div>
                    <div class="ins-mode-switch">
                        <button type="button" class="ins-crumb ${mode === 'year' ? 'current' : ''}" onclick="app.setGameStatsChartMode('year')">
                            ${tr ? 'Yıllık' : 'By Year'}
                        </button>
                        <button type="button" class="ins-crumb ${mode === 'decade' ? 'current' : ''}" onclick="app.setGameStatsChartMode('decade')">
                            ${tr ? 'Dönem (10 Yıl)' : 'By Decade'}
                        </button>
                    </div>
                </div>

                <div class="ins-kpi-strip">
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon emerald"><i class="fas fa-trophy"></i></span>
                        <div>
                            <span class="ins-kpi-val">${played.length - undatedCount} ${tr ? 'oyun' : 'games'}</span>
                            <span class="ins-kpi-lbl">${tr ? 'Yılı Bilinen' : 'With Release Year'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon pink"><i class="fas fa-fire"></i></span>
                        <div>
                            <span class="ins-kpi-val">${peakYear ? `${peakYear} (${peakYearCount})` : '—'}</span>
                            <span class="ins-kpi-lbl">${tr ? 'Zirve Çıkış Yılı' : 'Peak Release Year'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon cyan"><i class="fas fa-clock-rotate-left"></i></span>
                        <div>
                            <span class="ins-kpi-val">${oldestYear && newestYear ? `${oldestYear} – ${newestYear}` : '—'}</span>
                            <span class="ins-kpi-lbl">${tr ? 'Oyun Dönemi Aralığı' : 'Release Era Span'}</span>
                        </div>
                    </div>
                </div>

                <div class="game-yr-bars-wrap">
                    <div class="game-yr-bars">${barsHtml}</div>
                </div>
                <div class="ins-drill-hint"><i class="fas fa-hand-pointer"></i> ${tr ? 'O yıl çıkan oynadığın oyunları görmek için herhangi bir çubuğa tıkla' : 'Click any bar to see the played games released that year'}</div>

                ${detailPanelHtml}
            </div>

            <div class="ins-card">
                <div class="ins-card-head">
                    <div>
                        <h3><i class="fas fa-tags" style="color:#34d399;margin-right:6px;"></i>${tr ? 'Favori Oyun Türleri' : 'Top Game Genres'}</h3>
                        <span class="ins-sub">${tr ? 'Oynadığın oyunlara göre' : 'Across your played games'}</span>
                    </div>
                </div>
                ${genresHtml}
            </div>

            <div class="ins-card">
                <div class="ins-card-head">
                    <div>
                        <h3><i class="fas fa-gamepad" style="color:#38bdf8;margin-right:6px;"></i>${tr ? 'Platform Dağılımı' : 'Top Platforms'}</h3>
                        <span class="ins-sub">${tr ? 'Oynadığın oyunların çıkış platformları' : 'Platforms of your played games'}</span>
                    </div>
                </div>
                ${platsHtml}
            </div>

            <div class="ins-card" style="grid-column: 1 / -1;">
                <div class="ins-card-head">
                    <div>
                        <h3><i class="fas fa-award" style="color:#fbbf24;margin-right:6px;"></i>${tr ? 'En Yüksek Puanlı Oyunların' : 'Your Highest Rated Games'}</h3>
                        <span class="ins-sub">${tr ? 'Önce senin puanın, sonra IGDB puanına göre' : 'Ranked by your rating first, then IGDB score'}</span>
                    </div>
                </div>
                <div class="game-top-strip">${topRatedHtml}</div>
            </div>`;
    }

    // =========================================================================
    // 2. GAMES COLLECTIONS & FRANCHISES (METAL GEAR, WITCHER, STUDIOS, USER SERIES)
    // =========================================================================

    setGameCollectionFilter(filter, btn) {
        this.state.gameColFilter = filter || 'all';
        document.querySelectorAll('#gameColPillsNav .u-pill').forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');
        this.renderGamesCollections(false);
    }

    handleGameCollectionSearch(query) {
        this.state.gameColSearchQuery = (query || '').trim().toLowerCase();
        this.renderGamesCollections(false);
    }

    _readGameColsCache() {
        try {
            const raw = localStorage.getItem(GAME_COLS_CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.ts || Date.now() - parsed.ts > GAME_COLS_CACHE_TTL) return null;
            return parsed.byId || null;
        } catch (_) {
            return null;
        }
    }

    _writeGameColsCache(byId) {
        try {
            localStorage.setItem(GAME_COLS_CACHE_KEY, JSON.stringify({ ts: Date.now(), byId }));
        } catch (_) {}
    }

    async syncCuratedGameCollections() {
        if (this._curatedGameColsData) return this._curatedGameColsData;
        const cached = this._readGameColsCache();
        if (cached && Object.keys(cached).length >= 15) {
            this._curatedGameColsData = cached;
            return cached;
        }
        if (this._syncingGameColsPromise) return this._syncingGameColsPromise;

        this._syncingGameColsPromise = (async () => {
            const fields = 'id,name,total_rating,total_rating_count,first_release_date,game_type,version_parent,cover.image_id,artworks.image_id,screenshots.image_id,collections.id,collections.name,involved_companies.company.id,involved_companies.developer';
            const seriesDefs = GAME_CURATED_COLLECTIONS.filter(c => c.category === 'series');
            const studioDefs = GAME_CURATED_COLLECTIONS.filter(c => c.category === 'studio');

            const half = Math.ceil(seriesDefs.length / 2);
            const colIdsA = [...new Set(seriesDefs.slice(0, half).flatMap(c => c.collections))];
            const colIdsB = [...new Set(seriesDefs.slice(half).flatMap(c => c.collections))];
            const studioIds = [...new Set(studioDefs.flatMap(c => c.companies))];

            const [rawA, rawB, rawStudios] = await Promise.all([
                this.igdbQuery('games', `fields ${fields}; where cover != null & ${GAME_CLEAN_WHERE} & collections = (${colIdsA.join(',')}) & total_rating_count >= 15; sort first_release_date asc; limit 500;`).catch(() => []),
                this.igdbQuery('games', `fields ${fields}; where cover != null & ${GAME_CLEAN_WHERE} & collections = (${colIdsB.join(',')}) & total_rating_count >= 15; sort first_release_date asc; limit 500;`).catch(() => []),
                this.igdbQuery('games', `fields ${fields}; where cover != null & ${GAME_CLEAN_WHERE} & involved_companies.company = (${studioIds.join(',')}) & involved_companies.developer = true & total_rating_count >= 25; sort first_release_date asc; limit 500;`).catch(() => [])
            ]);

            const seriesPool = [...rawA, ...rawB].filter(g => this.isCleanGameEntry(g) && g.cover?.image_id);
            const studioPool = rawStudios.filter(g => this.isCleanGameEntry(g) && g.cover?.image_id);

            const toCompact = (g) => ({
                id: Number(g.id),
                name: g.name || '',
                year: g.first_release_date ? String(new Date(g.first_release_date * 1000).getFullYear()) : '',
                first_release_date: g.first_release_date || 0,
                score: g.total_rating ? Number((g.total_rating / 10).toFixed(1)) : 0,
                total_rating: Number(g.total_rating || 0),
                total_rating_count: Number(g.total_rating_count || 0),
                cover_id: g.cover?.image_id || '',
                backdrop_id: g.artworks?.[0]?.image_id || g.screenshots?.[0]?.image_id || '',
                game_type: g.game_type ?? 0
            });

            const byId = {};
            seriesDefs.forEach(def => {
                const targetSet = new Set(def.collections);
                const seen = new Set();
                const items = [];
                seriesPool.forEach(g => {
                    if (seen.has(g.id)) return;
                    if ((g.total_rating_count || 0) < (def.minVotes || 15)) return;
                    const gCols = (g.collections || []).map(c => (typeof c === 'object' ? c.id : c));
                    if (gCols.some(id => targetSet.has(id))) {
                        seen.add(g.id);
                        items.push(toCompact(g));
                    }
                });
                items.sort((a, b) => (a.first_release_date || 9e12) - (b.first_release_date || 9e12));
                if (items.length > 0) byId[def.id] = items;
            });

            studioDefs.forEach(def => {
                const targetSet = new Set(def.companies);
                const seen = new Set();
                const items = [];
                studioPool.forEach(g => {
                    if (seen.has(g.id)) return;
                    if ((g.total_rating_count || 0) < (def.minVotes || 25)) return;
                    const isDevMatch = (g.involved_companies || []).some(ic =>
                        ic.developer && ic.company && targetSet.has(ic.company.id)
                    );
                    if (isDevMatch) {
                        seen.add(g.id);
                        items.push(toCompact(g));
                    }
                });
                items.sort((a, b) => (a.first_release_date || 9e12) - (b.first_release_date || 9e12));
                if (items.length > 0) byId[def.id] = items;
            });

            this._curatedGameColsData = byId;
            if (Object.keys(byId).length > 0) this._writeGameColsCache(byId);
            return byId;
        })().finally(() => {
            this._syncingGameColsPromise = null;
        });

        return this._syncingGameColsPromise;
    }

    async discoverUserGameSeries() {
        const played = this.state.playedGames || [];
        if (!played.length) return [];

        // 1. Scan played games missing `collections` metadata in one single IGDB query
        const missingMeta = played.filter(g => g.collections === undefined && !g._colScanned);
        if (missingMeta.length > 0 && !this._gameColScanRunning) {
            this._gameColScanRunning = true;
            try {
                const batchIds = missingMeta.slice(0, 60).map(g => Number(g.id)).filter(Boolean);
                const res = await this.igdbQuery('games', `fields id,collections.id,collections.name; where id = (${batchIds.join(',')}); limit 60;`);
                const map = new Map(res.map(r => [Number(r.id), r.collections || []]));
                missingMeta.slice(0, 60).forEach(g => {
                    g.collections = (map.get(Number(g.id)) || []).map(c => ({ id: c.id, name: c.name }));
                    g._colScanned = true;
                });
                this.saveGameData();
            } catch (_) {
                missingMeta.slice(0, 60).forEach(g => { g._colScanned = true; });
            } finally {
                this._gameColScanRunning = false;
            }
        }

        // 2. Collect unique IGDB collection IDs not already in curated series
        const curatedColIds = new Set(
            GAME_CURATED_COLLECTIONS.filter(c => c.category === 'series').flatMap(c => c.collections || [])
        );
        const userColMap = new Map();
        played.forEach(g => {
            (g.collections || []).forEach(c => {
                if (!c || !c.id || !c.name) return;
                if (curatedColIds.has(Number(c.id))) return;
                if (!userColMap.has(Number(c.id))) {
                    userColMap.set(Number(c.id), c.name);
                }
            });
        });

        const colIds = [...userColMap.keys()].slice(0, 20);
        if (!colIds.length) return [];

        if (!this._userGameColsCache) this._userGameColsCache = {};
        const toFetch = colIds.filter(id => !this._userGameColsCache[id]);
        if (toFetch.length > 0) {
            try {
                const fields = 'id,name,total_rating,total_rating_count,first_release_date,game_type,version_parent,cover.image_id,artworks.image_id,screenshots.image_id,collections.id';
                const raw = await this.igdbQuery('games', `fields ${fields}; where cover != null & ${GAME_CLEAN_WHERE} & collections = (${toFetch.join(',')}); sort first_release_date asc; limit 300;`);
                const clean = raw.filter(g => this.isCleanGameEntry(g) && g.cover?.image_id);
                toFetch.forEach(cid => {
                    const items = clean
                        .filter(g => (g.collections || []).some(c => Number(c.id || c) === cid))
                        .map(g => ({
                            id: Number(g.id),
                            name: g.name || '',
                            year: g.first_release_date ? String(new Date(g.first_release_date * 1000).getFullYear()) : '',
                            first_release_date: g.first_release_date || 0,
                            score: g.total_rating ? Number((g.total_rating / 10).toFixed(1)) : 0,
                            total_rating: Number(g.total_rating || 0),
                            total_rating_count: Number(g.total_rating_count || 0),
                            cover_id: g.cover?.image_id || '',
                            backdrop_id: g.artworks?.[0]?.image_id || g.screenshots?.[0]?.image_id || '',
                            game_type: g.game_type ?? 0
                        }))
                        .sort((a, b) => (a.first_release_date || 9e12) - (b.first_release_date || 9e12));
                    this._userGameColsCache[cid] = items;
                });
            } catch (_) {}
        }

        const tr = this.state.settings.language === 'tr';
        const results = [];
        colIds.forEach(cid => {
            const items = this._userGameColsCache[cid] || [];
            if (items.length < 2) return; // Only show real multi-game series
            const name = userColMap.get(cid);
            results.push({
                id: `gcol-user-${cid}`,
                category: 'played_series',
                name,
                nameEn: name,
                creator: tr ? 'Oynadığın Oyun Serisi' : 'Your Played Series',
                tagline: tr ? `${name} serisinin tüm ana oyunları.` : `All main games in the ${name} series.`,
                taglineEn: `All main games in the ${name} series.`,
                accent: '#06b6d4',
                icon: 'fa-trophy',
                badge: tr ? 'Oynadığım Seri' : 'Played Series',
                badgeEn: 'Played Series',
                items
            });
        });
        return results;
    }

    async _getAllGameCollections() {
        const curatedMap = await this.syncCuratedGameCollections();
        const curated = GAME_CURATED_COLLECTIONS
            .map(def => ({ ...def, items: curatedMap[def.id] || [] }))
            .filter(c => c.items.length > 0);
        const userSeries = await this.discoverUserGameSeries();
        return [...curated, ...userSeries];
    }

    _isGamePlayedMatch(item, playedIds, playedNames) {
        if (!item) return false;
        if (playedIds.has(Number(item.id))) return true;
        const n = (item.name || '').trim().toLowerCase();
        return !!(n && playedNames.has(n));
    }

    async renderGamesCollections(showLoader = true) {
        const grid = document.getElementById('gameCollectionsGrid');
        const statsStrip = document.getElementById('gameColStatsStrip');
        if (!grid) return;

        const tr = this.state.settings.language === 'tr';
        if (showLoader && !grid.children.length) {
            grid.innerHTML = `<div class="loader-spinner center"></div>`;
        }

        const allCols = await this._getAllGameCollections();
        this._lastGameCollections = allCols;

        const playedIds = new Set((this.state.playedGames || []).map(g => Number(g.id)));
        const playedNames = new Set((this.state.playedGames || []).map(g => (g.name || '').trim().toLowerCase()).filter(Boolean));

        let totalPlayedAcross = 0;
        let completedColsCount = 0;
        allCols.forEach(c => {
            const cnt = c.items.filter(it => this._isGamePlayedMatch(it, playedIds, playedNames)).length;
            totalPlayedAcross += cnt;
            if (c.items.length > 0 && cnt === c.items.length) completedColsCount++;
        });

        if (statsStrip) {
            statsStrip.innerHTML = `
                <div class="u-stat-card">
                    <div class="u-stat-icon" style="background: rgba(16, 185, 129, 0.2); color: #34d399;">
                        <i class="fas fa-layer-group"></i>
                    </div>
                    <div class="u-stat-info">
                        <span class="u-stat-num">${allCols.length}</span>
                        <span class="u-stat-lbl">${tr ? 'Koleksiyon' : 'Collections'}</span>
                    </div>
                </div>
                <div class="u-stat-card">
                    <div class="u-stat-icon" style="background: rgba(6, 182, 212, 0.2); color: #38bdf8;">
                        <i class="fas fa-gamepad"></i>
                    </div>
                    <div class="u-stat-info">
                        <span class="u-stat-num">${totalPlayedAcross}</span>
                        <span class="u-stat-lbl">${tr ? 'Oynanan' : 'Played'}</span>
                    </div>
                </div>
                <div class="u-stat-card">
                    <div class="u-stat-icon" style="background: rgba(245, 158, 11, 0.2); color: #fbbf24;">
                        <i class="fas fa-trophy"></i>
                    </div>
                    <div class="u-stat-info">
                        <span class="u-stat-num">${completedColsCount}</span>
                        <span class="u-stat-lbl">${tr ? 'Tamamlanan' : 'Completed'}</span>
                    </div>
                </div>`;
        }

        const filter = this.state.gameColFilter || 'all';
        let filtered = allCols.filter(c => {
            if (filter === 'all') return true;
            if (filter === 'played_series') {
                // Show dynamic user series PLUS any curated series where the user has played at least 1 game!
                const hasPlayed = c.items.some(it => this._isGamePlayedMatch(it, playedIds, playedNames));
                return c.category === 'played_series' || hasPlayed;
            }
            return c.category === filter;
        });

        const q = this.state.gameColSearchQuery || '';
        if (q) {
            filtered = filtered.filter(c => {
                const hay = `${c.name} ${c.nameEn} ${c.creator} ${c.tagline}`.toLowerCase();
                const itemHit = c.items.some(it => (it.name || '').toLowerCase().includes(q));
                return hay.includes(q) || itemHit;
            });
        }

        // Sort so series the user has progress in float nicely toward the top when in played_series
        if (filter === 'played_series') {
            filtered.sort((a, b) => {
                const aCnt = a.items.filter(it => this._isGamePlayedMatch(it, playedIds, playedNames)).length;
                const bCnt = b.items.filter(it => this._isGamePlayedMatch(it, playedIds, playedNames)).length;
                return (bCnt / b.items.length) - (aCnt / a.items.length) || bCnt - aCnt;
            });
        }

        if (!filtered.length) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1; padding: 4rem 1rem;">
                    <i class="fas fa-gamepad" style="font-size: 2.5rem; opacity: 0.5; margin-bottom: 1rem;"></i>
                    <p style="font-size: 1.05rem; color: var(--text-muted);">
                        ${filter === 'played_series'
                            ? (tr ? 'Henüz bir seriden oynadığın oyun bulunamadı. Oynadıklarım listene oyun ekledikçe serilerin burada otomatik görünür.' : 'No played series yet. Add games to your Played list to track series progress here.')
                            : (tr ? 'Aradığınız kriterlere uygun oyun koleksiyonu bulunamadı.' : 'No game collections found matching your search.')}
                    </p>
                </div>`;
            return;
        }

        grid.innerHTML = filtered.map(c => {
            const total = c.items.length;
            const playedCnt = c.items.filter(it => this._isGamePlayedMatch(it, playedIds, playedNames)).length;
            const percent = total > 0 ? Math.round((playedCnt / total) * 100) : 0;
            const isCompleted = percent === 100 && total > 0;

            const heroSource = c.items.find(it => it.backdrop_id) || c.items[0];
            const bgImg = heroSource?.backdrop_id
                ? this.igdbBackdropUrl(heroSource.backdrop_id)
                : (heroSource?.cover_id ? this.igdbCoverUrl(heroSource.cover_id) : '');
            const accent = c.accent || '#10b981';
            const displayName = tr ? (c.name || c.nameEn) : (c.nameEn || c.name);
            const displayTagline = tr ? (c.tagline || c.taglineEn) : (c.taglineEn || c.tagline);
            const displayBadge = tr ? (c.badge || 'Seri') : (c.badgeEn || c.badge || 'Series');

            const previewItems = c.items.slice(0, 5);
            const remaining = total - previewItems.length;

            return `
                <div class="universe-card" style="--u-accent: ${accent}; --u-accent-glow: ${accent}44;"
                    onclick="app.openGameCollectionModal('${c.id}')">
                    <div class="u-card-backdrop" style="background-image: url('${bgImg}')"></div>
                    <div class="u-card-overlay"></div>

                    <div class="u-card-content">
                        <div>
                            <div class="u-card-top">
                                <span class="u-badge"><i class="fas ${c.icon || 'fa-gamepad'}"></i> ${this.escapeHtml(displayBadge)}</span>
                                ${isCompleted ? `<span class="u-trophy-badge"><i class="fas fa-trophy"></i> ${tr ? 'Tamamlandı' : 'Completed'}</span>` : ''}
                            </div>

                            <div class="u-card-middle">
                                <h3 class="u-card-title">${this.escapeHtml(displayName)}</h3>
                                <div class="u-card-creator"><i class="fas fa-code" style="font-size:0.75rem;"></i> ${this.escapeHtml(c.creator || '')}</div>
                                <p class="u-card-tagline">${this.escapeHtml(displayTagline || '')}</p>
                            </div>
                        </div>

                        <div>
                            <div class="u-card-progress-box">
                                <div class="u-progress-header">
                                    <span class="u-progress-count">${playedCnt} / ${total} ${tr ? 'Oynandı' : 'Played'}</span>
                                    <span class="u-progress-percent">%${percent}</span>
                                </div>
                                <div class="u-progress-bar-bg">
                                    <div class="u-progress-bar-fill" style="width: ${percent}%;"></div>
                                </div>
                            </div>

                            <div class="u-posters-strip">
                                ${previewItems.map(it => {
                                    const isP = this._isGamePlayedMatch(it, playedIds, playedNames);
                                    return `
                                        <div class="u-mini-poster ${isP ? 'watched' : ''}" title="${this.escapeHtml(it.name)}">
                                            ${it.cover_id ? `<img src="${this.igdbCoverUrl(it.cover_id, 't_cover_small')}" alt="${this.escapeHtml(it.name)}" decoding="async" loading="lazy">` : ''}
                                        </div>`;
                                }).join('')}
                                ${remaining > 0 ? `<div class="u-posters-more">+${remaining}</div>` : ''}
                            </div>

                            <div class="u-card-bottom">
                                <span class="u-explore-btn">${tr ? 'Seriyi İncele' : 'Explore Series'} <i class="fas fa-arrow-right"></i></span>
                                <span class="u-total-count-tag">${total} ${tr ? 'Oyun' : 'Games'}</span>
                            </div>
                        </div>
                    </div>
                </div>`;
        }).join('');
    }

    async openGameCollectionModal(colId) {
        const modal = document.getElementById('gameCollectionModal');
        const content = document.getElementById('gameCollectionModalContent');
        if (!modal || !content) return;

        const cols = this._lastGameCollections || await this._getAllGameCollections();
        const col = cols.find(c => c.id === colId);
        if (!col) return;

        this._currentGameCollection = col;
        this.state.activeGameColModalFilter = 'all';
        this.renderGameCollectionModalContent();
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }

    closeGameCollectionModal() {
        const modal = document.getElementById('gameCollectionModal');
        if (modal) modal.style.display = 'none';
        document.body.style.overflow = '';
    }

    setGameColModalFilter(filter) {
        this.state.activeGameColModalFilter = filter;
        this.renderGameCollectionModalContent();
    }

    renderGameCollectionModalContent() {
        const content = document.getElementById('gameCollectionModalContent');
        const col = this._currentGameCollection;
        if (!content || !col) return;

        const tr = this.state.settings.language === 'tr';
        const playedIds = new Set((this.state.playedGames || []).map(g => Number(g.id)));
        const playedNames = new Set((this.state.playedGames || []).map(g => (g.name || '').trim().toLowerCase()).filter(Boolean));
        const backlogIds = new Set((this.state.backlogGames || []).map(g => Number(g.id)));

        const items = col.items || [];
        const total = items.length;
        const playedCount = items.filter(it => this._isGamePlayedMatch(it, playedIds, playedNames)).length;
        const missingCount = total - playedCount;
        const percent = total > 0 ? Math.round((playedCount / total) * 100) : 0;
        const missingNotBacklog = items.filter(it => !this._isGamePlayedMatch(it, playedIds, playedNames) && !backlogIds.has(Number(it.id))).length;

        const filter = this.state.activeGameColModalFilter || 'all';
        let displayed = items;
        if (filter === 'played') displayed = items.filter(it => this._isGamePlayedMatch(it, playedIds, playedNames));
        else if (filter === 'unplayed') displayed = items.filter(it => !this._isGamePlayedMatch(it, playedIds, playedNames));

        const heroSource = items.find(it => it.backdrop_id) || items[0];
        const bgImg = heroSource?.backdrop_id
            ? this.igdbBackdropUrl(heroSource.backdrop_id)
            : (heroSource?.cover_id ? this.igdbCoverUrl(heroSource.cover_id) : '');
        const accent = col.accent || '#10b981';
        const displayName = tr ? (col.name || col.nameEn) : (col.nameEn || col.name);
        const displayTagline = tr ? (col.tagline || col.taglineEn) : (col.taglineEn || col.tagline);
        const displayBadge = tr ? (col.badge || 'Seri') : (col.badgeEn || col.badge || 'Series');

        content.innerHTML = `
            <button type="button" class="u-modal-close-btn" onclick="app.closeGameCollectionModal()" aria-label="Kapat">
                <i class="fas fa-times"></i>
            </button>
            <div class="u-modal-hero" style="--modal-accent: ${accent}; --modal-accent-glow: ${accent}44;">
                <div class="u-modal-hero-bg" style="background-image: url('${bgImg}')"></div>
                <div class="u-modal-hero-gradient"></div>

                <div class="u-modal-hero-content">
                    <span class="u-badge" style="margin-bottom: 0.8rem;">
                        <i class="fas ${col.icon || 'fa-gamepad'}"></i> ${this.escapeHtml(displayBadge)}
                    </span>
                    <h2 class="u-modal-title">${this.escapeHtml(displayName)}</h2>
                    <div class="u-modal-subtitle">
                        <i class="fas fa-code"></i> ${this.escapeHtml(col.creator || '')}
                    </div>
                    <p class="u-modal-desc">${this.escapeHtml(displayTagline || '')}</p>

                    <div class="u-modal-hero-bar">
                        <div class="u-modal-progress-strip">
                            <div>
                                <div style="font-size: 0.8rem; font-weight: 700; color: #fff; margin-bottom: 3px;">
                                    ${playedCount} / ${total} ${tr ? 'Oynandı' : 'Played'} (%${percent})
                                </div>
                                <div class="u-progress-bar-bg" style="width: 150px; height: 6px;">
                                    <div class="u-progress-bar-fill" style="width: ${percent}%;"></div>
                                </div>
                            </div>
                        </div>

                        <div class="u-modal-actions">
                            ${playedCount === total && total > 0 ? `
                                <div class="u-trophy-badge" style="padding: 0.65rem 1.3rem; font-size: 0.85rem;">
                                    <i class="fas fa-trophy"></i> <span>${tr ? 'Tüm Seri Tamamlandı! 🏆' : 'Entire Series Completed! 🏆'}</span>
                                </div>
                            ` : missingNotBacklog > 0 ? `
                                <button type="button" class="u-action-btn u-action-btn-primary" onclick="app.addMissingGameCollectionToBacklog()">
                                    <i class="fas fa-plus-circle"></i>
                                    <span>${tr ? `Eksikleri Oynanacaklara Ekle (${missingNotBacklog})` : `Add Missing to Backlog (${missingNotBacklog})`}</span>
                                </button>
                            ` : `
                                <div class="u-action-btn is-done">
                                    <i class="fas fa-check-double"></i>
                                    <span>${tr ? 'Tüm Eksikler Oynanacaklarda ✓' : 'All Missing in Backlog ✓'}</span>
                                </div>
                            `}
                        </div>
                    </div>
                </div>
            </div>

            <div class="u-modal-body" style="--modal-accent: ${accent}; --modal-accent-glow: ${accent}44;">
                <div class="u-modal-controls">
                    <div class="u-modal-filter-pills">
                        <button type="button" class="u-m-pill ${filter === 'all' ? 'active' : ''}" onclick="app.setGameColModalFilter('all')">
                            ${tr ? 'Tümü' : 'All'} (${total})
                        </button>
                        <button type="button" class="u-m-pill ${filter === 'unplayed' ? 'active' : ''}" onclick="app.setGameColModalFilter('unplayed')">
                            ${tr ? 'Oynanmayanlar' : 'Unplayed'} (${missingCount})
                        </button>
                        <button type="button" class="u-m-pill ${filter === 'played' ? 'active' : ''}" onclick="app.setGameColModalFilter('played')">
                            ${tr ? 'Oynananlar' : 'Played'} (${playedCount})
                        </button>
                    </div>
                    <div style="font-size: 0.82rem; font-weight: 700; color: var(--text-muted);">
                        ${displayed.length} ${tr ? 'Oyun Gösteriliyor' : 'Games Shown'}
                    </div>
                </div>

                <div class="u-modal-items-grid">
                    ${displayed.map(it => {
                        const isPlayed = this._isGamePlayedMatch(it, playedIds, playedNames);
                        const inBacklog = backlogIds.has(Number(it.id));
                        const typeTag = it.game_type === 8 ? 'Remake' : (it.game_type === 9 ? 'Remaster' : '');
                        return `
                            <div class="u-item-card ${isPlayed ? 'is-watched' : ''}">
                                <div class="u-item-poster-wrap">
                                    ${it.cover_id ? `<img src="${this.igdbCoverUrl(it.cover_id)}" alt="${this.escapeHtml(it.name)}" decoding="async" loading="lazy">` : ''}
                                    ${isPlayed ? `<div class="u-item-watched-badge"><i class="fas fa-trophy"></i> ${tr ? 'Oynandı' : 'Played'}</div>` : ''}
                                    ${typeTag ? `<div class="u-item-tag-badge">${typeTag}</div>` : ''}

                                    <div class="u-item-overlay-actions">
                                        <button type="button" class="u-play-action-btn" onclick="app.openGameFromCollectionModal(${it.id})" title="${tr ? 'Detayları Gör' : 'View Details'}">
                                            <i class="fas fa-circle-info"></i>
                                        </button>
                                        <button type="button" class="u-watchlist-action-btn ${isPlayed ? 'is-active-played' : ''}" onclick="app.toggleGameFromColModal(event, 'playedGames', ${it.id})">
                                            <i class="fas fa-trophy"></i> ${isPlayed ? (tr ? 'Oynandı ✓' : 'Played ✓') : (tr ? 'Oynadım' : 'Played')}
                                        </button>
                                        <button type="button" class="u-watchlist-action-btn" onclick="app.toggleGameFromColModal(event, 'backlogGames', ${it.id})">
                                            <i class="fas ${inBacklog ? 'fa-check' : 'fa-bookmark'}"></i> ${inBacklog ? (tr ? 'Listede' : 'Saved') : (tr ? 'Oynanacak' : 'Backlog')}
                                        </button>
                                    </div>
                                </div>
                                <div class="u-item-details" onclick="app.openGameFromCollectionModal(${it.id})" style="cursor:pointer;">
                                    <div class="u-item-title" title="${this.escapeHtml(it.name)}">${this.escapeHtml(it.name)}</div>
                                    <div class="u-item-meta">
                                        <span>${it.year || ''}</span>
                                        ${it.score ? `<span class="u-item-score"><i class="fas fa-star"></i> ${it.score}</span>` : ''}
                                    </div>
                                </div>
                            </div>`;
                    }).join('')}
                </div>
            </div>`;
    }

    openGameFromCollectionModal(id) {
        this.closeGameCollectionModal();
        this.openGameDetail(id);
    }

    async toggleGameFromColModal(event, listKey, id) {
        if (event) event.stopPropagation();
        await this.toggleGameList(listKey, id);
        this.renderGameCollectionModalContent();
        if (this.state.currentView === 'gamesCollections') {
            this.renderGamesCollections(false);
        }
    }

    async addMissingGameCollectionToBacklog() {
        const col = this._currentGameCollection;
        if (!col || !col.items?.length) return;
        const playedIds = new Set((this.state.playedGames || []).map(g => Number(g.id)));
        const playedNames = new Set((this.state.playedGames || []).map(g => (g.name || '').trim().toLowerCase()).filter(Boolean));
        const backlogIds = new Set((this.state.backlogGames || []).map(g => Number(g.id)));

        const toAdd = col.items.filter(it => !this._isGamePlayedMatch(it, playedIds, playedNames) && !backlogIds.has(Number(it.id)));
        if (!toAdd.length) return;

        if (!Array.isArray(this.state.backlogGames)) this.state.backlogGames = [];
        toAdd.forEach(it => {
            this.state.backlogGames.push(this.compactGameForStorage({
                id: it.id,
                name: it.name,
                total_rating: it.total_rating || (it.score * 10),
                total_rating_count: it.total_rating_count || 0,
                first_release_date: it.first_release_date || null,
                cover_id: it.cover_id,
                backdrop_id: it.backdrop_id,
                genres: [],
                platforms: []
            }));
        });
        this.saveGameData();
        this.renderGameCollectionModalContent();
        if (this.state.currentView === 'gamesCollections') this.renderGamesCollections(false);
        const tr = this.state.settings.language === 'tr';
        this.showToast(
            tr ? `${toAdd.length} oyun Oynanacaklar listesine eklendi` : `Added ${toAdd.length} games to Backlog`,
            'fa-bookmark'
        );
    }
}
