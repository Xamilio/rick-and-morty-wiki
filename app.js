const API = 'https://rickandmortyapi.com/api';

const $ = id => document.getElementById(id);
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

(function initParticles() {
  const canvas = $('particles-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let width, height;

  const resize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };

  resize();
  window.addEventListener('resize', resize);

  const COLORS = ['#00e5b0', '#00e5ff', '#7b68ee', '#39d353'];

  class Particle {
    constructor() { this.reset(true); }
    reset(init = false) {
      this.x = Math.random() * width;
      this.y = init ? Math.random() * height : height + 10;
      this.size = Math.random() * 1.8 + 0.4;
      this.speedY = -(Math.random() * 0.5 + 0.15);
      this.speedX = (Math.random() - 0.5) * 0.3;
      this.opacity = Math.random() * 0.6 + 0.1;
      this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      this.life = 0;
      this.maxLife = 300 + Math.random() * 200;
    }
    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      this.life++;
      if (this.y < -10 || this.life > this.maxLife) this.reset();
    } 
    draw() {
      ctx.save();
      ctx.globalAlpha = this.opacity * Math.sin((this.life / this.maxLife) * Math.PI);
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  for (let i = 0; i < 80; i++) particles.push(new Particle());

  const animate = () => {
    ctx.clearRect(0, 0, width, height);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animate);
  };
  animate();
})();

