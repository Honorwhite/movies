// TV episode tracking
// These methods are attached to CineTrack in js/app.js.
class EpisodesMethods {
    isEpisodeWatched(showId, season, episode) {
        if (!this.state.watchedEpisodes) return false;
        const showRecord = this.state.watchedEpisodes[showId];
        if (!showRecord || !Array.isArray(showRecord.episodes)) return false;
        return showRecord.episodes.includes(`${season}_${episode}`);
    }

    getWatchedEpisodeCount(showId) {
        if (!this.state.watchedEpisodes) return 0;
        const showRecord = this.state.watchedEpisodes[showId];
        if (!showRecord || !Array.isArray(showRecord.episodes)) return 0;
        return showRecord.episodes.length;
    }

    computeLastWatchedEpisode(episodesArray) {
        if (!episodesArray || episodesArray.length === 0) return null;
        let maxSeason = 0;
        let maxEpisode = 0;
        for (const key of episodesArray) {
            const [s, e] = key.split('_').map(Number);
            if (s > maxSeason || (s === maxSeason && e > maxEpisode)) {
                maxSeason = s;
                maxEpisode = e;
            }
        }
        return maxSeason > 0 ? { season: maxSeason, episode: maxEpisode, timestamp: Date.now() } : null;
    }

    toggleEpisodeWatched(showId, season, episode, btnEl) {
        if (!this.state.watchedEpisodes) this.state.watchedEpisodes = {};
        if (!this.state.watchedEpisodes[showId]) {
            this.state.watchedEpisodes[showId] = { episodes: [], lastWatched: null };
        }

        const showRecord = this.state.watchedEpisodes[showId];
        if (!Array.isArray(showRecord.episodes)) showRecord.episodes = [];
        const epKey = `${season}_${episode}`;
        const idx = showRecord.episodes.indexOf(epKey);
        let isNowWatched = false;

        if (idx > -1) {
            // Uncheck episode
            showRecord.episodes.splice(idx, 1);
            if (showRecord.times) delete showRecord.times[epKey];
            isNowWatched = false;
            showRecord.lastWatched = this.computeLastWatchedEpisode(showRecord.episodes);
        } else {
            // Check episode as watched
            showRecord.episodes.push(epKey);
            if (!showRecord.times) showRecord.times = {};
            showRecord.times[epKey] = Date.now();
            isNowWatched = true;
            showRecord.lastWatched = { season: Number(season), episode: Number(episode), timestamp: Date.now() };
        }

        // Update UI of the row immediately
        if (btnEl) {
            const row = btnEl.closest('.ep-row');
            if (row) row.classList.toggle('is-watched', isNowWatched);
            btnEl.classList.toggle('watched', isNowWatched);
            const icon = btnEl.querySelector('i');
            if (icon) {
                icon.className = isNowWatched ? 'fas fa-check-circle' : 'fas fa-check';
            }
            const lang = this.state.settings.language;
            btnEl.title = isNowWatched
                ? (lang === 'tr' ? 'İzlendi (Geri al)' : 'Watched (Undo)')
                : (lang === 'tr' ? 'İzlendi olarak işaretle' : 'Mark as watched');

            const epBtn = row?.querySelector('.ep-btn');
            if (epBtn) {
                let tag = epBtn.querySelector('.ep-watched-tag');
                if (isNowWatched && !tag) {
                    tag = document.createElement('span');
                    tag.className = 'ep-watched-tag';
                    tag.innerHTML = '<i class="fas fa-check"></i>';
                    epBtn.appendChild(tag);
                } else if (!isNowWatched && tag) {
                    tag.remove();
                }
            }
        }

        this.saveWatchedEpisodes();
        this.renderStats();
        this.updateSeasonWatchedButton?.();
        this.updateWatchPersonalPanel?.();
    }

