/* =============================================
   MOFLIX APP.JS — Feature-rich Discovery Engine
   New features: pagination, skeleton loaders,
   recently viewed, list/grid toggle, toast
   notifications, mobile sidebar overlay,
   sci-fi mood, clear search, retry on error.
   ============================================= */

// ===== CONFIG =====
const CONFIG = {
    BASE: 'https://api.jikan.moe/v4',
    GENRE_MAP: {
        happy: 4,
        sad: 8,
        scared: 14,
        adventurous: 2,
        romantic: 22,
        scifi: 24
    },
    PERSONALITY_MAP: {
        'brave-leader': 1,
        'brave-strategist': 1,
        'brave-friendly': 10,
        'brave-independent': 10,
        'smart-strategist': 24,
        'smart-leader': 24,
        'smart-friendly': 9,
        'smart-independent': 37,
        'calm-strategist': 8,
        'calm-leader': 8,
        'calm-friendly': 15,
        'calm-independent': 8,
        'energetic-leader': 21,
        'energetic-strategist': 1,
        'energetic-friendly': 4,
        'energetic-independent': 10,
        default: 2
    },
    MOOD_LABELS: {
        happy: '✨ Energetic Comedies',
        sad: '🌧️ Deep Emotional Dramas',
        scared: '😱 Dark Thrillers',
        adventurous: '⚔️ Epic Adventures',
        romantic: '💖 Sweet Romances',
        scifi: '🚀 Sci-Fi Futures'
    }
};

// ===== STATE =====
let state = {
    view: 'discover',           // 'discover' | 'watchlist'
    sort: 'popularity',
    listMode: false,
    currentPage: 1,
    lastSearch: null,           // { type, query/mood/genreId/title }
    watchlist: [],
    recentlyViewed: [],
    activeMood: null,
    activeGenre: null,
    retryFn: null
};

// ===== LOAD PERSISTED DATA =====
function loadPersisted() {
    try {
        state.watchlist = JSON.parse(localStorage.getItem('mf_watchlist')) || [];
        state.recentlyViewed = JSON.parse(localStorage.getItem('mf_recent')) || [];
    } catch(e) { state.watchlist = []; state.recentlyViewed = []; }
}

function savePersisted() {
    localStorage.setItem('mf_watchlist', JSON.stringify(state.watchlist));
    localStorage.setItem('mf_recent', JSON.stringify(state.recentlyViewed.slice(0, 10)));
}

