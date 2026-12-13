// Watch statistics: totals on the list pages and the insights panel (chart, top genres)
// These methods are attached to CineTrack in js/app.js.
class StatsMethods {
    renderStats() {
        this.renderDetailedStats('watched', 'watchedStats');
        this.renderDetailedStats('watchlist', 'watchlistStats');
        this.renderDetailedStats('watched', 'statsSummary');
        this.renderInsights();
    }

    isTvItem(item) {
        return item.media_type === 'tv' || (!item.title && !!item.name) || (Array.isArray(item.seasons) || !!item.number_of_seasons);
    }

    // Minutes per episode. TMDB often leaves episode_run_time empty, so fall back
    // to the length of the latest/next episode before using a 45 minute estimate.
    episodeRuntime(item) {
        if (item.episode_runtimes) {
            const known = Object.values(item.episode_runtimes).flat().filter(n => n > 0);
            if (known.length) return Math.round(known.reduce((a, b) => a + b, 0) / known.length);
        }
        const runtimes = (item.episode_run_time || []).filter(n => n > 0);
        if (runtimes.length) return Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length);
        return (item.last_episode_to_air && item.last_episode_to_air.runtime)
            || (item.next_episode_to_air && item.next_episode_to_air.runtime)
            || 45;
    }

    // Length of one episode ('S_E' key): the real runtime when loaded, else the average
    episodeMinutes(item, key) {
        const [s, e] = key.split('_').map(Number);
        const rt = item.episode_runtimes && item.episode_runtimes[s] && item.episode_runtimes[s][e - 1];
        return rt || this.episodeRuntime(item);
    }

    watchedEpisodeMinutes(item) {
        const record = this.state.watchedEpisodes && this.state.watchedEpisodes[item.id];
        if (!record || !Array.isArray(record.episodes)) return 0;
        return record.episodes.reduce((sum, key) => sum + this.episodeMinutes(item, key), 0);
    }

    allEpisodeMinutes(item, fallbackEps) {
        if (item.episode_runtimes) {
            const avg = this.episodeRuntime(item);
            return Object.values(item.episode_runtimes).flat().reduce((sum, rt) => sum + (rt || avg), 0);
        }
        return fallbackEps * this.episodeRuntime(item);
    }

    // Fetches every episode's runtime once per show (all seasons in one TMDB request,
    // 20 seasons per request). Shows still airing are refreshed weekly.
    async loadEpisodeRuntimes() {
        if (this._loadingRuntimes || !this.state.user) return;
        this._loadingRuntimes = true;
        const WEEK = 7 * 86400000;
        const now = Date.now();
        const unique = new Map();
        [...(this.state.watched || []), ...(this.state.watchlist || [])].forEach(i => {
            if (this.isTvItem(i)) unique.set(String(i.id), i);
        });
        const todo = [...unique.values()].filter(i => !i.episode_runtimes
            || (i.status !== 'Ended' && i.status !== 'Canceled' && now - (i._runtimesAt || 0) > WEEK));

        let changed = false;
        try {
            for (let n = 0; n < todo.length; n += 4) {
                await Promise.all(todo.slice(n, n + 4).map(async item => {
                    try {
                        let seasons = (item.seasons || []).map(s => s.season_number).filter(s => s > 0);
                        if (!seasons.length && item.number_of_seasons) {
                            seasons = Array.from({ length: item.number_of_seasons }, (_, k) => k + 1);
                        }
                        if (!seasons.length) return;
                        const map = {};
                        for (let c = 0; c < seasons.length; c += 20) {
                            const append = seasons.slice(c, c + 20).map(s => `season/${s}`).join(',');
                            const res = await fetch(`https://api.themoviedb.org/3/tv/${item.id}?api_key=${CONFIG.TMDB_KEY}&language=en-US&append_to_response=${append}`);
                            if (!res.ok) return;
                            const data = await res.json();
                            seasons.slice(c, c + 20).forEach(s => {
                                const season = data[`season/${s}`];
                                if (season && Array.isArray(season.episodes)) {
                                    const list = [];
                                    season.episodes.forEach(ep => { list[ep.episode_number - 1] = ep.runtime || null; });
                                    map[s] = Array.from(list, v => v ?? null);
                                }
                            });
                        }
                        if (Object.keys(map).length) {
                            item.episode_runtimes = map;
                            item._runtimesAt = now;
                            changed = true;
                        }
                    } catch (e) {
                        console.warn('Episode runtimes failed for', item.id, e);
                    }
                }));
            }
        } finally {
            this._loadingRuntimes = false;
        }
        if (changed) {
            this.saveMovieData();
            this.renderStats();
        }
    }

    renderDetailedStats(listKey, containerId) {
        const list = this.state[listKey];
        const isWatchlist = listKey === 'watchlist';
        const isWatched = listKey === 'watched';

        let stats = { movies: 0, tv: 0, episodes: 0, totalMinutes: 0, missingRuntime: 0 };

        (list || []).forEach(item => {
            const isTv = this.isTvItem(item);
            const isMovie = !isTv;
            if (isMovie) {
                stats.movies++;
                if (item.runtime) stats.totalMinutes += item.runtime;
                else stats.missingRuntime++;
            } else {
                stats.tv++;
                const watchedCount = this.getWatchedEpisodeCount(item.id);
                const fallbackEps = item.number_of_episodes || (item.seasons ? item.seasons.reduce((acc, s) => acc + (s.season_number > 0 ? (s.episode_count || 0) : 0), 0) : 0);
                const runtime = this.episodeRuntime(item);

                if (isWatchlist) {
                    // Deduct marked watched episodes from watchlist total
                    const totalAvailable = fallbackEps > 0 ? fallbackEps : (watchedCount > 0 ? watchedCount : 0);
                    if (totalAvailable === 0) stats.missingRuntime++;
                    const remainingEps = Math.max(0, totalAvailable - watchedCount);
                    stats.episodes += remainingEps;
                    stats.totalMinutes += item.episode_runtimes
                        ? Math.max(0, this.allEpisodeMinutes(item, totalAvailable) - this.watchedEpisodeMinutes(item))
                        : remainingEps * runtime;
                } else if (isWatched) {
                    // For completed watched list: use tracked episodes, otherwise fallbackEps
                    const epsCount = watchedCount > 0 ? watchedCount : (fallbackEps > 0 ? fallbackEps : 0);
                    stats.episodes += epsCount;
                    stats.totalMinutes += watchedCount > 0 ? this.watchedEpisodeMinutes(item) : this.allEpisodeMinutes(item, epsCount);

                    // If watchedCount was 0 (e.g. legacy marked TV show), trigger background batch marking.
                    // The real watch date is unknown, so these episodes stay undated in the chart.
                    if (watchedCount === 0 && !this._legacyMarking?.[item.id]) {
                        if (!this._legacyMarking) this._legacyMarking = {};
                        this._legacyMarking[item.id] = true;
                        this.markAllCurrentEpisodesWatched(item.id, item, { dated: false }).then(() => {
                            this.renderStats();
                        });
                    }
                }
            }
        });

        // If rendering 'watched' stats, ADD watched episodes from series currently in the watchlist
        if (isWatched) {
            (this.state.watchlist || []).forEach(item => {
                if (this.isTvItem(item)) {
                    const watchedCount = this.getWatchedEpisodeCount(item.id);
                    if (watchedCount > 0 && !this.isInList('watched', item.id)) {
                        stats.episodes += watchedCount;
                        stats.totalMinutes += this.watchedEpisodeMinutes(item);
                        stats.tv++;
                    }
                }
            });
        }

        const lang = this.state.settings.language;
        const container = document.getElementById(containerId);
        if (container) {
            const isFilterable = containerId === 'watchedStats' || containerId === 'watchlistStats';
            const activeMedia = isFilterable ? (this.state.listFilters?.[listKey]?.mediaType || 'all') : 'all';
            const tr = lang === 'tr';

            const missingNote = stats.missingRuntime > 0
                ? `<div class="stat-sub">${tr ? `${stats.missingRuntime} yapımın süresi bilinmiyor` : `${stats.missingRuntime} without runtime`}</div>`
                : '';

            const movieClick = isFilterable ? `onclick="app.setListMediaFilter('${listKey}', 'movie')"` : '';
            const tvClick = isFilterable ? `onclick="app.setListMediaFilter('${listKey}', 'tv')"` : '';
            const allClick = isFilterable && activeMedia !== 'all' ? `onclick="app.setListMediaFilter('${listKey}', 'all')"` : '';

            const movieTitle = isFilterable
                ? (activeMedia === 'movie' ? (tr ? 'Tümünü göstermek için tekrar tıkla' : 'Click again to show all') : (tr ? 'Sadece filmleri göster' : 'Show movies only'))
                : '';
            const tvTitle = isFilterable
                ? (activeMedia === 'tv' ? (tr ? 'Tümünü göstermek için tekrar tıkla' : 'Click again to show all') : (tr ? 'Sadece dizileri göster' : 'Show TV shows only'))
                : '';
            const allTitle = isFilterable && activeMedia !== 'all'
                ? (tr ? 'Filtreyi kaldır ve tümünü göster' : 'Clear filter and show all')
                : '';

            const movieFilterTag = isFilterable && activeMedia === 'movie'
                ? `<span class="stat-filter-pill"><i class="fas fa-filter"></i> ${tr ? 'Aktif' : 'Active'}</span>`
                : '';
            const tvFilterTag = isFilterable && activeMedia === 'tv'
                ? `<span class="stat-filter-pill"><i class="fas fa-filter"></i> ${tr ? 'Aktif' : 'Active'}</span>`
                : '';
            const resetSub = isFilterable && activeMedia !== 'all'
                ? `<div class="stat-sub stat-reset-hint"><i class="fas fa-rotate-left"></i> ${tr ? 'Tümünü Göster' : 'Show All'}</div>`
                : missingNote;

            container.innerHTML = `
                <div class="stat-item ${isFilterable ? 'is-clickable' : ''} ${activeMedia === 'movie' ? 'is-filter-active' : ''}" ${movieClick} title="${movieTitle}">
                    ${movieFilterTag}
                    <div class="stat-main">
                        <span class="stat-value">${stats.movies}</span>
                        <span class="stat-label">${tr ? 'Film' : 'Movies'}</span>
                    </div>
                </div>
                <div class="stat-item ${isFilterable ? 'is-clickable' : ''} ${activeMedia === 'tv' ? 'is-filter-active' : ''}" ${tvClick} title="${tvTitle}">
                    ${tvFilterTag}
                    <div class="stat-main">
                        <span class="stat-value">${stats.tv}</span>
                        <span class="stat-label">${tr ? 'Dizi' : 'Shows'}</span>
                    </div>
                    <div class="stat-sub">${stats.episodes} ${tr ? 'Bölüm' : 'Episodes'}</div>
                </div>
                <div class="stat-item primary ${isFilterable && activeMedia !== 'all' ? 'is-clickable' : ''}" ${allClick} title="${allTitle}">
                    <div class="stat-main">
                        <span class="stat-value">${this.formatMinutes(stats.totalMinutes)}</span>
                        <span class="stat-label">${tr ? 'Toplam Süre' : 'Total Time'}</span>
                    </div>
                    ${resetSub}
                </div>
            `;
        }
    }

    formatMinutes(minutes) {
        const tr = this.state.settings.language === 'tr';
        const m = Math.round(minutes || 0);
        if (m < 60) return `${m} ${tr ? 'dk' : 'min'}`;
        const hours = Math.floor(m / 60);
        const rest = m % 60;
        // Beyond 100 hours the minutes are noise
        if (hours >= 100) return `${hours.toLocaleString(tr ? 'tr-TR' : 'en-US')} ${tr ? 'sa' : 'h'}`;
        return rest ? `${hours} ${tr ? 'sa' : 'h'} ${rest} ${tr ? 'dk' : 'min'}` : `${hours} ${tr ? 'sa' : 'h'}`;
    }

    // --- Insights (İstatistikler tab) ---

    // Every watched movie and episode with its watch date, length, and display metadata.
    collectWatchEvents() {
        const events = [];
        let undated = 0;

        (this.state.watched || []).forEach(item => {
            if (this.isTvItem(item)) return;
            if (item.watched_at) {
                events.push({
                    ts: item.watched_at,
                    minutes: item.runtime || 0,
                    type: 'movie',
                    id: item.id,
                    title: item.original_title || item.title || '',
                    poster: item.poster_path || '',
                    rating: typeof item.vote_average === 'number' ? item.vote_average : 0
                });
            } else {
                undated++;
            }
        });

        const allItems = [...(this.state.watched || []), ...(this.state.watchlist || [])];
        Object.entries(this.state.watchedEpisodes || {}).forEach(([showId, record]) => {
            if (!record || !Array.isArray(record.episodes)) return;
            const show = allItems.find(i => String(i.id) === String(showId));
            if (!show) return;
            record.episodes.forEach(ep => {
                const ts = (record.times && record.times[ep]) || record.datedAt || null;
                if (ts) {
                    events.push({
                        ts,
                        minutes: this.episodeMinutes(show, ep),
                        type: 'tv',
                        id: show.id,
                        title: show.original_name || show.name || '',
                        poster: show.poster_path || '',
                        rating: typeof show.vote_average === 'number' ? show.vote_average : 0,
                        episodeKey: ep
                    });
                } else {
                    undated++;
                }
            });
        });

        return { events, undated };
    }

    setInsightsMode(mode) {
        this.state.insightsMode = mode;
        this.state.insightsDrill = null;
        this.renderInsights();
    }

    openInsightsYear(year) {
        this.state.insightsMode = 'year';
        this.state.insightsDrill = { level: 'year', year: Number(year) };
        this.renderInsights();
    }

    openInsightsMonth(year, month) {
        this.state.insightsDrill = {
            level: 'month',
            year: Number(year),
            month: Number(month),
            selectedDay: null
        };
        this.renderInsights();
    }

    selectInsightsDay(day) {
        const drill = this.state.insightsDrill;
        if (!drill || drill.level !== 'month') return;
        const d = Number(day);
        drill.selectedDay = drill.selectedDay === d ? null : d;
        this.renderInsights();
        if (drill.selectedDay) {
            const panel = document.getElementById('insDayPanel');
            if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    stepInsightsPeriod(delta) {
        const drill = this.state.insightsDrill;
        if (!drill) return;
        if (drill.level === 'year') {
            drill.year += delta;
        } else if (drill.level === 'month') {
            const next = new Date(drill.year, drill.month + delta, 1);
            drill.year = next.getFullYear();
            drill.month = next.getMonth();
            drill.selectedDay = null;
        }
        this.renderInsights();
    }

    closeInsightsDrill() {
        this.state.insightsDrill = null;
        this.renderInsights();
    }

    formatEpisodeRange(keys) {
        const parsed = keys
            .map(k => {
                const [s, e] = String(k).split('_').map(Number);
                return { s, e };
            })
            .filter(x => !Number.isNaN(x.s) && !Number.isNaN(x.e))
            .sort((a, b) => a.s - b.s || a.e - b.e);
        if (!parsed.length) return '';
        const pad = n => String(n).padStart(2, '0');
        if (parsed.length === 1) return `S${pad(parsed[0].s)}E${pad(parsed[0].e)}`;
        const first = parsed[0];
        const last = parsed[parsed.length - 1];
        if (first.s === last.s && last.e - first.e + 1 === parsed.length) {
            return `S${pad(first.s)}E${pad(first.e)}–E${pad(last.e)}`;
        }
        return `S${pad(first.s)}E${pad(first.e)} +${parsed.length - 1}`;
    }

    // Group episodes of the same TV show watched on the same day into one clean card
    groupWatchEvents(dayEvents) {
        const map = new Map();
        const sorted = [...dayEvents].sort((a, b) => b.ts - a.ts);
        sorted.forEach(ev => {
            const key = `${ev.type}_${ev.id}`;
            if (!map.has(key)) {
                map.set(key, {
                    id: ev.id,
                    type: ev.type,
                    title: ev.title,
                    poster: ev.poster,
                    rating: ev.rating,
                    minutes: 0,
                    episodes: [],
                    ts: ev.ts
                });
            }
            const entry = map.get(key);
            entry.minutes += ev.minutes || 0;
            if (ev.episodeKey) entry.episodes.push(ev.episodeKey);
            if (ev.ts > entry.ts) entry.ts = ev.ts;
        });
        return [...map.values()];
    }

    countMoviesAndEpisodes(events) {
        let movies = 0;
        let episodes = 0;
        let minutes = 0;
        events.forEach(e => {
            if (e.type === 'tv') episodes++;
            else movies++;
            minutes += e.minutes || 0;
        });
        return { movies, episodes, minutes };
    }

    formatCountSummary(movies, episodes, tr) {
        const parts = [];
        if (movies > 0) parts.push(`${movies} ${tr ? 'Film' : (movies === 1 ? 'Movie' : 'Movies')}`);
        if (episodes > 0) parts.push(`${episodes} ${tr ? 'Bölüm' : (episodes === 1 ? 'Ep' : 'Eps')}`);
        if (!parts.length) return tr ? 'Kayıt yok' : 'No entries';
        return parts.join(' · ');
    }

    renderWatchCardHtml(entry, tr) {
        const posterHtml = entry.poster
            ? `<img src="${CONFIG.BASE_IMG + entry.poster}" alt="${this.escapeHtml(entry.title)}" loading="lazy">`
            : `<div class="ins-card-poster-fallback"><i class="fas ${entry.type === 'tv' ? 'fa-tv' : 'fa-film'}"></i></div>`;
        const typeBadge = entry.type === 'tv'
            ? `<span class="ins-type-badge tv"><i class="fas fa-tv"></i> ${this.formatEpisodeRange(entry.episodes)}${entry.episodes.length > 1 ? ` (${entry.episodes.length} ${tr ? 'bölüm' : 'eps'})` : ''}</span>`
            : `<span class="ins-type-badge movie"><i class="fas fa-film"></i> ${tr ? 'Film' : 'Movie'}</span>`;
        const ratingHtml = entry.rating > 0
            ? `<span class="ins-watch-rating"><i class="fas fa-star"></i> ${entry.rating.toFixed(1)}</span>`
            : '';
        const durHtml = entry.minutes > 0
            ? `<span class="ins-watch-dur"><i class="fas fa-clock"></i> ${this.formatMinutes(entry.minutes)}</span>`
            : '';

        const userRating = this.getUserRating ? this.getUserRating(entry.id) : 0;
        const userRatingHtml = userRating > 0
            ? `<span class="ins-user-rating"><i class="fas fa-award"></i> ${userRating}/10</span>`
            : '';
        const safeTitleArg = this.escapeHtml(entry.title).replace(/'/g, '&#39;');
        const epsCsv = entry.type === 'tv' ? entry.episodes.join(',') : '';

        return `
            <div class="ins-watch-card" onclick="app.playMovie(${entry.id}, '${entry.type}')" title="${this.escapeHtml(entry.title)}">
                <div class="ins-watch-poster">${posterHtml}</div>
                <div class="ins-watch-info">
                    <div class="ins-watch-title">${this.escapeHtml(entry.title)}</div>
                    <div class="ins-watch-badges">
                        ${typeBadge}
                        ${userRatingHtml}
                    </div>
                    <div class="ins-watch-meta">
                        ${durHtml}
                        ${ratingHtml}
                    </div>
                </div>
                <div class="ins-watch-card-actions">
                    <button type="button" class="ins-watch-edit-date"
                        onclick="event.stopPropagation(); app.openDateEditModal('${entry.type}', ${entry.id}, '${safeTitleArg}', ${entry.ts || 0}, '${epsCsv}')"
                        title="${tr ? 'İzleme tarihini düzenle' : 'Edit watch date'}">
                        <i class="fas fa-calendar-day"></i>
                    </button>
                    <span class="ins-watch-play" aria-hidden="true"><i class="fas fa-play"></i></span>
                </div>
            </div>`;
    }

    async loadTurkishGenreNames() {
        if (this.state.genresTr || this._loadingGenresTr) return;
        this._loadingGenresTr = true;
        try {
            const lists = await Promise.all(['movie', 'tv'].map(t =>
                fetch(`https://api.themoviedb.org/3/genre/${t}/list?api_key=${CONFIG.TMDB_KEY}&language=tr-TR`).then(r => r.json())
            ));
            const map = {};
            lists.forEach(l => (l.genres || []).forEach(g => { map[g.id] = g.name; }));
            this.state.genresTr = map;
            this.renderInsights();
        } catch (e) {
            console.warn('Turkish genre names could not be loaded:', e);
        } finally {
            this._loadingGenresTr = false;
        }
    }

    genreName(id, fallback) {
        if (this.state.settings.language === 'tr' && this.state.genresTr && this.state.genresTr[id]) {
            return this.state.genresTr[id];
        }
        return this.state.genres[id] || fallback || '';
    }

    renderInsightsOverview(events, undated, mode, tr) {
        const now = new Date();
        const buckets = [];
        if (mode === 'month') {
            for (let i = 11; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                buckets.push({
                    key: `${d.getFullYear()}-${d.getMonth()}`,
                    year: d.getFullYear(),
                    month: d.getMonth(),
                    label: d.toLocaleDateString(tr ? 'tr-TR' : 'en-US', { month: 'short' }),
                    title: d.toLocaleDateString(tr ? 'tr-TR' : 'en-US', { month: 'long', year: 'numeric' }),
                    minutes: 0,
                    count: 0,
                    events: []
                });
            }
        } else {
            const years = events.map(e => new Date(e.ts).getFullYear());
            const first = years.length ? Math.min(...years) : now.getFullYear();
            for (let y = Math.max(first, now.getFullYear() - 9); y <= now.getFullYear(); y++) {
                buckets.push({
                    key: String(y),
                    year: y,
                    label: String(y),
                    title: String(y),
                    minutes: 0,
                    count: 0,
                    events: []
                });
            }
        }

        const byKey = Object.fromEntries(buckets.map(b => [b.key, b]));
        events.forEach(e => {
            const d = new Date(e.ts);
            const key = mode === 'month' ? `${d.getFullYear()}-${d.getMonth()}` : String(d.getFullYear());
            if (byKey[key]) {
                byKey[key].minutes += e.minutes;
                byKey[key].count++;
                byKey[key].events.push(e);
            }
        });

        const maxMetric = Math.max(1, ...buckets.map(b => b.minutes || (b.count ? 1 : 0)));
        const periodEvents = buckets.flatMap(b => b.events);
        const { movies, episodes, minutes: periodTotal } = this.countMoviesAndEpisodes(periodEvents);
        const peakBucket = buckets.reduce((best, b) => (b.minutes > (best?.minutes || 0) || (!best && b.count > 0) ? b : best), null);

        const barsHtml = buckets.map(b => {
            const hasActivity = b.count > 0;
            const pct = hasActivity ? Math.max(Math.round(((b.minutes || 1) / maxMetric) * 100), 6) : 0;
            const value = b.minutes ? this.formatMinutes(b.minutes) : (hasActivity ? `${b.count}` : '');
            const onClick = mode === 'month'
                ? `app.openInsightsMonth(${b.year}, ${b.month})`
                : `app.openInsightsYear(${b.year})`;
            const subHint = hasActivity
                ? `${b.title}: ${b.minutes ? value : ''} (${b.count} ${tr ? 'kayıt' : 'items'}) — ${tr ? 'Detay için tıkla' : 'Click for details'}`
                : `${b.title}: ${tr ? 'kayıt yok' : 'nothing'} — ${tr ? 'Açmak için tıkla' : 'Click to open'}`;
            return `
                <button type="button" class="ins-bar-col is-clickable ${hasActivity ? 'has-data' : ''}" onclick="${onClick}" title="${this.escapeHtml(subHint)}">
                    <span class="ins-bar-value">${value}</span>
                    <div class="ins-bar-track">
                        <div class="ins-bar" style="height:${pct}%"></div>
                    </div>
                    <span class="ins-bar-label">${b.label}</span>
                    ${hasActivity ? `<span class="ins-bar-count">${b.count}</span>` : `<span class="ins-bar-count empty">·</span>`}
                </button>`;
        }).join('');

        const undatedNote = undated > 0
            ? `<p class="ins-note"><i class="fas fa-circle-info"></i> ${tr
                ? `${undated} film/bölüm grafikte yok: izleme tarihi bu özellik eklenmeden önce kaydedilmiyordu.`
                : `${undated} movies/episodes are not in the chart: watch dates were not recorded before this feature.`}</p>`
            : '';

        const drillHint = mode === 'year'
            ? (tr ? 'Bir yıla tıklayarak ayları, aya tıklayarak gün gün izlediklerini gör' : 'Click a year to explore months, then a month for daily movies')
            : (tr ? 'Bir aya tıklayarak o ayın gün gün film takvimini incele' : 'Click any month to view its day-by-day watch calendar');

        return `
            <div class="ins-card ins-chart-card">
                <div class="ins-card-head">
                    <div>
                        <h3>${tr ? 'İzleme Geçmişi' : 'Watch History'}</h3>
                        <span class="ins-sub">${mode === 'month'
                            ? (tr ? 'Son 12 ay' : 'Last 12 months')
                            : (tr ? 'Yıllara göre' : 'By year')} · ${this.formatMinutes(periodTotal)} · ${this.formatCountSummary(movies, episodes, tr)}</span>
                    </div>
                    <div class="ins-head-right">
                        <button type="button" class="ins-wrapped-btn" onclick="app.openWrappedModal()" title="${tr ? 'Paylaşılabilir Yıllık Özet Kartı oluştur' : 'Generate Shareable Yearly Recap Card'}">
                            <i class="fas fa-wand-magic-sparkles"></i> <span>${tr ? 'Özet Kartı' : 'Wrapped'}</span>
                        </button>
                        <div class="ins-toggle">
                            <button class="${mode === 'month' ? 'active' : ''}" onclick="app.setInsightsMode('month')">${tr ? 'Aylık' : 'Monthly'}</button>
                            <button class="${mode === 'year' ? 'active' : ''}" onclick="app.setInsightsMode('year')">${tr ? 'Yıllık' : 'Yearly'}</button>
                        </div>
                    </div>
                </div>
                <div class="ins-kpi-strip ins-kpi-compact">
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon purple"><i class="fas fa-clock"></i></span>
                        <div>
                            <span class="ins-kpi-val">${this.formatMinutes(periodTotal)}</span>
                            <span class="ins-kpi-lbl">${tr ? 'Dönem Süresi' : 'Period Time'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon cyan"><i class="fas fa-clapperboard"></i></span>
                        <div>
                            <span class="ins-kpi-val">${movies} / ${episodes}</span>
                            <span class="ins-kpi-lbl">${tr ? 'Film / Bölüm' : 'Movies / Eps'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon pink"><i class="fas fa-fire"></i></span>
                        <div>
                            <span class="ins-kpi-val">${peakBucket && peakBucket.count > 0 ? peakBucket.label : '—'}</span>
                            <span class="ins-kpi-lbl">${tr ? 'En Yoğun Dönem' : 'Peak Period'}</span>
                        </div>
                    </div>
                </div>
                <div class="ins-bars">${barsHtml}</div>
                <div class="ins-drill-hint"><i class="fas fa-hand-pointer"></i> ${drillHint}</div>
                ${undatedNote}
            </div>`;
    }

    renderInsightsYear(events, year, tr) {
        const yearEvents = events.filter(e => new Date(e.ts).getFullYear() === year);
        const months = Array.from({ length: 12 }, (_, m) => {
            const d = new Date(year, m, 1);
            return {
                month: m,
                label: d.toLocaleDateString(tr ? 'tr-TR' : 'en-US', { month: 'short' }),
                title: d.toLocaleDateString(tr ? 'tr-TR' : 'en-US', { month: 'long', year: 'numeric' }),
                minutes: 0,
                count: 0,
                events: []
            };
        });

        const activeDaySet = new Set();
        yearEvents.forEach(e => {
            const d = new Date(e.ts);
            const m = d.getMonth();
            months[m].minutes += e.minutes;
            months[m].count++;
            months[m].events.push(e);
            activeDaySet.add(`${m}-${d.getDate()}`);
        });

        const { movies, episodes, minutes: totalMinutes } = this.countMoviesAndEpisodes(yearEvents);
        const maxMetric = Math.max(1, ...months.map(m => m.minutes || (m.count ? 1 : 0)));
        const peakMonth = months.reduce((best, m) => (m.minutes > (best?.minutes || 0) || (!best && m.count > 0) ? m : best), null);
        const nowYear = new Date().getFullYear();

        const barsHtml = months.map(m => {
            const hasActivity = m.count > 0;
            const pct = hasActivity ? Math.max(Math.round(((m.minutes || 1) / maxMetric) * 100), 6) : 0;
            const value = m.minutes ? this.formatMinutes(m.minutes) : (hasActivity ? `${m.count}` : '');
            const uniqueItems = this.groupWatchEvents(m.events);
            const postersPreview = uniqueItems.slice(0, 2).map(it =>
                it.poster ? `<img src="${CONFIG.BASE_IMG + it.poster}" alt="" loading="lazy">` : ''
            ).join('');
            return `
                <button type="button" class="ins-bar-col is-clickable ${hasActivity ? 'has-data' : ''}" onclick="app.openInsightsMonth(${year}, ${m.month})" title="${this.escapeHtml(m.title)}: ${hasActivity ? `${value} (${m.count})` : (tr ? 'kayıt yok' : 'nothing')}">
                    <span class="ins-bar-value">${value}</span>
                    <div class="ins-bar-track">
                        <div class="ins-bar" style="height:${pct}%"></div>
                    </div>
                    <span class="ins-bar-label">${m.label}</span>
                    <span class="ins-bar-count ${hasActivity ? '' : 'empty'}">${hasActivity ? m.count : '·'}</span>
                    ${postersPreview ? `<div class="ins-bar-mini-posters">${postersPreview}</div>` : '<div class="ins-bar-mini-posters empty"></div>'}
                </button>`;
        }).join('');

        // Top unique titles watched during this year for visual infographic ribbon
        const allYearUnique = this.groupWatchEvents(yearEvents);
        const yearUnique = allYearUnique.slice(0, 14);
        const ribbonHtml = yearUnique.length
            ? `
                <div class="ins-year-ribbon-wrap">
                    <div class="ins-ribbon-head">
                        <span><i class="fas fa-film"></i> ${tr ? `${year} Yılında İzlenenler` : `Watched in ${year}`}</span>
                        <span class="ins-sub">${allYearUnique.length} ${tr ? 'yapım' : 'titles'}</span>
                    </div>
                    <div class="ins-poster-ribbon">
                        ${yearUnique.map(it => {
                            const poster = it.poster
                                ? `<img src="${CONFIG.BASE_IMG + it.poster}" alt="${this.escapeHtml(it.title)}" loading="lazy">`
                                : `<div class="ins-card-poster-fallback"><i class="fas ${it.type === 'tv' ? 'fa-tv' : 'fa-film'}"></i></div>`;
                            return `
                                <button type="button" class="ins-ribbon-item" onclick="app.playMovie(${it.id}, '${it.type}')" title="${this.escapeHtml(it.title)}">
                                    ${poster}
                                    ${it.type === 'tv' && it.episodes.length ? `<span class="ins-ribbon-ep">${it.episodes.length}${tr ? 'B' : 'E'}</span>` : ''}
                                </button>`;
                        }).join('')}
                    </div>
                </div>`
            : `<p class="ins-note ins-empty-note"><i class="fas fa-calendar-xmark"></i> ${tr ? `${year} yılı için tarihli izleme kaydı bulunamadı.` : `No dated watch history found for ${year}.`}</p>`;

        return `
            <div class="ins-card ins-chart-card is-drilled">
                <div class="ins-card-head ins-drill-head">
                    <div class="ins-breadcrumb-area">
                        <div class="ins-breadcrumbs">
                            <button type="button" class="ins-crumb" onclick="app.closeInsightsDrill()">
                                <i class="fas fa-arrow-left"></i> ${tr ? 'Yıllık' : 'Yearly'}
                            </button>
                            <span class="ins-crumb-sep">/</span>
                            <span class="ins-crumb current">${year}</span>
                        </div>
                        <span class="ins-sub">${tr ? `${year} yılı aylık izleme dağılımı` : `Monthly watch breakdown for ${year}`}</span>
                    </div>
                    <div class="ins-head-right">
                        <button type="button" class="ins-wrapped-btn" onclick="app.openWrappedModal(${year})" title="${tr ? `${year} Yıllık Özet Kartını Oluştur` : `Create ${year} Wrapped Card`}">
                            <i class="fas fa-wand-magic-sparkles"></i> <span>${tr ? `${year} Kartı` : `${year} Card`}</span>
                        </button>
                        <div class="ins-step-nav">
                            <button type="button" class="ins-step-btn" onclick="app.stepInsightsPeriod(-1)" title="${tr ? 'Önceki yıl' : 'Previous year'}">
                                <i class="fas fa-chevron-left"></i>
                            </button>
                            <span class="ins-step-label">${year}</span>
                            <button type="button" class="ins-step-btn" onclick="app.stepInsightsPeriod(1)" ${year >= nowYear ? 'disabled' : ''} title="${tr ? 'Sonraki yıl' : 'Next year'}">
                                <i class="fas fa-chevron-right"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <div class="ins-kpi-strip">
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon purple"><i class="fas fa-clock"></i></span>
                        <div>
                            <span class="ins-kpi-val">${this.formatMinutes(totalMinutes)}</span>
                            <span class="ins-kpi-lbl">${tr ? 'Toplam Süre' : 'Total Time'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon cyan"><i class="fas fa-film"></i></span>
                        <div>
                            <span class="ins-kpi-val">${movies} ${tr ? 'Film' : 'Mov'} · ${episodes} ${tr ? 'Böl' : 'Ep'}</span>
                            <span class="ins-kpi-lbl">${tr ? 'İzlenenler' : 'Watched'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon pink"><i class="fas fa-fire"></i></span>
                        <div>
                            <span class="ins-kpi-val">${peakMonth && peakMonth.count > 0 ? peakMonth.label : '—'}</span>
                            <span class="ins-kpi-lbl">${tr ? 'En Yoğun Ay' : 'Peak Month'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon emerald"><i class="fas fa-calendar-check"></i></span>
                        <div>
                            <span class="ins-kpi-val">${activeDaySet.size} ${tr ? 'gün' : 'days'}</span>
                            <span class="ins-kpi-lbl">${tr ? 'Aktif Gün' : 'Active Days'}</span>
                        </div>
                    </div>
                </div>

                <div class="ins-bars ins-bars-year">${barsHtml}</div>
                <div class="ins-drill-hint"><i class="fas fa-hand-pointer"></i> ${tr ? 'Gün gün hangi filmleri izlediğini görmek için bir aya tıkla' : 'Click any month to see the daily calendar and watched titles'}</div>
                ${ribbonHtml}
            </div>`;
    }

    renderInsightsMonth(events, year, month, selectedDay, tr) {
        const monthDate = new Date(year, month, 1);
        const monthName = monthDate.toLocaleDateString(tr ? 'tr-TR' : 'en-US', { month: 'long' });
        const monthTitle = monthDate.toLocaleDateString(tr ? 'tr-TR' : 'en-US', { month: 'long', year: 'numeric' });
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        // Monday-first offset: Mon=0 .. Sun=6
        const startOffset = (monthDate.getDay() + 6) % 7;

        const now = new Date();
        const isCurrentMonth = now.getFullYear() === year && now.getMonth() === month;
        const isFutureMonth = year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth());

        const monthEvents = events.filter(e => {
            const d = new Date(e.ts);
            return d.getFullYear() === year && d.getMonth() === month;
        });

        const byDay = Array.from({ length: daysInMonth + 1 }, () => []);
        monthEvents.forEach(e => {
            const day = new Date(e.ts).getDate();
            if (byDay[day]) byDay[day].push(e);
        });

        const daySummaries = [];
        let maxDayMinutes = 1;
        for (let d = 1; d <= daysInMonth; d++) {
            const evs = byDay[d];
            const grouped = this.groupWatchEvents(evs);
            const mins = evs.reduce((s, e) => s + (e.minutes || 0), 0);
            if (mins > maxDayMinutes) maxDayMinutes = mins;
            daySummaries[d] = { day: d, events: evs, grouped, minutes: mins, count: evs.length };
        }

        const activeDays = daySummaries.slice(1).filter(d => d.count > 0);
        const { movies, episodes, minutes: totalMinutes } = this.countMoviesAndEpisodes(monthEvents);
        const peakDay = activeDays.reduce((best, d) => (d.minutes > (best?.minutes || 0) || (!best && d.count > 0) ? d : best), null);

        const weekdays = tr
            ? ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
            : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

        const cells = [];
        for (let i = 0; i < startOffset; i++) {
            cells.push('<div class="ins-cal-cell is-pad" aria-hidden="true"></div>');
        }

        for (let d = 1; d <= daysInMonth; d++) {
            const info = daySummaries[d];
            const hasData = info.count > 0;
            const isToday = isCurrentMonth && now.getDate() === d;
            const isSelected = selectedDay === d;

            let heatClass = '';
            if (hasData) {
                const ratio = info.minutes / maxDayMinutes;
                if (ratio >= 0.75) heatClass = 'heat-4';
                else if (ratio >= 0.45) heatClass = 'heat-3';
                else if (ratio >= 0.2) heatClass = 'heat-2';
                else heatClass = 'heat-1';
            }

            const visibleItems = info.grouped.slice(0, 3);
            const extraCount = info.grouped.length - visibleItems.length;

            const postersHtml = hasData
                ? `<div class="ins-cal-posters">
                    ${visibleItems.map(it => {
                        const img = it.poster
                            ? `<img src="${CONFIG.BASE_IMG + it.poster}" alt="${this.escapeHtml(it.title)}" loading="lazy">`
                            : `<span class="ins-cal-poster-fb"><i class="fas ${it.type === 'tv' ? 'fa-tv' : 'fa-film'}"></i></span>`;
                        return `<span class="ins-cal-poster" title="${this.escapeHtml(it.title)}">${img}</span>`;
                    }).join('')}
                    ${extraCount > 0 ? `<span class="ins-cal-more">+${extraCount}</span>` : ''}
                  </div>`
                : '';

            const titlePreview = hasData
                ? `<div class="ins-cal-titles">${this.escapeHtml(info.grouped[0].title)}${info.grouped.length > 1 ? ` +${info.grouped.length - 1}` : ''}</div>`
                : '';

            const durBadge = hasData && info.minutes > 0
                ? `<span class="ins-cal-dur">${this.formatMinutes(info.minutes)}</span>`
                : '';

            const tooltipText = hasData
                ? `${d} ${monthName}: ${info.grouped.map(g => g.title).join(', ')}`
                : `${d} ${monthName}`;

            const tag = hasData ? 'button type="button"' : 'div';
            const closeTag = hasData ? 'button' : 'div';
            const clickAttr = hasData ? `onclick="app.selectInsightsDay(${d})"` : '';

            cells.push(`
                <${tag} class="ins-cal-cell ${heatClass} ${hasData ? 'has-data' : 'is-empty'} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}" ${clickAttr} title="${this.escapeHtml(tooltipText)}">
                    <div class="ins-cal-cell-top">
                        <span class="ins-cal-num">${d}</span>
                        ${durBadge}
                    </div>
                    ${postersHtml}
                    ${titlePreview}
                </${closeTag}>`);
        }

        // Build Day Detail / Month Watch Timeline panel below calendar
        let detailPanelHtml = '';
        if (selectedDay && daySummaries[selectedDay]?.count > 0) {
            const info = daySummaries[selectedDay];
            const dateLabel = new Date(year, month, selectedDay).toLocaleDateString(tr ? 'tr-TR' : 'en-US', {
                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
            });
            detailPanelHtml = `
                <div class="ins-day-panel" id="insDayPanel">
                    <div class="ins-day-panel-head">
                        <div>
                            <h4><i class="fas fa-calendar-day"></i> ${this.escapeHtml(dateLabel)}</h4>
                            <span class="ins-sub">${info.grouped.length} ${tr ? 'yapım' : 'titles'} · ${this.formatMinutes(info.minutes)}</span>
                        </div>
                        <button type="button" class="ins-clear-day-btn" onclick="app.selectInsightsDay(${selectedDay})">
                            <i class="fas fa-layer-group"></i> ${tr ? 'Tüm Ayı Göster' : 'Show Full Month'}
                        </button>
                    </div>
                    <div class="ins-watch-cards-grid">
                        ${info.grouped.map(entry => this.renderWatchCardHtml(entry, tr)).join('')}
                    </div>
                </div>`;
        } else if (activeDays.length > 0) {
            const timelineDays = [...activeDays].reverse();
            detailPanelHtml = `
                <div class="ins-day-panel" id="insDayPanel">
                    <div class="ins-day-panel-head">
                        <div>
                            <h4><i class="fas fa-stream"></i> ${tr ? `${monthName} İzleme Akışı` : `${monthName} Watch Timeline`}</h4>
                            <span class="ins-sub">${activeDays.length} ${tr ? 'aktif gün' : 'active days'} · ${this.formatCountSummary(movies, episodes, tr)}</span>
                        </div>
                    </div>
                    <div class="ins-timeline">
                        ${timelineDays.map(info => {
                            const dayLabel = new Date(year, month, info.day).toLocaleDateString(tr ? 'tr-TR' : 'en-US', {
                                weekday: 'short', day: 'numeric', month: 'short'
                            });
                            return `
                                <div class="ins-timeline-group">
                                    <button type="button" class="ins-timeline-date" onclick="app.selectInsightsDay(${info.day})">
                                        <span class="ins-timeline-dot"></span>
                                        <span class="ins-timeline-day">${this.escapeHtml(dayLabel)}</span>
                                        ${info.minutes > 0 ? `<span class="ins-timeline-dur">${this.formatMinutes(info.minutes)}</span>` : ''}
                                    </button>
                                    <div class="ins-watch-cards-grid">
                                        ${info.grouped.map(entry => this.renderWatchCardHtml(entry, tr)).join('')}
                                    </div>
                                </div>`;
                        }).join('')}
                    </div>
                </div>`;
        } else {
            detailPanelHtml = `
                <div class="ins-day-panel is-empty" id="insDayPanel">
                    <p class="ins-note ins-empty-note"><i class="fas fa-calendar-xmark"></i> ${tr ? `${monthTitle} için tarihli izleme kaydı bulunmuyor.` : `No dated watch history recorded for ${monthTitle}.`}</p>
                </div>`;
        }

        return `
            <div class="ins-card ins-chart-card is-drilled is-calendar">
                <div class="ins-card-head ins-drill-head">
                    <div class="ins-breadcrumb-area">
                        <div class="ins-breadcrumbs">
                            <button type="button" class="ins-crumb" onclick="app.setInsightsMode('year')">
                                <i class="fas fa-arrow-left"></i> ${tr ? 'Yıllık' : 'Yearly'}
                            </button>
                            <span class="ins-crumb-sep">/</span>
                            <button type="button" class="ins-crumb" onclick="app.openInsightsYear(${year})">${year}</button>
                            <span class="ins-crumb-sep">/</span>
                            <span class="ins-crumb current">${this.escapeHtml(monthName)}</span>
                        </div>
                        <span class="ins-sub">${this.escapeHtml(monthTitle)} · ${tr ? 'Günlük İzleme İnfografiği' : 'Daily Watch Infographic'}</span>
                    </div>
                    <div class="ins-step-nav">
                        <button type="button" class="ins-step-btn" onclick="app.stepInsightsPeriod(-1)" title="${tr ? 'Önceki ay' : 'Previous month'}">
                            <i class="fas fa-chevron-left"></i>
                        </button>
                        <span class="ins-step-label">${this.escapeHtml(monthTitle)}</span>
                        <button type="button" class="ins-step-btn" onclick="app.stepInsightsPeriod(1)" ${isFutureMonth ? 'disabled' : ''} title="${tr ? 'Sonraki ay' : 'Next month'}">
                            <i class="fas fa-chevron-right"></i>
                        </button>
                    </div>
                </div>

                <div class="ins-kpi-strip">
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon purple"><i class="fas fa-clock"></i></span>
                        <div>
                            <span class="ins-kpi-val">${this.formatMinutes(totalMinutes)}</span>
                            <span class="ins-kpi-lbl">${tr ? 'Aylık Süre' : 'Monthly Time'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon cyan"><i class="fas fa-clapperboard"></i></span>
                        <div>
                            <span class="ins-kpi-val">${movies} ${tr ? 'Film' : 'Mov'} · ${episodes} ${tr ? 'Böl' : 'Ep'}</span>
                            <span class="ins-kpi-lbl">${tr ? 'İzlenenler' : 'Watched'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon emerald"><i class="fas fa-calendar-check"></i></span>
                        <div>
                            <span class="ins-kpi-val">${activeDays.length} / ${daysInMonth}</span>
                            <span class="ins-kpi-lbl">${tr ? 'Aktif Gün' : 'Active Days'}</span>
                        </div>
                    </div>
                    <div class="ins-kpi">
                        <span class="ins-kpi-icon pink"><i class="fas fa-fire"></i></span>
                        <div>
                            <span class="ins-kpi-val">${peakDay ? `${peakDay.day} ${monthName.slice(0, 3)}` : '—'}</span>
                            <span class="ins-kpi-lbl">${tr ? 'En Yoğun Gün' : 'Peak Day'}</span>
                        </div>
                    </div>
                </div>

                <div class="ins-cal-legend">
                    <span class="ins-cal-hint"><i class="fas fa-hand-pointer"></i> ${tr ? 'Detay için herhangi bir güne tıkla' : 'Click any active day to inspect'}</span>
                    <div class="ins-heat-scale" aria-hidden="true">
                        <span>${tr ? 'Az' : 'Less'}</span>
                        <span class="ins-heat-dot l0"></span>
                        <span class="ins-heat-dot l1"></span>
                        <span class="ins-heat-dot l2"></span>
                        <span class="ins-heat-dot l3"></span>
                        <span class="ins-heat-dot l4"></span>
                        <span>${tr ? 'Çok' : 'More'}</span>
                    </div>
                </div>

                <div class="ins-cal-weekdays">
                    ${weekdays.map(w => `<span>${w}</span>`).join('')}
                </div>
                <div class="ins-cal-grid">
                    ${cells.join('')}
                </div>

                ${detailPanelHtml}
            </div>`;
    }

    renderInsights() {
        const container = document.getElementById('statsInsights');
        if (!container) return;
        const tr = this.state.settings.language === 'tr';
        const mode = this.state.insightsMode || 'month';
        const drill = this.state.insightsDrill || null;
        if (tr && !this.state.genresTr) this.loadTurkishGenreNames();

        const { events, undated } = this.collectWatchEvents();

        let chartCardHtml = '';
        if (drill && drill.level === 'month') {
            chartCardHtml = this.renderInsightsMonth(events, drill.year, drill.month, drill.selectedDay, tr);
        } else if (drill && drill.level === 'year') {
            chartCardHtml = this.renderInsightsYear(events, drill.year, tr);
        } else {
            chartCardHtml = this.renderInsightsOverview(events, undated, mode, tr);
        }

        // ---- Top genres ----
        const counts = {};
        const items = [
            ...(this.state.watched || []),
            ...(this.state.watchlist || []).filter(i => this.isTvItem(i) && this.getWatchedEpisodeCount(i.id) > 0)
        ];
        items.forEach(item => {
            const ids = (item.genres && item.genres.length)
                ? item.genres.map(g => ({ id: g.id, name: g.name }))
                : (item.genre_ids || []).map(id => ({ id, name: '' }));
            ids.forEach(g => {
                if (!counts[g.id]) counts[g.id] = { id: g.id, name: g.name, count: 0 };
                counts[g.id].count++;
            });
        });
        const top = Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 6);
        const topMax = top.length ? top[0].count : 1;
        const genresHtml = top.length
            ? top.map(g => `
                <div class="ins-genre-row">
                    <span class="ins-genre-name">${this.escapeHtml(this.genreName(g.id, g.name))}</span>
                    <div class="ins-genre-track"><div class="ins-genre-bar" style="width:${Math.round((g.count / topMax) * 100)}%"></div></div>
                    <span class="ins-genre-count">${g.count}</span>
                </div>`).join('')
            : `<p class="ins-note">${tr ? 'Henüz izlenen yok.' : 'Nothing watched yet.'}</p>`;

        container.innerHTML = `
            ${chartCardHtml}
            <div class="ins-card ins-genres-card">
                <div class="ins-card-head">
                    <div>
                        <h3>${tr ? 'En Çok İzlenen Türler' : 'Top Genres'}</h3>
                        <span class="ins-sub">${tr ? 'Yapım sayısına göre' : 'By number of titles'}</span>
                    </div>
                </div>
                ${genresHtml}
            </div>
        `;
    }
}
