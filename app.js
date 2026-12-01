const CACHE_KEY = 'kabarnusantara_news_cache';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

const LIVE_RSS_FEEDS = [
  { url: 'https://www.antaranews.com/rss/terkini.xml', category: 'Nasional', source: 'Antara News' },
  { url: 'https://www.antaranews.com/rss/ekonomi.xml', category: 'Ekonomi', source: 'Antara News' },
  { url: 'https://www.antaranews.com/rss/tekno.xml', category: 'Teknologi', source: 'Antara News' },
  { url: 'https://www.antaranews.com/rss/olahraga.xml', category: 'Olahraga', source: 'Antara News' },
  { url: 'https://www.antaranews.com/rss/hiburan.xml', category: 'Hiburan', source: 'Antara News' }
];

let allArticles = [];
let activeCategory = 'Semua';
let searchQuery = '';

function formatTanggalIndo(isoString) {
  return new Date(isoString).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function formatWaktuSingkat(isoString) {
  return new Date(isoString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function initHeaderDate() {
  document.getElementById('current-date').textContent = formatTanggalIndo(new Date().toISOString());
  document.getElementById('year-now').textContent = new Date().getFullYear();
}

function initTheme() {
  const btn = document.getElementById('theme-toggle');
  if (localStorage.getItem('wp_theme') === 'dark') {
    document.body.classList.add('dark');
    btn.textContent = '☀️ Terang';
  }
  btn.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('wp_theme', isDark ? 'dark' : 'light');
    btn.textContent = isDark ? '☀️ Terang' : '🌙 Gelap';
  });
}

async function fetchLiveFromRss() {
  const btn = document.getElementById('refresh-btn');
  btn.textContent = '↻ Memuat...';
  btn.disabled = true;

  try {
    const results = await Promise.all(
      LIVE_RSS_FEEDS.map(async (feed) => {
        const api = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;
        const res = await fetch(api);
        if (!res.ok) return [];
        const data = await res.json();
        if (data.status !== 'ok' || !data.items) return [];
        return data.items.slice(0, 6).map((item) => ({
          id: btoa(item.link).slice(0, 16),
          title: item.title,
          link: item.link,
          pubDate: new Date(item.pubDate).toISOString(),
          excerpt: (item.description || '').replace(/<[^>]*>/g, '').slice(0, 165) + '...',
          image: item.enclosure?.link || item.thumbnail || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&q=80',
          category: feed.category,
          source: feed.source
        }));
      })
    );

    const merged = results.flat().sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
    if (merged.length > 0) {
      allArticles = merged;
      const payload = { lastUpdated: new Date().toISOString(), articles: merged };
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      updateSyncStatus(payload.lastUpdated);
      renderAll();
    }
  } catch (err) {
    console.warn('Gagal update live RSS, menggunakan data lokal:', err);
  } finally {
    btn.textContent = '↻ Perbarui';
    btn.disabled = false;
  }
}

async function loadNews() {
  const cachedRaw = localStorage.getItem(CACHE_KEY);
  if (cachedRaw) {
    try {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - new Date(cached.lastUpdated).getTime() < CACHE_TTL_MS && cached.articles?.length) {
        allArticles = cached.articles;
        updateSyncStatus(cached.lastUpdated);
        renderAll();
        return;
      }
    } catch {}
  }

  try {
    const res = await fetch('data/news.json');
    if (res.ok) {
      const data = await res.json();
      allArticles = data.articles || [];
      updateSyncStatus(data.lastUpdated);
      renderAll();
      return;
    }
  } catch (err) {
    console.warn('Gagal memuat data/news.json, mencoba live RSS...');
  }

  await fetchLiveFromRss();
}

function updateSyncStatus(isoTime) {
  if (!isoTime) return;
  const formatted = formatWaktuSingkat(isoTime);
  document.getElementById('sync-status').textContent = `Terakhir sinkronisasi: ${formatted}`;
  document.getElementById('last-updated-badge').textContent = `Update: ${formatted}`;
}

function getFilteredArticles() {
  return allArticles.filter((art) => {
    const matchCat = activeCategory === 'Semua' || art.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchSearch = !q || art.title.toLowerCase().includes(q) || art.excerpt.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });
}