// ===== DOM REFS =====
const $ = id => document.getElementById(id);
const DOM = {
    layout: $('layout'),
    sidebar: document.querySelector('.sidebar'),
    sidebarBody: $('sidebarBody'),
    collapseBtn: $('collapseBtn'),
    hamburger: $('hamburger'),
    tabDiscover: $('tabDiscover'),
    tabWatchlist: $('tabWatchlist'),
    wlBadge: $('watchlistBadge'),
    searchInput: $('searchInput'),
    clearSearch: $('clearSearch'),
    trait1: $('trait1'),
    trait2: $('trait2'),
    personalityBtn: $('personalityBtn'),
    personalityResult: $('personalityResult'),
    searchBtn: $('searchBtn'),
    rouletteBtn: $('rouletteBtn'),
    sortSelect: $('sortSelect'),
    viewGrid: $('viewGrid'),
    viewList: $('viewList'),
    sectionTitle: $('sectionTitle'),
    animeGrid: $('animeGrid'),
    loadingState: $('loadingState'),
    skeletonGrid: $('skeletonGrid'),
    errorState: $('errorState'),
    errorText: $('errorText'),
    retryBtn: $('retryBtn'),
    emptyState: $('emptyState'),
    emptyWatchlist: $('emptyWatchlist'),
    pagination: $('pagination'),
    prevPage: $('prevPage'),
    nextPage: $('nextPage'),
    pageInfo: $('pageInfo'),
    modal: $('detailModal'),
    modalClose: $('modalClose'),
    modalBody: $('modalBody'),
    aboutPanel: $('aboutPanel'),
    aboutOverlay: $('aboutOverlay'),
    aboutBtn: $('aboutBtn'),
    closeAbout: $('closeAbout'),
    recentSection: $('recentSection'),
    recentList: $('recentList'),
    toast: $('toast')
};

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
    loadPersisted();
    updateWatchlistBadge();
    renderRecentlyViewed();
    buildSkeletons(18);
    fetchTrending();
    setupEventListeners();
    setupMoodPills();
    setupChips();
});

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    // Sidebar collapse (desktop)
    DOM.collapseBtn.addEventListener('click', () => {
        DOM.layout.classList.toggle('sidebar-collapsed');
    });

    // Hamburger (mobile overlay)
    DOM.hamburger.addEventListener('click', () => {
        DOM.layout.classList.toggle('mobile-open');
    });

    // Tabs
    DOM.tabDiscover.addEventListener('click', () => switchView('discover'));
    DOM.tabWatchlist.addEventListener('click', () => switchView('watchlist'));

    // Search input — live clear button
    DOM.searchInput.addEventListener('input', () => {
        DOM.clearSearch.classList.toggle('hidden', !DOM.searchInput.value);
    });

    DOM.clearSearch.addEventListener('click', () => {
        DOM.searchInput.value = '';
        DOM.clearSearch.classList.add('hidden');
        DOM.searchInput.focus();
    });

    DOM.searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') triggerSearch();
    });

    // Search btn
    DOM.searchBtn.addEventListener('click', triggerSearch);

    // Roulette
    DOM.rouletteBtn.addEventListener('click', roulette);

    // Personality quiz
    DOM.personalityBtn.addEventListener('click', runPersonalityQuiz);

    // Sort
    DOM.sortSelect.addEventListener('change', e => {
        state.sort = e.target.value;
        state.currentPage = 1;
        rerunLastSearch();
    });

    // View toggle
    DOM.viewGrid.addEventListener('click', () => setViewMode(false));
    DOM.viewList.addEventListener('click', () => setViewMode(true));

    // Pagination
    DOM.prevPage.addEventListener('click', () => changePage(-1));
    DOM.nextPage.addEventListener('click', () => changePage(1));

    // Retry btn
    DOM.retryBtn.addEventListener('click', () => {
        if (state.retryFn) state.retryFn();
    });

    // Modal close
    DOM.modalClose.addEventListener('click', closeModal);
    DOM.modal.addEventListener('click', e => { if (e.target === DOM.modal) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    // About panel
    DOM.aboutBtn.addEventListener('click', () => {
        DOM.aboutPanel.classList.add('open');
        DOM.aboutOverlay.classList.add('active');
    });
    DOM.closeAbout.addEventListener('click', closeAbout);
    DOM.aboutOverlay.addEventListener('click', closeAbout);

    // Close mobile sidebar when clicking outside
    document.addEventListener('click', e => {
        if (DOM.layout.classList.contains('mobile-open')) {
            if (!DOM.sidebar.contains(e.target) && e.target !== DOM.hamburger) {
                DOM.layout.classList.remove('mobile-open');
            }
        }
    });
}

function setupMoodPills() {
    document.querySelectorAll('.mood-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            const mood = pill.dataset.mood;
            if (state.activeMood === mood) {
                // deselect
                pill.classList.remove('active');
                state.activeMood = null;
            } else {
                document.querySelectorAll('.mood-pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                state.activeMood = mood;
            }
        });
    });
}

function setupChips() {
    document.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');

            const genreId = chip.dataset.genreId;
            if (!genreId) {
                fetchTrending();
                return;
            }
            state.activeGenre = genreId;
            state.currentPage = 1;
            state.lastSearch = { type: 'genre', genreId, title: `Category: ${chip.textContent.trim()}` };
            fetchByGenre(genreId, `Category: ${chip.textContent.trim()}`);
        });
    });
}