    // Mark a single episode watched programmatically (e.g. auto-mark at >=90% / ended)
    markEpisodeWatchedAuto(showId, season, episode) {
        if (this.isEpisodeWatched(showId, season, episode)) return false;
        if (!this.state.watchedEpisodes) this.state.watchedEpisodes = {};
        if (!this.state.watchedEpisodes[showId]) {
            this.state.watchedEpisodes[showId] = { episodes: [], lastWatched: null };
        }
        const showRecord = this.state.watchedEpisodes[showId];
        if (!Array.isArray(showRecord.episodes)) showRecord.episodes = [];
        const epKey = `${season}_${episode}`;
        showRecord.episodes.push(epKey);
        if (!showRecord.times) showRecord.times = {};
        showRecord.times[epKey] = Date.now();
        showRecord.lastWatched = { season: Number(season), episode: Number(episode), timestamp: Date.now() };

        this.saveWatchedEpisodes();
        this.renderStats();

        // Update DOM row if visible
        if (this.state.currentView === 'watch' && Number(this.state.player.id) === Number(showId) && Number(this.state.player.season) === Number(season)) {
            document.querySelectorAll('#episodeGrid .ep-row').forEach(row => {
                const epNum = Number(row.querySelector('.ep-num')?.textContent?.trim());
                if (epNum === Number(episode)) {
                    row.classList.add('is-watched');
                    const checkBtn = row.querySelector('.ep-watched-check');
                    if (checkBtn) {
                        checkBtn.classList.add('watched');
                        const icon = checkBtn.querySelector('i');
                        if (icon) icon.className = 'fas fa-check-circle';
                    }
                    const epBtn = row.querySelector('.ep-btn');
                    if (epBtn && !epBtn.querySelector('.ep-watched-tag')) {
                        const tag = document.createElement('span');
                        tag.className = 'ep-watched-tag';
                        tag.innerHTML = '<i class="fas fa-check"></i>';
                        epBtn.appendChild(tag);
                    }
                }
            });
            this.updateSeasonWatchedButton?.();
            this.updateWatchPersonalPanel?.();
        }
        return true;
    }

    // 1-click toggle for all episodes in the currently displayed season (preserving existing dates)
    toggleSeasonWatched() {
        const showId = this.state.player?.id;
        const season = Number(this.state.player?.season);
        const epCount = Number(this.state.player?.currentSeasonEpisodeCount || 0);
        if (!showId || !season || !epCount) return;

        if (!this.state.watchedEpisodes) this.state.watchedEpisodes = {};
        if (!this.state.watchedEpisodes[showId]) {
            this.state.watchedEpisodes[showId] = { episodes: [], times: {}, lastWatched: null };
        }
        const rec = this.state.watchedEpisodes[showId];
        if (!Array.isArray(rec.episodes)) rec.episodes = [];
        if (!rec.times || typeof rec.times !== 'object') rec.times = {};

        const seasonKeys = Array.from({ length: epCount }, (_, i) => `${season}_${i + 1}`);
        const allWatched = seasonKeys.every(k => rec.episodes.includes(k));
        const tr = this.state.settings.language === 'tr';

        if (allWatched) {
            rec.episodes = rec.episodes.filter(k => !seasonKeys.includes(k));
            seasonKeys.forEach(k => { delete rec.times[k]; });
            rec.lastWatched = this.computeLastWatchedEpisode(rec.episodes);
            this.showToast(tr ? `Sezon ${season} işaretleri kaldırıldı` : `Season ${season} unmarked`);
        } else {
            const now = Date.now();
            seasonKeys.forEach(k => {
                if (!rec.episodes.includes(k)) {
                    rec.episodes.push(k);
                    if (!rec.times[k]) rec.times[k] = now;
                }
            });
            rec.lastWatched = this.computeLastWatchedEpisode(rec.episodes);
            this.showToast(tr ? `Sezon ${season} (${epCount} bölüm) izlendi işaretlendi` : `Season ${season} (${epCount} eps) marked watched`);
        }

        this.saveWatchedEpisodes();
        this.renderStats();

        // Sync episode rows in DOM
        document.querySelectorAll('#episodeGrid .ep-row').forEach(row => {
            const epNum = row.querySelector('.ep-num')?.textContent?.trim();
            const isWatched = rec.episodes.includes(`${season}_${epNum}`);
            row.classList.toggle('is-watched', isWatched);
            const checkBtn = row.querySelector('.ep-watched-check');
            if (checkBtn) {
                checkBtn.classList.toggle('watched', isWatched);
                const icon = checkBtn.querySelector('i');
                if (icon) icon.className = isWatched ? 'fas fa-check-circle' : 'fas fa-check';
            }
            const epBtn = row.querySelector('.ep-btn');
            if (epBtn) {
                let tag = epBtn.querySelector('.ep-watched-tag');
                if (isWatched && !tag) {
                    tag = document.createElement('span');
                    tag.className = 'ep-watched-tag';
                    tag.innerHTML = '<i class="fas fa-check"></i>';
                    epBtn.appendChild(tag);
                } else if (!isWatched && tag) {
                    tag.remove();
                }
            }
        });

        this.updateSeasonWatchedButton?.();
        this.updateWatchPersonalPanel?.();
    }