const tabs = document.querySelectorAll('.nav-tab');
const panels = document.querySelectorAll('.tab-panel');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;

    tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
    panels.forEach(p => p.classList.add('hidden'));

    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');

    const panel = document.getElementById(`panel-${target}`);
    panel.classList.remove('hidden');

    if (target === 'locations' && !locsState.loaded) {
      locsState.loaded = true;
      fetchLocations();
    }
    if (target === 'episodes' && !epsState.loaded) {
      epsState.loaded = true;
      fetchEpisodes();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

const backToTopBtn = $('back-to-top');
window.addEventListener('scroll', () => {
  backToTopBtn.classList.toggle('visible', window.scrollY > 400);
}, { passive: true });
backToTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

const STATUS_MAP = {
  Alive: { label: 'Живой', cls: 'alive' },
  Dead: { label: 'Мёртвый', cls: 'dead' },
  unknown: { label: 'Неизвестно', cls: 'unknown' },
};

function getStatus(s) {
  return STATUS_MAP[s] || { label: s, cls: 'unknown' };
}

function locationIcon(type) {
  const map = {
    Planet: '🪐', 'Space station': '🛸', Microverse: '🔬',
    Cluster: '✨', TV: '📺', Dream: '💭', Dimension: '🌀',
    Resort: '🏝️', Country: '🗺️', 'Acid plant': '🧪',
  };
  return map[type] || '🌌';
}

const charsState = {
  page: 1,
  totalPages: 1,
  totalCount: 0,
  loading: false,
  query: '',
  status: '',
  gender: '',
  species: '',
  items: [],
};

const charSearch   = $('char-search');
const charClear    = $('char-search-clear');
const filterStatus = $('filter-status');
const filterGender = $('filter-gender');
const filterSpecies = $('filter-species');
const charsGrid    = $('characters-grid');
const charsInfo    = $('chars-info');
const charsEmpty   = $('chars-empty');
const charsLoading = $('chars-loading');
const charsLoadMore = $('chars-load-more');
const charsResetBtn = $('char-reset-btn');

function buildCharURL(page = 1) {
  const params = new URLSearchParams({ page });
  if (charsState.query)   params.set('name', charsState.query);
  if (charsState.status)  params.set('status', charsState.status);
  if (charsState.gender)  params.set('gender', charsState.gender);
  if (charsState.species) params.set('species', charsState.species);
  return `${API}/character?${params}`;
}

async function fetchCharacters(reset = true) {
  if (charsState.loading) return;
  charsState.loading = true;

  if (reset) {
    charsState.page = 1;
    charsState.items = [];
    charsGrid.innerHTML = '';
    charsLoadMore.classList.add('hidden');
  }

  charsEmpty.classList.add('hidden');
  charsLoading.classList.remove('hidden');

  try {
    const res = await fetch(buildCharURL(charsState.page));
    if (!res.ok) {
      if (res.status === 404) {
        charsLoading.classList.add('hidden');
        charsEmpty.classList.remove('hidden');
        charsInfo.innerHTML = 'Ничего не найдено';
        return;
      }
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    charsState.totalPages = data.info.pages;
    charsState.totalCount = data.info.count;
    charsState.items.push(...data.results);

    renderCharacters(data.results);
    updateCharsInfo();

    charsLoadMore.classList.toggle('hidden', charsState.page >= charsState.totalPages);
  } catch (e) {
    console.error('fetchCharacters error:', e);
    charsEmpty.classList.remove('hidden');
  } finally {
    charsLoading.classList.add('hidden');
    charsState.loading = false;
  }
}

function renderCharacters(chars) {
  chars.forEach((ch, idx) => {
    const status = getStatus(ch.status);
    const card = document.createElement('article');
    card.className = 'char-card';
    card.setAttribute('role', 'listitem');
    card.style.animationDelay = `${(idx % 20) * 30}ms`;
    card.dataset.id = ch.id;
    card.innerHTML = `
      <div class="char-img-wrap">
        <img class="char-img" src="${ch.image}" alt="${ch.name}" loading="lazy" />
        <div class="char-status-badge ${status.cls}">
          <span class="status-dot"></span>${status.label}
        </div>
      </div>
      <div class="char-body">
        <div class="char-name" title="${ch.name}">${ch.name}</div>
        <div class="char-species">${ch.species}</div>
        <div class="char-location">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>
          <span>${ch.location.name}</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => openCharModal(ch.id));
    charsGrid.appendChild(card);
  });
}

function updateCharsInfo() {
  const hasFilter = charsState.query || charsState.status || charsState.gender || charsState.species;
  if (hasFilter) {
    charsInfo.innerHTML = `Найдено: <span>${charsState.totalCount}</span> персонажей`;
  } else {
    charsInfo.innerHTML = `Всего: <span>${charsState.totalCount}</span> персонажей`;
  }
}

const debouncedCharSearch = debounce(() => {
  charsState.query = charSearch.value.trim();
  charClear.classList.toggle('visible', charsState.query.length > 0);
  fetchCharacters(true);
}, 400);

charSearch.addEventListener('input', debouncedCharSearch);

charClear.addEventListener('click', () => {
  charSearch.value = '';
  charsState.query = '';
  charClear.classList.remove('visible');
  fetchCharacters(true);
});

filterStatus.addEventListener('change', () => { charsState.status = filterStatus.value; fetchCharacters(true); });
filterGender.addEventListener('change', () => { charsState.gender = filterGender.value; fetchCharacters(true); });
filterSpecies.addEventListener('change', () => { charsState.species = filterSpecies.value; fetchCharacters(true); });

charsResetBtn.addEventListener('click', () => {
  charSearch.value = '';
  filterStatus.value = '';
  filterGender.value = '';
  filterSpecies.value = '';
  charsState.query = '';
  charsState.status = '';
  charsState.gender = '';
  charsState.species = '';
  charClear.classList.remove('visible');
  fetchCharacters(true);
});

charsLoadMore.addEventListener('click', () => {
  charsState.page++;
  fetchCharacters(false);
});

fetchCharacters();

const charModal   = $('char-modal');
const modalClose  = $('modal-close');
const modalContent = $('modal-content');

async function openCharModal(id) {
  charModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  modalContent.innerHTML = `
    <div class="loading-state">
      <div class="portal-loader">
        <div class="loader-ring"></div><div class="loader-ring"></div><div class="loader-ring"></div>
      </div>
      <p class="loading-text">Телепортируем...</p>
    </div>
  `;

  try {
    const res  = await fetch(`${API}/character/${id}`);
    const char = await res.json();
    renderCharModal(char);
  } catch (e) {
    modalContent.innerHTML = '<div class="empty-state"><p class="empty-title">Ошибка загрузки</p></div>';
  }
}

function closeCharModal() {
  charModal.classList.add('hidden');
  document.body.style.overflow = '';
}

modalClose.addEventListener('click', closeCharModal);
charModal.addEventListener('click', e => { if (e.target === charModal) closeCharModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeCharModal(); if (typeof closeEpisodeModal === 'function') closeEpisodeModal(); } });

function renderCharModal(char) {
  const status = getStatus(char.status);
  const genderMap = { Male: 'Мужской', Female: 'Женский', Genderless: 'Бесполый', unknown: 'Неизвестно' };
  const episodeCount = char.episode.length;

  modalContent.innerHTML = `
    <div class="modal-hero">
      <div class="modal-img-wrap">
        <img class="modal-img" src="${char.image}" alt="${char.name}" />
        <div class="modal-gradient"></div>
      </div>
      <div class="modal-header">
        <h2 class="modal-char-name" id="modal-char-name">${char.name}</h2>
        <div class="modal-species">${char.species}${char.type ? ` · ${char.type}` : ''}</div>
        <div class="modal-status-row">
          <span class="modal-status-badge char-status-badge ${status.cls}">
            <span class="status-dot"></span>${status.label}
          </span>
        </div>
      </div>
    </div>

    <div class="modal-info-grid">
      <div class="modal-info-item">
        <div class="modal-info-label">Пол</div>
        <div class="modal-info-value">${genderMap[char.gender] || char.gender}</div>
      </div>
      <div class="modal-info-item">
        <div class="modal-info-label">Эпизодов</div>
        <div class="modal-info-value">${episodeCount}</div>
      </div>
      <div class="modal-info-item">
        <div class="modal-info-label">Происхождение</div>
        <div class="modal-info-value">${char.origin.name}</div>
      </div>
      <div class="modal-info-item">
        <div class="modal-info-label">Локация</div>
        <div class="modal-info-value">${char.location.name}</div>
      </div>
    </div>

    <div class="modal-episodes">
      <div class="modal-episodes-title">Эпизоды (${episodeCount})</div>
      <div id="modal-ep-list">
        <div class="episodes-loading">
          <div class="ep-spinner"></div>
          <span>Загружаем список эпизодов...</span>
        </div>
      </div>
    </div>
  `;

  loadCharEpisodes(char.episode);
}

async function loadCharEpisodes(episodeUrls) {
  const epListEl = $('modal-ep-list');
  if (!epListEl) return;

  try {
    const ids = episodeUrls.map(url => url.split('/').pop());
    const url = ids.length === 1 ? `${API}/episode/${ids[0]}` : `${API}/episode/${ids.join(',')}`;
    const res = await fetch(url);
    const data = await res.json();
    const episodes = Array.isArray(data) ? data : [data];

    epListEl.innerHTML = `<div class="episodes-pills">${
      episodes.map(ep => `
        <button class="ep-pill" data-ep-id="${ep.id}" title="${ep.name} · ${ep.air_date}">
          <span class="ep-code-inline">${ep.episode}</span>${ep.name}
        </button>
      `).join('')
    }</div>`;

    epListEl.querySelectorAll('.ep-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const epId = parseInt(btn.dataset.epId);
        closeCharModal();
        navigateToEpisode(epId);
      });
    });
  } catch (e) {
    epListEl.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem;">Не удалось загрузить эпизоды.</p>';
  }
}

const locsState = {
  loaded: false,
  page: 1,
  totalPages: 1,
  totalCount: 0,
  loading: false,
  query: '',
  type: '',
};

const locSearch   = $('loc-search');
const locClear    = $('loc-search-clear');
const filterLocType = $('filter-loc-type');
const locsGrid    = $('locations-grid');
const locsInfo    = $('locs-info');
const locsEmpty   = $('locs-empty');
const locsLoading = $('locs-loading');
const locsLoadMore = $('locs-load-more');
const locsResetBtn = $('loc-reset-btn');

function buildLocURL(page = 1) {
  const params = new URLSearchParams({ page });
  if (locsState.query) params.set('name', locsState.query);
  if (locsState.type)  params.set('type', locsState.type);
  return `${API}/location?${params}`;
}

async function fetchLocations(reset = true) {
  if (locsState.loading) return;
  locsState.loading = true;

  if (reset) {
    locsState.page = 1;
    locsGrid.innerHTML = '';
    locsLoadMore.classList.add('hidden');
  }

  locsEmpty.classList.add('hidden');
  locsLoading.classList.remove('hidden');

  try {
    const res = await fetch(buildLocURL(locsState.page));
    if (!res.ok) {
      if (res.status === 404) {
        locsLoading.classList.add('hidden');
        locsEmpty.classList.remove('hidden');
        locsInfo.innerHTML = 'Ничего не найдено';
        return;
      }
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    locsState.totalPages = data.info.pages;
    locsState.totalCount = data.info.count;
    renderLocations(data.results);
    locsInfo.innerHTML = `Всего: <span>${locsState.totalCount}</span> локаций`;
    locsLoadMore.classList.toggle('hidden', locsState.page >= locsState.totalPages);
  } catch (e) {
    console.error('fetchLocations error:', e);
    locsEmpty.classList.remove('hidden');
  } finally {
    locsLoading.classList.add('hidden');
    locsState.loading = false;
  }
}

function renderLocations(locs) {
  locs.forEach((loc, idx) => {
    const card = document.createElement('article');
    card.className = 'loc-card';
    card.setAttribute('role', 'listitem');
    card.style.animationDelay = `${(idx % 20) * 30}ms`;
    const icon = locationIcon(loc.type);
    card.innerHTML = `
      <div class="loc-icon">${icon}</div>
      <div class="loc-name">${loc.name}</div>
      <div class="loc-meta">
        <div class="loc-meta-row">
          <span class="loc-meta-label">Тип</span>
          <span class="loc-tag">${loc.type || '—'}</span>
        </div>
        <div class="loc-meta-row">
          <span class="loc-meta-label">Измерение</span>
          <span>${loc.dimension || '—'}</span>
        </div>
      </div>
      <div class="loc-residents">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="4"/><path d="M2 21c0-4.4 4.5-8 10-8s10 3.6 10 8"/></svg>
        ${loc.residents.length} жителей
      </div>
    `;
    locsGrid.appendChild(card);
  });
}

const debouncedLocSearch = debounce(() => {
  locsState.query = locSearch.value.trim();
  locClear.classList.toggle('visible', locsState.query.length > 0);
  fetchLocations(true);
}, 400);
locSearch.addEventListener('input', debouncedLocSearch);
locClear.addEventListener('click', () => {
  locSearch.value = '';
  locsState.query = '';
  locClear.classList.remove('visible');
  fetchLocations(true);
});
filterLocType.addEventListener('change', () => { locsState.type = filterLocType.value; fetchLocations(true); });
locsResetBtn.addEventListener('click', () => {
  locSearch.value = '';
  filterLocType.value = '';
  locsState.query = '';
  locsState.type = '';
  locClear.classList.remove('visible');
  fetchLocations(true);
});
locsLoadMore.addEventListener('click', () => { locsState.page++; fetchLocations(false); });

const epsState = {
  loaded: false,
  page: 1,
  totalPages: 1,
  totalCount: 0,
  loading: false,
  query: '',
  season: '',
  allEpisodes: [],
};

const epSearch  = $('ep-search');
const epClear   = $('ep-search-clear');
const filterSeason = $('filter-season');
const epsList   = $('episodes-list');
const epsInfo   = $('eps-info');
const epsEmpty  = $('eps-empty');
const epsLoading = $('eps-loading');
const epsLoadMore = $('eps-load-more');
const epsResetBtn = $('ep-reset-btn');

function buildEpURL(page = 1) {
  const params = new URLSearchParams({ page });
  if (epsState.query)  params.set('name', epsState.query);
  if (epsState.season) params.set('episode', epsState.season);
  return `${API}/episode?${params}`;
}

async function fetchEpisodes(reset = true) {
  if (epsState.loading) return;
  epsState.loading = true;

  if (reset) {
    epsState.page = 1;
    epsState.allEpisodes = [];
    epsList.innerHTML = '';
    epsLoadMore.classList.add('hidden');
  }

  epsEmpty.classList.add('hidden');
  epsLoading.classList.remove('hidden');

  try {
    const res = await fetch(buildEpURL(epsState.page));
    if (!res.ok) {
      if (res.status === 404) {
        epsLoading.classList.add('hidden');
        epsEmpty.classList.remove('hidden');
        epsInfo.innerHTML = 'Ничего не найдено';
        return;
      }
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    epsState.totalPages = data.info.pages;
    epsState.totalCount = data.info.count;
    epsState.allEpisodes.push(...data.results);

    renderEpisodes(data.results, reset);
    epsInfo.innerHTML = `Всего: <span>${epsState.totalCount}</span> эпизодов`;
    epsLoadMore.classList.toggle('hidden', epsState.page >= epsState.totalPages);
  } catch (e) {
    console.error('fetchEpisodes error:', e);
    epsEmpty.classList.remove('hidden');
  } finally {
    epsLoading.classList.add('hidden');
    epsState.loading = false;
  }
}

let lastSeason = null;

function renderEpisodes(eps, reset) {
  if (reset) lastSeason = null;
  eps.forEach((ep, idx) => {
    const season = ep.episode.slice(0, 3);
    if (season !== lastSeason) {
      lastSeason = season;
      const header = document.createElement('div');
      header.className = 'season-header';
      const seasonNum = parseInt(season.slice(1));
      header.textContent = `Сезон ${seasonNum}`;
      epsList.appendChild(header);
    }

    const item = document.createElement('article');
    item.className = 'ep-item';
    item.setAttribute('role', 'listitem');
    item.setAttribute('tabindex', '0');
    item.dataset.epId = ep.id;
    item.style.animationDelay = `${(idx % 20) * 25}ms`;
    item.innerHTML = `
      <span class="ep-code">${ep.episode}</span>
      <div class="ep-info">
        <div class="ep-name">${ep.name}</div>
        <div class="ep-date">${ep.air_date}</div>
      </div>
      <div class="ep-chars-count">
        <strong>${ep.characters.length}</strong>
        персонажей
      </div>
      <svg class="ep-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="m9 18 6-6-6-6"/></svg>
    `;
    item.addEventListener('click', () => openEpisodeModal(ep));
    item.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEpisodeModal(ep); } });
    epsList.appendChild(item);
  });
}

const debouncedEpSearch = debounce(() => {
  epsState.query = epSearch.value.trim();
  epClear.classList.toggle('visible', epsState.query.length > 0);
  fetchEpisodes(true);
}, 400);
epSearch.addEventListener('input', debouncedEpSearch);
epClear.addEventListener('click', () => {
  epSearch.value = '';
  epsState.query = '';
  epClear.classList.remove('visible');
  fetchEpisodes(true);
});
filterSeason.addEventListener('change', () => { epsState.season = filterSeason.value; fetchEpisodes(true); });
epsResetBtn.addEventListener('click', () => {
  epSearch.value = '';
  filterSeason.value = '';
  epsState.query = '';
  epsState.season = '';
  epClear.classList.remove('visible');
  fetchEpisodes(true);
});
epsLoadMore.addEventListener('click', () => { epsState.page++; fetchEpisodes(false); });

const epModal        = $('ep-modal');
const epModalClose   = $('ep-modal-close');
const epModalContent = $('ep-modal-content');

function closeEpisodeModal() {
  epModal.classList.add('hidden');
  document.body.style.overflow = '';
}

epModalClose.addEventListener('click', closeEpisodeModal);
epModal.addEventListener('click', e => { if (e.target === epModal) closeEpisodeModal(); });

async function openEpisodeModal(ep) {
  epModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  const seasonNum = parseInt(ep.episode.slice(1, 3));

  epModalContent.innerHTML = `
    <div class="ep-modal-header">
      <div class="ep-modal-code">${ep.episode}</div>
      <h2 class="ep-modal-name">${ep.name}</h2>
      <div class="ep-modal-meta">
        <span>Сезон ${seasonNum}</span>
        <span class="ep-modal-dot">·</span>
        <span>${ep.air_date}</span>
        <span class="ep-modal-dot">·</span>
        <span>${ep.characters.length} персонажей</span>
      </div>
    </div>
    <div class="ep-chars-grid" id="ep-chars-grid">
      <div class="loading-state">
        <div class="portal-loader">
          <div class="loader-ring"></div><div class="loader-ring"></div><div class="loader-ring"></div>
        </div>
        <p class="loading-text">Собираем команду...</p>
      </div>
    </div>
  `;

  try {
    const ids = ep.characters.map(url => url.split('/').pop());
    const url = ids.length === 1 ? `${API}/character/${ids[0]}` : `${API}/character/${ids.join(',')}`;
    const res = await fetch(url);
    const data = await res.json();
    const chars = Array.isArray(data) ? data : [data];

    const grid = $('ep-chars-grid');
    grid.innerHTML = '';

    chars.forEach((ch, idx) => {
      const status = getStatus(ch.status);
      const card = document.createElement('article');
      card.className = 'char-card ep-char-card';
      card.style.animationDelay = `${idx * 20}ms`;
      card.innerHTML = `
        <div class="char-img-wrap">
          <img class="char-img" src="${ch.image}" alt="${ch.name}" loading="lazy" />
          <div class="char-status-badge ${status.cls}">
            <span class="status-dot"></span>${status.label}
          </div>
        </div>
        <div class="char-body">
          <div class="char-name" title="${ch.name}">${ch.name}</div>
          <div class="char-species">${ch.species}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        closeEpisodeModal();
        openCharModal(ch.id);
      });
      grid.appendChild(card);
    });
  } catch (e) {
    $('ep-chars-grid').innerHTML = '<div class="empty-state"><p class="empty-title">Ошибка загрузки</p></div>';
  }
}

async function navigateToEpisode(epId) {
  const episodesTab = document.querySelector('.nav-tab[data-tab="episodes"]');
  episodesTab.click();

  const tryHighlight = () => {
    const target = epsList.querySelector(`[data-ep-id="${epId}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.add('ep-highlight');
      setTimeout(() => target.classList.remove('ep-highlight'), 2000);
      return true;
    }
    return false;
  };

  if (tryHighlight()) return;

  if (!epsState.loaded) {
    await new Promise(resolve => {
      const check = setInterval(() => {
        if (!epsState.loading) { clearInterval(check); resolve(); }
      }, 100);
    });
  }

  if (!tryHighlight()) {
    epSearch.value = '';
    epsState.query = '';
    epsState.season = '';
    filterSeason.value = '';
    epClear.classList.remove('visible');
    await fetchEpisodes(true);
    tryHighlight();
  }
}