// ===== SEARCH TRIGGER =====
function triggerSearch() {
    const query = DOM.searchInput.value.trim();
    const mood = state.activeMood;

    if (!query && !mood) {
        showToast('Enter a title or pick a mood first.', 'error');
        return;
    }

    state.currentPage = 1;
    switchView('discover');
    clearChips();

    if (query) {
        state.lastSearch = { type: 'query', query };
        fetchSearch(query);
    } else {
        const genreId = CONFIG.GENRE_MAP[mood];
        const title = CONFIG.MOOD_LABELS[mood] || mood;
        state.lastSearch = { type: 'mood', mood, genreId, title };
        fetchByGenre(genreId, title);
    }
}

function rerunLastSearch() {
    if (!state.lastSearch) { fetchTrending(); return; }
    const s = state.lastSearch;
    if (s.type === 'query') fetchSearch(s.query);
    else if (s.type === 'mood' || s.type === 'genre') fetchByGenre(s.genreId, s.title);
    else fetchTrending();
}

async function runPersonalityQuiz() {
    const t1 = DOM.trait1.value;
    const t2 = DOM.trait2.value;

    if (!t1 || !t2) {
        DOM.personalityResult.textContent = 'Select both options.';
        return;
    }

    const key = `${t1}-${t2}`;

    const baseGenres =
        CONFIG.PERSONALITY_MAP[key] ||
        CONFIG.PERSONALITY_MAP.default;

    // 🔥 random page + randomness boost
    const randomPage = Math.floor(Math.random() * 5) + 1;
    const shuffleBoost = Math.random() > 0.5;

    let genresToUse = baseGenres;

    // optional: add variation
    if (shuffleBoost) {
        genresToUse = Array.isArray(baseGenres)
            ? baseGenres
            : [baseGenres];
    }

    switchView('discover');
    clearChips();

    state.lastSearch = { type: 'personality', key };
    state.currentPage = 1;

    DOM.sectionTitle.textContent = `Match: ${t1} × ${t2}`;

    await fetchAnime(
        `${CONFIG.BASE}/anime?genres=${genresToUse}&limit=20&page=${randomPage}&sfw=true`
    );

    setTimeout(() => {
        DOM.personalityResult.textContent = '';
    }, 3000);

}


async function roulette() {
    switchView('discover');
    setLoadingState(true);
    try {
        const res = await fetch(`${CONFIG.BASE}/random/anime`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setLoadingState(false);
        openModal(data.data);
        showToast('🎲 Random anime rolled!', 'info');
    } catch(e) {
        setLoadingState(false);
        showToast('Roll failed — try again!', 'error');
    }
}

// ===== FETCH FUNCTIONS =====
async function fetchTrending() {
    DOM.sectionTitle.textContent = '🔥 Trending Now';
    state.lastSearch = { type: 'trending' };
    await fetchAnime(`${CONFIG.BASE}/top/anime?filter=bypopularity&limit=20&page=${state.currentPage}&order_by=${state.sort}`);
}

async function fetchSearch(query) {
    DOM.sectionTitle.textContent = `Results: "${query}"`;
    await fetchAnime(`${CONFIG.BASE}/anime?q=${encodeURIComponent(query)}&limit=20&page=${state.currentPage}&order_by=${state.sort}&sfw=true`);
}

async function fetchByGenre(genreId, title) {
    DOM.sectionTitle.textContent = title;
    await fetchAnime(`${CONFIG.BASE}/anime?genres=${genreId}&limit=20&page=${state.currentPage}&order_by=${state.sort}&sfw=true`);
}

async function fetchAnime(url) {
    setLoadingState(true);
    state.retryFn = () => fetchAnime(url);

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        setLoadingState(false);

        if (!data.data || data.data.length === 0) {
            showState('empty');
            hidePagination();
            return;
        }

        renderGrid(data.data);
        updatePagination(data.pagination);
    } catch(e) {
        setLoadingState(false);
        showState('error');
        DOM.errorText.textContent = 'Could not reach the anime database. Check your connection.';
        hidePagination();
    }
}