    updateSeasonWatchedButton() {
        const btn = document.getElementById('toggleSeasonWatchedBtn');
        if (!btn) return;
        const showId = this.state.player?.id;
        const season = Number(this.state.player?.season);
        const epCount = Number(this.state.player?.currentSeasonEpisodeCount || 0);
        if (!showId || !season || !epCount) {
            btn.style.display = 'none';
            return;
        }
        btn.style.display = 'inline-flex';
        const rec = this.state.watchedEpisodes?.[showId];
        const eps = Array.isArray(rec?.episodes) ? rec.episodes : [];
        const allWatched = Array.from({ length: epCount }, (_, i) => `${season}_${i + 1}`).every(k => eps.includes(k));
        const tr = this.state.settings.language === 'tr';
        btn.classList.toggle('active', allWatched);
        btn.innerHTML = allWatched
            ? `<i class="fas fa-check-double"></i> <span>${tr ? 'Sezon İzlendi' : 'Season Watched'}</span>`
            : `<i class="fas fa-check-double"></i> <span>${tr ? 'Sezonu İşaretle' : 'Mark Season'}</span>`;
        btn.title = allWatched
            ? (tr ? 'Bu sezonun tüm işaretlerini kaldır' : 'Unmark all episodes in this season')
            : (tr ? 'Bu sezonun tüm bölümlerini tek tıkla işaretle' : 'Mark all episodes in this season as watched');
    }

    saveWatchedEpisodes() {
        if (!this.state.user) return;
        if (this.safeStorageSet) {
            this.safeStorageSet(`ct_${this.state.user}_watchedEpisodes`, this.state.watchedEpisodes);
        } else {
            try { localStorage.setItem(`ct_${this.state.user}_watchedEpisodes`, JSON.stringify(this.state.watchedEpisodes)); } catch (_) {}
        }
        this.syncWithCloud();
    }