function openModal(articleId) {
  const art = allArticles.find((a) => a.id === articleId);
  if (!art) return;
  document.getElementById('modal-img').src = art.image;
  document.getElementById('modal-cat').textContent = art.category;
  document.getElementById('modal-title').textContent = art.title;
  document.getElementById('modal-meta').textContent = `${art.source} • ${formatWaktuSingkat(art.pubDate)}`;
  document.getElementById('modal-excerpt').textContent = art.excerpt;
  document.getElementById('modal-link').href = art.link;
  document.getElementById('article-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('article-modal').classList.remove('open');
}

function renderHero() {
  const heroEl = document.getElementById('hero-section');
  if (!allArticles.length) {
    heroEl.innerHTML = '';
    return;
  }

  const main = allArticles[0];
  const sides = allArticles.slice(1, 4);

  heroEl.innerHTML = `
    <a href="${main.link}" target="_blank" rel="noopener" class="hero-main">
      <img src="${main.image}" alt="${main.title}" loading="lazy" />
      <div class="hero-overlay">
        <span class="cat-badge">${main.category}</span>
        <h2>${main.title}</h2>
        <p class="news-meta" style="color:#e2e8f0;">${main.source} • ${formatWaktuSingkat(main.pubDate)}</p>
      </div>
    </a>
    <div class="hero-side">
      ${sides.map((item) => `
        <a href="${item.link}" target="_blank" rel="noopener" class="hero-side-card">
          <img src="${item.image}" alt="${item.title}" loading="lazy" />
          <div>
            <span class="cat-badge" style="margin-bottom:4px;">${item.category}</span>
            <h3>${item.title}</h3>
          </div>
        </a>
      `).join('')}
    </div>
  `;
}

function renderNewsGrid() {
  const grid = document.getElementById('news-grid');
  const filtered = getFilteredArticles();

  document.getElementById('section-heading').textContent =
    activeCategory === 'Semua' ? 'Berita Terbaru' : `Rubrik: ${activeCategory}`;
  document.getElementById('article-count').textContent = `${filtered.length} artikel`;

  if (!filtered.length) {
    grid.innerHTML = '<div class="loading-state">Tidak ada berita yang cocok dengan pencarian Anda.</div>';
    return;
  }

  grid.innerHTML = filtered.map((art) => `
    <article class="news-card" onclick="openModal('${art.id}')">
      <img class="news-thumb" src="${art.image}" alt="${art.title}" loading="lazy" />
      <div class="news-body">
        <span class="cat-badge">${art.category}</span>
        <h3 class="news-title">${art.title}</h3>
        <div class="news-meta">${art.source} • ${formatWaktuSingkat(art.pubDate)}</div>
        <p class="news-excerpt">${art.excerpt}</p>
        <span class="read-more">Baca Ringkasan →</span>
      </div>
    </article>
  `).join('');
}

function renderSidebar() {
  const popList = document.getElementById('popular-list');
  popList.innerHTML = allArticles.slice(0, 5).map((art) => `
    <li>
      <a href="${art.link}" target="_blank" rel="noopener">${art.title}</a>
    </li>
  `).join('');

  const counts = {};
  allArticles.forEach((a) => {
    counts[a.category] = (counts[a.category] || 0) + 1;
  });

  const catList = document.getElementById('sidebar-categories');
  catList.innerHTML = Object.entries(counts).map(([cat, count]) => `
    <li>
      <button onclick="filterCategory('${cat}')">
        <span>${cat}</span>
        <span>${count}</span>
      </button>
    </li>
  `).join('');
}

function renderBreaking() {
  if (!allArticles.length) return;
  const headlines = allArticles.slice(0, 5).map((a) => a.title).join('  •  ');
  document.getElementById('breaking-text').textContent = headlines;
}

function renderAll() {
  renderBreaking();
  renderHero();
  renderNewsGrid();
  renderSidebar();
}

window.filterCategory = function (cat) {
  activeCategory = cat;
  document.querySelectorAll('.nav-link').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.category === cat);
  });
  renderNewsGrid();
};

window.openModal = openModal;

document.addEventListener('DOMContentLoaded', () => {
  initHeaderDate();
  initTheme();
  loadNews();

  document.querySelectorAll('.nav-link').forEach((btn) => {
    btn.addEventListener('click', () => filterCategory(btn.dataset.category));
  });

  document.getElementById('search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderNewsGrid();
  });

  document.getElementById('refresh-btn').addEventListener('click', fetchLiveFromRss);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('article-modal').addEventListener('click', (e) => {
    if (e.target.id === 'article-modal') closeModal();
  });
});