// ===== RENDER =====
function renderGrid(list) {
    DOM.animeGrid.className = `anime-grid${state.listMode ? ' list-mode' : ''}`;
    DOM.animeGrid.innerHTML = '';

    showState('grid');

    list.forEach(anime => {
        const saved = isInWatchlist(anime.mal_id);
        const card = document.createElement('div');
        card.className = 'anime-card';
        card.setAttribute('role', 'article');
        card.setAttribute('tabindex', '0');

        const genres = (anime.genres || []).slice(0, 2).map(g =>
            `<span class="overlay-genre-tag">${g.name}</span>`
        ).join('');

        const score = anime.score ? `★ ${anime.score.toFixed(1)}` : 'N/A';
        const year = anime.year || (anime.aired?.prop?.from?.year) || '';

        card.innerHTML = `
            <div class="card-poster">
                <img src="${anime.images?.jpg?.large_image_url || ''}" 
                     alt="${escHtml(anime.title)}" 
                     loading="lazy"
                     onerror="this.style.background='var(--bg-hover)'">
                <div class="score-badge"><i class="fa-solid fa-star" style="font-size:0.6rem"></i> ${score}</div>
                <span class="type-badge">${anime.type || 'TV'}</span>
                <button class="wl-btn ${saved ? 'saved' : ''}" 
                        data-id="${anime.mal_id}" 
                        aria-label="${saved ? 'Remove from' : 'Add to'} watchlist">
                    <i class="fa-solid ${saved ? 'fa-check' : 'fa-plus'}"></i>
                </button>
                <div class="card-overlay">
                    <div class="overlay-genres">${genres}</div>
                </div>
            </div>
            <div class="card-info">
                <h3 class="card-title" title="${escHtml(anime.title)}">${escHtml(anime.title)}</h3>
                <div class="card-meta">
                    <span>${year || anime.type || ''}</span>
                    <span>${anime.episodes ? anime.episodes + ' ep' : '?'}</span>
                </div>
            </div>
        `;

        card.addEventListener('click', e => {
            if (!e.target.closest('.wl-btn')) openModal(anime);
        });

        card.querySelector('.wl-btn').addEventListener('click', e => {
            e.stopPropagation();
            toggleWatchlist(anime);
        });

        card.addEventListener('keydown', e => {
            if (e.key === 'Enter') openModal(anime);
        });

        DOM.animeGrid.appendChild(card);
    });
}

function renderWatchlist() {
    if (state.watchlist.length === 0) {
        showState('emptyWatchlist');
        hidePagination();
        DOM.animeGrid.innerHTML = '';
    } else {
        renderGrid(state.watchlist);
        hidePagination();
    }
}

// ===== VIEW MODES =====
function setViewMode(listMode) {
    state.listMode = listMode;
    DOM.viewGrid.classList.toggle('active', !listMode);
    DOM.viewList.classList.toggle('active', listMode);

    if (DOM.animeGrid.children.length) {
        DOM.animeGrid.className = `anime-grid${listMode ? ' list-mode' : ''}`;
    }
}

function switchView(view) {
    state.view = view;
    DOM.tabDiscover.classList.toggle('active', view === 'discover');
    DOM.tabWatchlist.classList.toggle('active', view === 'watchlist');

    if (view === 'watchlist') {
        DOM.sectionTitle.textContent = '📌 My Watchlist';
        renderWatchlist();
    
    }

    // Close mobile sidebar after tab change
    DOM.layout.classList.remove('mobile-open');
}