    // dated: false when the real watch date is unknown (old data), so the chart skips it
    async markAllCurrentEpisodesWatched(showId, tvData = null, { dated = true, at = null, save = true } = {}) {
        let data = tvData;
        if (!data || !data.seasons || !Array.isArray(data.seasons) || !data.seasons.length) {
            try {
                const res = await fetch(`https://api.themoviedb.org/3/tv/${showId}?api_key=${CONFIG.TMDB_KEY}&language=en-US`);
                if (res.ok) {
                    data = await res.json();
                }
            } catch (e) {
                console.error('Failed to fetch TV details for episode marking:', e);
            }
        }

        if (!data) return;

        const today = new Date().toISOString().split('T')[0];
        const validSeasons = (data.seasons || []).filter(s => s.season_number > 0);
        const watchedEps = [];

        let lastSeasonNum = 1;
        let lastEpNum = 1;

        if (data.last_episode_to_air) {
            lastSeasonNum = Number(data.last_episode_to_air.season_number);
            lastEpNum = Number(data.last_episode_to_air.episode_number);

            validSeasons.forEach(s => {
                const sNum = Number(s.season_number);
                const epCount = Number(s.episode_count) || 0;

                if (sNum < lastSeasonNum) {
                    // Bu sezonun tüm bölümleri çıkmıştır
                    for (let ep = 1; ep <= epCount; ep++) {
                        watchedEps.push(`${sNum}_${ep}`);
                    }
                } else if (sNum === lastSeasonNum) {
                    // Bu sezonda sadece çıkmış olan son bölüme kadar ekle
                    for (let ep = 1; ep <= Math.min(lastEpNum, epCount); ep++) {
                        watchedEps.push(`${sNum}_${ep}`);
                    }
                }
                // sNum > lastSeasonNum ise henüz çıkmamış bölümlerdir, eklenmez!
            });
        } else {
            // last_episode_to_air yoksa air_date kontrolü yap
            validSeasons.forEach(s => {
                const sNum = Number(s.season_number);
                const epCount = Number(s.episode_count) || 0;
                if (!s.air_date || s.air_date <= today || data.status === 'Ended' || data.status === 'Canceled') {
                    for (let ep = 1; ep <= epCount; ep++) {
                        watchedEps.push(`${sNum}_${ep}`);
                    }
                    lastSeasonNum = sNum;
                    lastEpNum = epCount;
                }
            });
        }

        if (!this.state.watchedEpisodes) this.state.watchedEpisodes = {};
        const existing = this.state.watchedEpisodes[showId];
        const existingEps = Array.isArray(existing?.episodes) ? existing.episodes : [];
        const existingSet = new Set(existingEps);
        const existingTimes = (existing && existing.times && typeof existing.times === 'object') ? existing.times : {};

        // Preserve any episodes the user already ticked even if TMDB lags behind
        const mergedEpisodes = [...watchedEps];
        existingEps.forEach(ep => {
            if (!mergedEpisodes.includes(ep)) mergedEpisodes.push(ep);
        });

        // Preserve individual watch dates for already-watched episodes;
        // only stamp newly marked episodes with the current/target timestamp.
        const targetTs = dated ? (at || Date.now()) : null;
        const mergedTimes = {};
        mergedEpisodes.forEach(ep => {
            if (existingTimes[ep]) {
                mergedTimes[ep] = existingTimes[ep];
            } else if (existingSet.has(ep)) {
                if (existing?.datedAt) mergedTimes[ep] = existing.datedAt;
            } else if (targetTs) {
                mergedTimes[ep] = targetTs;
            }
        });

        const hasExistingHistory = existingEps.length > 0;
        const computedLast = this.computeLastWatchedEpisode(mergedEpisodes);

        this.state.watchedEpisodes[showId] = {
            episodes: mergedEpisodes,
            times: mergedTimes,
            lastWatched: computedLast || {
                season: lastSeasonNum,
                episode: lastEpNum,
                timestamp: Date.now()
            },
            markedAt: Date.now(),
            datedAt: hasExistingHistory ? (existing?.datedAt || null) : targetTs
        };

        if (save) this.saveWatchedEpisodes();

        // Eğer izleme sayfasında bu dizi açıksa DOM'daki bölüm tiklerini hemen güncelle
        if (this.state.currentView === 'watch' && this.state.player.id === showId) {
            document.querySelectorAll('#episodeGrid .ep-row').forEach(row => {
                const checkBtn = row.querySelector('.ep-watched-check');
                const epBtn = row.querySelector('.ep-btn');
                const epNum = epBtn?.querySelector('.ep-num')?.textContent?.trim();
                const season = this.state.player.season;
                const isEpWatched = mergedEpisodes.includes(`${season}_${epNum}`);

                row.classList.toggle('is-watched', isEpWatched);
                if (checkBtn) {
                    checkBtn.classList.toggle('watched', isEpWatched);
                    const icon = checkBtn.querySelector('i');
                    if (icon) icon.className = isEpWatched ? 'fas fa-check-circle' : 'fas fa-check';
                }
                if (epBtn) {
                    let tag = epBtn.querySelector('.ep-watched-tag');
                    if (isEpWatched && !tag) {
                        tag = document.createElement('span');
                        tag.className = 'ep-watched-tag';
                        tag.innerHTML = '<i class="fas fa-check"></i>';
                        epBtn.appendChild(tag);
                    } else if (!isEpWatched && tag) {
                        tag.remove();
                    }
                }
            });
        }
    }

    unmarkAllEpisodesWatched(showId) {
        if (!this.state.watchedEpisodes) return;
        if (this.state.watchedEpisodes[showId]) {
            delete this.state.watchedEpisodes[showId];
            this.saveWatchedEpisodes();
        }

        // Eğer izleme sayfasında bu dizi açıksa DOM'daki bölüm tiklerini kaldır
        if (this.state.currentView === 'watch' && this.state.player.id === showId) {
            document.querySelectorAll('#episodeGrid .ep-row').forEach(row => {
                row.classList.remove('is-watched');
                const checkBtn = row.querySelector('.ep-watched-check');
                if (checkBtn) {
                    checkBtn.classList.remove('watched');
                    const icon = checkBtn.querySelector('i');
                    if (icon) icon.className = 'fas fa-check';
                }
                const tag = row.querySelector('.ep-watched-tag');
                if (tag) tag.remove();
            });
        }
    }
}