// ===== MODAL =====
function openModal(anime) {
    addToRecent(anime);

    const saved = isInWatchlist(anime.mal_id);
    const synopsis = anime.synopsis
        ? anime.synopsis.replace(/\[Written by MAL Rewrite\]/gi, '').trim()
        : 'No synopsis available.';
    const studio = anime.studios?.[0]?.name || 'Unknown';
    const score = anime.score ? `★ ${anime.score}` : 'N/A';
    const rank = anime.rank ? `#${anime.rank}` : 'N/A';
    const genres = (anime.genres || []).map(g => g.name).join(', ') || 'N/A';

    DOM.modalBody.innerHTML = `
        <div class="modal-layout">
            <div>
                <img src="${anime.images?.jpg?.large_image_url || ''}" 
                     alt="${escHtml(anime.title)}" 
                     class="modal-poster"
                     onerror="this.style.display='none'">
            </div>
            <div class="modal-info">
                <h2 class="modal-title" id="modalTitle">${escHtml(anime.title)}</h2>
                <p class="modal-jp-title">${escHtml(anime.title_japanese || '')}</p>
                
                <div class="modal-badges">
                    <span class="modal-badge score">${score}</span>
                    <span class="modal-badge type">${anime.type || 'TV'}</span>
                    <span class="modal-badge">${anime.status || 'Unknown'}</span>
                    ${anime.rank ? `<span class="modal-badge">Rank ${rank}</span>` : ''}
                </div>

                <p class="modal-synopsis">${escHtml(synopsis)}</p>

                <div class="modal-details">
                    <div class="detail-item">
                        <h5>Episodes</h5>
                        <p>${anime.episodes || 'Ongoing'}</p>
                    </div>
                    <div class="detail-item">
                        <h5>Duration</h5>
                        <p>${anime.duration || 'N/A'}</p>
                    </div>
                    <div class="detail-item">
                        <h5>Studio</h5>
                        <p>${studio}</p>
                    </div>
                    <div class="detail-item">
                        <h5>Aired</h5>
                        <p>${anime.aired?.string || 'Unknown'}</p>
                    </div>
                    <div class="detail-item" style="grid-column: 1/-1;">
                        <h5>Genres</h5>
                        <p style="font-weight:400; color: var(--text-secondary);">${genres}</p>
                    </div>
                </div>

                <div class="modal-actions">
                    <button class="modal-wl-btn ${saved ? 'saved' : ''}" id="modalWlBtn">
                        <i class="fa-solid ${saved ? 'fa-check' : 'fa-plus'}"></i>
                        ${saved ? 'In Watchlist' : 'Add to Watchlist'}
                    </button>
                    <a href="${anime.url || '#'}" target="_blank" rel="noopener" class="modal-link">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i> MyAnimeList
                    </a>
                </div>
            </div>
        </div>
    `;

    document.getElementById('modalWlBtn').addEventListener('click', () => {
        toggleWatchlist(anime);
        const newSaved = isInWatchlist(anime.mal_id);
        const btn = document.getElementById('modalWlBtn');
        if (btn) {
            btn.className = `modal-wl-btn ${newSaved ? 'saved' : ''}`;
            btn.innerHTML = `<i class="fa-solid ${newSaved ? 'fa-check' : 'fa-plus'}"></i> ${newSaved ? 'In Watchlist' : 'Add to Watchlist'}`;
        }
    });

    DOM.modal.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    DOM.modal.classList.remove('open');
    document.body.style.overflow = '';
}

function closeAbout() {
    DOM.aboutPanel.classList.remove('open');
    DOM.aboutOverlay.classList.remove('active');
}

// ===== WATCHLIST =====
function toggleWatchlist(anime) {
    const idx = state.watchlist.findIndex(a => a.mal_id === anime.mal_id);
    if (idx > -1) {
        state.watchlist.splice(idx, 1);
        showToast(`Removed: ${anime.title}`, 'info');
    } else {
        state.watchlist.push(anime);
        showToast(`Saved: ${anime.title}`, 'success');
    }
    savePersisted();
    updateWatchlistBadge();

    // Update card button in grid
    const btn = DOM.animeGrid.querySelector(`.wl-btn[data-id="${anime.mal_id}"]`);
    if (btn) {
        const saved = isInWatchlist(anime.mal_id);
        btn.className = `wl-btn ${saved ? 'saved' : ''}`;
        btn.innerHTML = `<i class="fa-solid ${saved ? 'fa-check' : 'fa-plus'}"></i>`;
    }

    if (state.view === 'watchlist') renderWatchlist();
}

function isInWatchlist(id) {
    return state.watchlist.some(a => a.mal_id === id);
}

function updateWatchlistBadge() {
    const count = state.watchlist.length;
    DOM.wlBadge.textContent = count;
    DOM.wlBadge.classList.toggle('hidden', count === 0);
}

// ===== RECENTLY VIEWED =====
function addToRecent(anime) {
    state.recentlyViewed = state.recentlyViewed.filter(a => a.mal_id !== anime.mal_id);
    state.recentlyViewed.unshift({ mal_id: anime.mal_id, title: anime.title, img: anime.images?.jpg?.image_url });
    state.recentlyViewed = state.recentlyViewed.slice(0, 8);
    savePersisted();
    renderRecentlyViewed();
}

function renderRecentlyViewed() {
    if (state.recentlyViewed.length === 0) {
        DOM.recentSection.style.display = 'none';
        return;
    }

    DOM.recentSection.style.display = 'block';

    DOM.recentList.innerHTML = state.recentlyViewed.map(a => `
        <div class="recent-item" data-id="${a.mal_id}" role="button" tabindex="0">
            <img src="${a.img || ''}" alt="${escHtml(a.title)}" onerror="this.style.display='none'">
            
            <span class="recent-item-title">${escHtml(a.title)}</span>

            <button class="recent-delete" data-id="${a.mal_id}">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
    `).join('');

    // 🔥 ADD EVENT LISTENER FOR DELETE BUTTONS
    DOM.recentList.querySelectorAll('.recent-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            deleteRecent(id);
        });
    });
}

function deleteRecent(id) {
    state.recentlyViewed =
        state.recentlyViewed.filter(a => a.mal_id !== id);

    savePersisted();
    renderRecentlyViewed();
}


async function fetchAndOpenModal(malId) {
    try {
        const res = await fetch(`${CONFIG.BASE}/anime/${malId}`);
        if (!res.ok) return;
        const data = await res.json();
        openModal(data.data);
    } catch(e) {}
}

// ===== PAGINATION =====
function updatePagination(pagination) {
    if (!pagination) { hidePagination(); return; }

    const { current_page, has_next_page, last_visible_page } = pagination;

    DOM.pagination.classList.remove('hidden');
    DOM.prevPage.disabled = current_page <= 1;
    DOM.nextPage.disabled = !has_next_page;
    DOM.pageInfo.textContent = `Page ${current_page} of ${last_visible_page || '?'}`;
    state.currentPage = current_page;
}

function hidePagination() {
    DOM.pagination.classList.add('hidden');
}

function changePage(delta) {
    state.currentPage = Math.max(1, state.currentPage + delta);
    rerunLastSearch();
    DOM.animeGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== STATE DISPLAY =====
function setLoadingState(on) {
    DOM.loadingState.classList.toggle('hidden', !on);
    DOM.errorState.classList.add('hidden');
    DOM.emptyState.classList.add('hidden');
    DOM.emptyWatchlist.classList.add('hidden');
    if (on) DOM.animeGrid.innerHTML = '';
}

function showState(which) {
    DOM.loadingState.classList.add('hidden');
    DOM.errorState.classList.add('hidden');
    DOM.emptyState.classList.add('hidden');
    DOM.emptyWatchlist.classList.add('hidden');

    if (which === 'error') DOM.errorState.classList.remove('hidden');
    else if (which === 'empty') DOM.emptyState.classList.remove('hidden');
    else if (which === 'emptyWatchlist') DOM.emptyWatchlist.classList.remove('hidden');
    // 'grid' shows nothing special; grid itself is visible
}

// ===== SKELETON LOADERS =====
function buildSkeletons(count) {
    DOM.skeletonGrid.innerHTML = Array(count).fill(`
        <div class="skeleton-card">
            <div class="skeleton-img"></div>
            <div class="skeleton-info">
                <div class="skeleton-line"></div>
                <div class="skeleton-line short"></div>
            </div>
        </div>
    `).join('');
}

// ===== CHIPS UTIL =====
function clearChips() {
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    document.querySelector('.chip-all')?.classList.add('active');
    state.activeGenre = null;
}

// ===== TOAST =====
let toastTimer;
function showToast(msg, type = 'info') {
    clearTimeout(toastTimer);
    DOM.toast.textContent = msg;
    DOM.toast.className = `toast ${type} show`;
    toastTimer = setTimeout(() => {
        DOM.toast.classList.remove('show');
    }, 2800);
}

// ===== UTILS =====
function escHtml(str) {
    if (!str) return '';
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}