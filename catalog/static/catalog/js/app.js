import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';

const TRAY_TOKEN_KEY = 'dev_cafe_tray_token';
const OS_PREF_KEY = 'dev_cafe_os_pref';
const DEVICE_ID_KEY = 'dev_cafe_device_id';
const SESSION_PING_KEY = 'dev_cafe_visit_pinged';

function getOrCreateTrayToken() {
  let token = '';
  try {
    token = window.localStorage.getItem(TRAY_TOKEN_KEY) || '';
  } catch {
    token = '';
  }
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(token)) {
    token = 'cafe_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    try {
      window.localStorage.setItem(TRAY_TOKEN_KEY, token);
    } catch {
      // Ignore storage restrictions
    }
  }
  return token;
}

function getOrCreateDeviceId() {
  let deviceId = '';
  try {
    deviceId = window.localStorage.getItem(DEVICE_ID_KEY) || '';
  } catch {
    deviceId = '';
  }
  if (!/^[a-zA-Z0-9_-]{12,64}$/.test(deviceId)) {
    const rand =
      window.crypto && typeof window.crypto.randomUUID === 'function'
        ? window.crypto.randomUUID().replace(/-/g, '')
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
    deviceId = `dev_${rand}`.slice(0, 48);
    try {
      window.localStorage.setItem(DEVICE_ID_KEY, deviceId);
    } catch {
      // Ignore storage restrictions
    }
  }
  return deviceId;
}

function detectDefaultOs() {
  try {
    const saved = window.localStorage.getItem(OS_PREF_KEY);
    if (saved === 'macos' || saved === 'windows' || saved === 'linux') {
      return saved;
    }
  } catch {
    // Ignore storage error
  }
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux') && !ua.includes('android')) return 'linux';
  return 'macos';
}

const trayToken = getOrCreateTrayToken();
const deviceId = getOrCreateDeviceId();
let activeOs = detectDefaultOs();
let trayItems = [];

// Firebase Auth state
let firebaseAuth = null;
let googleProvider = null;
let currentUser = null;
let isOwner = false;
let authReady = false;
let ownerVisitorStats = null;

  async function apiRequest(url, method = 'GET', body = null) {
    const options = {
      method,
      headers: {
        'X-Tray-Token': trayToken,
      },
    };
    if (body !== null) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error('Request failed');
    }
    return response.json();
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function osDisplayName(osKey) {
    if (osKey === 'windows') return 'Windows';
    if (osKey === 'linux') return 'Linux';
    return 'macOS';
  }

  function getItemBySlug(slug) {
    return trayItems.find((item) => item.slug === slug) || null;
  }

  function syncUiWithTray() {
    const countLabel = document.getElementById('tray-count-label');
    if (countLabel) {
      countLabel.textContent = trayItems.length > 0 ? ` (${trayItems.length})` : '';
    }

    document.querySelectorAll('[data-save-toggle]').forEach((btn) => {
      const slug = btn.getAttribute('data-save-toggle');
      const saved = Boolean(getItemBySlug(slug));
      btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      btn.classList.toggle('is-saved', saved);
      if (btn.classList.contains('btn-outline')) {
        btn.textContent = saved ? 'Saved in Tray' : 'Save to Tray';
      }
    });

    document.querySelectorAll('[data-status-for]').forEach((el) => {
      const slug = el.getAttribute('data-status-for');
      const item = getItemBySlug(slug);
      if (item && item.verified) {
        el.textContent = '✓ Verified';
        el.classList.add('is-verified');
      } else {
        el.textContent = osDisplayName(activeOs);
        el.classList.remove('is-verified');
      }
    });

    document.querySelectorAll('[data-path-tool]').forEach((link) => {
      const slug = link.getAttribute('data-path-tool');
      const item = getItemBySlug(slug);
      link.classList.toggle('is-verified', Boolean(item && item.verified));
    });

    document.querySelectorAll('[data-path-progress]').forEach((el) => {
      const slugs = (el.getAttribute('data-path-progress') || '').split(',').filter(Boolean);
      const verifiedCount = slugs.filter((s) => {
        const item = getItemBySlug(s);
        return Boolean(item && item.verified);
      }).length;
      el.textContent = `${verifiedCount} of ${slugs.length} verified`;
    });

    document.querySelectorAll('[data-step-toggle]').forEach((btn) => {
      const slug = btn.getAttribute('data-step-toggle');
      const step = btn.getAttribute('data-step-name');
      const item = getItemBySlug(slug);
      const checked = Boolean(item && item[step]);
      btn.classList.toggle('is-checked', checked);
      btn.setAttribute('aria-pressed', checked ? 'true' : 'false');
    });

    renderTrayDrawer();
  }

  function renderTrayDrawer() {
    const container = document.getElementById('tray-items-container');
    const subtitle = document.getElementById('tray-progress-subtitle');
    const footer = document.getElementById('tray-footer');
    if (!container || !subtitle || !footer) return;

    if (trayItems.length === 0) {
      subtitle.textContent = 'Save tools to track your setup';
      footer.hidden = true;
      container.innerHTML = `
        <div class="tray-empty-card">
          <h3 class="empty-title">Your Order Tray is empty</h3>
          <p class="empty-copy">
            Save tools from the menu or load the Classic 4 starter set.
          </p>
          <button type="button" id="load-classic-quartet-btn" class="btn-primary">
            Load Classic 4 (Py, Rb, Gt, Vs)
          </button>
        </div>
      `;
      const loadBtn = document.getElementById('load-classic-quartet-btn');
      if (loadBtn) {
        loadBtn.addEventListener('click', () => addBatchToTray(['python', 'ruby', 'git', 'vscode']));
      }
      return;
    }

    const verifiedCount = trayItems.filter((item) => item.verified).length;
    subtitle.textContent = `${verifiedCount} of ${trayItems.length} verified`;
    footer.hidden = false;

    container.innerHTML = trayItems
      .map((item) => {
        const osGuide = item.os_guides && item.os_guides[activeOs];
        const verifyCmd = osGuide ? osGuide.verify_command : item.verify_command;
        return `
          <div class="tray-item-card">
            <div class="tray-item-top">
              <div class="tray-item-id">
                <div class="tool-monogram tray-monogram" style="background-color: ${escapeHtml(item.accent_color)};" aria-hidden="true">
                  ${escapeHtml(item.monogram)}
                </div>
                <div style="min-width: 0;">
                  <a href="/tools/${encodeURIComponent(item.slug)}/?os=${encodeURIComponent(activeOs)}" class="tray-item-name">
                    ${escapeHtml(item.name)}
                  </a>
                  <code class="tray-item-cmd">${escapeHtml(verifyCmd)}</code>
                </div>
              </div>
              <button
                type="button"
                class="icon-btn"
                data-tray-remove="${escapeHtml(item.slug)}"
                aria-label="Remove ${escapeHtml(item.name)} from tray"
              >
                ✕
              </button>
            </div>
            <div class="tray-steps-row">
              <button type="button" class="tray-mini-step ${item.installed ? 'is-checked' : ''}" data-tray-step="${escapeHtml(item.slug)}" data-step="installed">
                ${item.installed ? '✓ ' : ''}Installed
              </button>
              <button type="button" class="tray-mini-step ${item.learned ? 'is-checked' : ''}" data-tray-step="${escapeHtml(item.slug)}" data-step="learned">
                ${item.learned ? '✓ ' : ''}Docs
              </button>
              <button type="button" class="tray-mini-step ${item.verified ? 'is-checked' : ''}" data-tray-step="${escapeHtml(item.slug)}" data-step="verified">
                ${item.verified ? '✓ ' : ''}Verified
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    container.querySelectorAll('[data-tray-remove]').forEach((btn) => {
      btn.addEventListener('click', () => toggleSaveTool(btn.getAttribute('data-tray-remove')));
    });
    container.querySelectorAll('[data-tray-step]').forEach((btn) => {
      btn.addEventListener('click', () =>
        toggleToolStep(btn.getAttribute('data-tray-step'), btn.getAttribute('data-step'))
      );
    });
  }

  async function refreshTray() {
    try {
      const data = await apiRequest('/api/tray/');
      trayItems = Array.isArray(data.items) ? data.items : [];
      syncUiWithTray();
    } catch {
      syncUiWithTray();
    }
  }

  async function toggleSaveTool(slug) {
    if (!slug) return;
    try {
      const data = await apiRequest('/api/tray/toggle/', 'POST', { slug });
      trayItems = Array.isArray(data.items) ? data.items : [];
      syncUiWithTray();
    } catch {
      // Ignore transient network errors
    }
  }

  async function toggleToolStep(slug, step) {
    if (!slug || !step) return;
    try {
      const data = await apiRequest('/api/tray/step/', 'POST', { slug, step });
      trayItems = Array.isArray(data.items) ? data.items : [];
      syncUiWithTray();
    } catch {
      // Ignore transient network errors
    }
  }

  async function addBatchToTray(slugs) {
    try {
      const data = await apiRequest('/api/tray/batch/', 'POST', { slugs });
      trayItems = Array.isArray(data.items) ? data.items : [];
      syncUiWithTray();
    } catch {
      // Ignore transient network errors
    }
  }

  async function clearTray() {
    try {
      const data = await apiRequest('/api/tray/clear/', 'POST', {});
      trayItems = Array.isArray(data.items) ? data.items : [];
      syncUiWithTray();
    } catch {
      // Ignore transient network errors
    }
  }

  // Mobile menu toggle
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (mobileMenuToggle && mobileNav) {
    mobileMenuToggle.addEventListener('click', () => {
      const expanded = mobileMenuToggle.getAttribute('aria-expanded') === 'true';
      mobileMenuToggle.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      mobileNav.hidden = expanded;
    });
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenuToggle.setAttribute('aria-expanded', 'false');
        mobileNav.hidden = true;
      });
    });
  }

  // Order Tray Drawer controls
  const trayBackdrop = document.getElementById('setup-tray-backdrop');
  const openTrayBtn = document.getElementById('open-tray-btn');
  const closeTrayBtn = document.getElementById('close-tray-btn');
  const clearTrayBtn = document.getElementById('clear-tray-btn');
  const copyMarkdownBtn = document.getElementById('copy-markdown-btn');

  function openTrayDrawer() {
    if (trayBackdrop) trayBackdrop.hidden = false;
  }

  function closeTrayDrawer() {
    if (trayBackdrop) trayBackdrop.hidden = true;
  }

  if (openTrayBtn) openTrayBtn.addEventListener('click', openTrayDrawer);
  if (closeTrayBtn) closeTrayBtn.addEventListener('click', closeTrayDrawer);
  if (trayBackdrop) {
    trayBackdrop.addEventListener('click', (e) => {
      if (e.target === trayBackdrop) closeTrayDrawer();
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && trayBackdrop && !trayBackdrop.hidden) {
      closeTrayDrawer();
    }
  });
  if (clearTrayBtn) clearTrayBtn.addEventListener('click', clearTray);
  if (copyMarkdownBtn) {
    copyMarkdownBtn.addEventListener('click', async () => {
      const lines = [
        `# Developer Café Checklist (${osDisplayName(activeOs)})`,
        '',
        ...trayItems.map((item) => {
          const mark = item.verified ? 'x' : ' ';
          const osGuide = item.os_guides && item.os_guides[activeOs];
          const cmd = osGuide ? osGuide.verify_command : item.verify_command;
          return `- [${mark}] **${item.name}** — ${item.download_url} | \`${cmd}\``;
        }),
      ];
      try {
        await navigator.clipboard.writeText(lines.join('\n'));
        copyMarkdownBtn.textContent = 'Copied!';
        window.setTimeout(() => {
          copyMarkdownBtn.textContent = 'Copy Checklist';
        }, 1800);
      } catch {
        // Ignore clipboard permissions
      }
    });
  }

  // Catalog & Hero Search Sync
  const heroSearchInput = document.getElementById('hero-search-input');
  const searchInput = document.getElementById('catalog-search-input');
  const clearSearchBtn = document.getElementById('clear-search-btn');
  const originCliToggle = document.getElementById('origin-cli-toggle');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const emptyResetBtn = document.getElementById('empty-reset-btn');
  const catalogGrid = document.getElementById('catalog-grid');
  const emptyState = document.getElementById('catalog-empty-state');
  const emptyStateTitle = document.getElementById('empty-state-title');
  const emptyStateCopy = document.getElementById('empty-state-copy');
  const requestToolBtn = document.getElementById('request-tool-btn');
  const requestAuthHint = document.getElementById('request-auth-hint');
  const requestFeedbackMsg = document.getElementById('request-feedback-msg');
  const inlineRequestBtn = document.getElementById('inline-request-btn');
  const inlineRequestName = document.getElementById('inline-request-name');
  const inlineRequestStatus = document.getElementById('inline-request-status');
  const countLabel = document.getElementById('catalog-count-label');
  const filterForm = document.getElementById('catalog-filter-form');
  const heroBrowseBtn = document.getElementById('hero-browse-btn');
  const headerAuthBtn = document.getElementById('header-auth-btn');
  const footerAuthBtn = document.getElementById('footer-auth-btn');

  if (heroSearchInput && searchInput) {
    heroSearchInput.addEventListener('input', () => {
      searchInput.value = heroSearchInput.value;
      applyCatalogFilters();
    });
    heroSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const catalogEl = document.getElementById('catalog');
        if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  if (heroBrowseBtn && searchInput) {
    heroBrowseBtn.addEventListener('click', () => {
      if (heroSearchInput && heroSearchInput.value) {
        searchInput.value = heroSearchInput.value;
        applyCatalogFilters();
      }
    });
  }

  if (filterForm) {
    filterForm.addEventListener('submit', (e) => e.preventDefault());
  }

  let selectedCategory = 'All';
  let onlyOriginCli = originCliToggle ? originCliToggle.getAttribute('aria-pressed') === 'true' : false;
  const requestStatusCache = new Map();
  let checkDebounceTimer = null;
  let lastFeedbackKey = '';

  const activeCatBtn = document.querySelector('.cat-btn.is-active');
  if (activeCatBtn) {
    selectedCategory = activeCatBtn.getAttribute('data-category-select') || 'All';
  }

  function safeHttpUrl(url) {
    try {
      const parsed = new URL(String(url || '').trim(), window.location.origin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      // Invalid URL
    }
    return '#';
  }

  function scheduleRequestStatusCheck(rawQuery) {
    const key = rawQuery.trim().toLowerCase();
    if (key.length < 2 || requestStatusCache.has(key)) return;

    if (checkDebounceTimer) {
      window.clearTimeout(checkDebounceTimer);
    }
    checkDebounceTimer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/requests/check/?q=${encodeURIComponent(rawQuery.trim())}`);
        if (!res.ok) return;
        const data = await res.json();
        requestStatusCache.set(key, data);
        applyCatalogFilters();
      } catch {
        // Ignore transient network errors
      }
    }, 140);
  }

  function applyCatalogFilters() {
    if (!catalogGrid) return;
    const cards = Array.from(catalogGrid.querySelectorAll('.tool-card'));
    const rawQuery = (searchInput ? searchInput.value : '').trim();
    const q = rawQuery.toLowerCase();
    let visible = 0;
    let exactMatchVisible = false;
    let exactMatchAnyCard = null;

    cards.forEach((card) => {
      const cat = card.getAttribute('data-tool-category') || '';
      const isOrigin = card.getAttribute('data-tool-origin') === 'true';
      const searchCorpus = card.getAttribute('data-tool-search') || '';
      const toolName = (card.getAttribute('data-tool-name') || '').trim().toLowerCase();
      const toolSlug = (card.getAttribute('data-tool-slug') || '').trim().toLowerCase();

      if (q && (toolName === q || toolSlug === q)) {
        exactMatchAnyCard = card;
      }

      const matchesCategory = selectedCategory === 'All' || cat === selectedCategory;
      const matchesOrigin = !onlyOriginCli || isOrigin;
      const matchesQuery = !q || searchCorpus.includes(q);

      const show = matchesCategory && matchesOrigin && matchesQuery;
      card.hidden = !show;
      if (show) {
        visible += 1;
        if (q && (toolName === q || toolSlug === q)) {
          exactMatchVisible = true;
        }
      }
    });

    if (clearSearchBtn) clearSearchBtn.hidden = !q;
    if (emptyState) emptyState.hidden = visible > 0;
    if (countLabel) {
      countLabel.textContent = `${visible} of ${cards.length} tools`;
    }
    if (resetFiltersBtn) {
      resetFiltersBtn.hidden = !(q || selectedCategory !== 'All' || onlyOriginCli);
    }

    // Clear feedback banner when switching to a different search query
    if (requestFeedbackMsg && q !== lastFeedbackKey) {
      requestFeedbackMsg.hidden = true;
      requestFeedbackMsg.classList.remove('is-error');
    }

    if (q.length < 2 || exactMatchAnyCard) {
      if (inlineRequestBtn) inlineRequestBtn.hidden = true;
      if (inlineRequestStatus) inlineRequestStatus.hidden = true;
      if (requestToolBtn) requestToolBtn.hidden = true;
      if (requestAuthHint) requestAuthHint.hidden = true;

      if (emptyStateTitle && emptyStateCopy) {
        if (exactMatchAnyCard && visible === 0) {
          const matchedTitle =
            exactMatchAnyCard.querySelector('.tool-name a')?.textContent?.trim() || rawQuery;
          emptyStateTitle.textContent = `${matchedTitle} is already on the menu`;
          emptyStateCopy.textContent = 'Click Show All to view it outside the current category filter.';
          emptyStateCopy.hidden = false;
        } else {
          emptyStateTitle.textContent = 'No tools match that filter';
          emptyStateCopy.hidden = true;
        }
      }
      return;
    }

    const cached = requestStatusCache.get(q);
    if (!cached) {
      if (inlineRequestBtn) inlineRequestBtn.hidden = true;
      if (inlineRequestStatus) inlineRequestStatus.hidden = true;
      if (requestToolBtn) requestToolBtn.hidden = true;
      if (requestAuthHint) requestAuthHint.hidden = true;
      if (emptyStateTitle && emptyStateCopy) {
        emptyStateTitle.textContent = `No tools match "${rawQuery}"`;
        emptyStateCopy.textContent = 'Checking menu and request status...';
        emptyStateCopy.hidden = false;
      }
      scheduleRequestStatusCheck(rawQuery);
      return;
    }

    const state = cached.state || 'requestable';
    if (state === 'available') {
      if (inlineRequestBtn) inlineRequestBtn.hidden = true;
      if (inlineRequestStatus) inlineRequestStatus.hidden = true;
      if (requestToolBtn) requestToolBtn.hidden = true;
      if (requestAuthHint) requestAuthHint.hidden = true;
      if (emptyStateTitle && emptyStateCopy) {
        const toolName = cached.tool?.name || rawQuery;
        emptyStateTitle.textContent = `${toolName} is already on the menu`;
        emptyStateCopy.textContent = cached.message || 'Click Show All to view it.';
        emptyStateCopy.hidden = false;
      }
      return;
    }

    if (state === 'pending' || state === 'denied') {
      if (inlineRequestBtn) inlineRequestBtn.hidden = true;
      if (requestToolBtn) requestToolBtn.hidden = true;
      if (requestAuthHint) requestAuthHint.hidden = true;

      if (inlineRequestStatus) {
        inlineRequestStatus.hidden = visible === 0;
        inlineRequestStatus.textContent =
          state === 'pending'
            ? `"${rawQuery}" already requested (pending review)`
            : `"${rawQuery}" already requested & denied`;
      }
      if (emptyStateTitle && emptyStateCopy) {
        emptyStateTitle.textContent = `No tools match "${rawQuery}"`;
        emptyStateCopy.textContent =
          cached.message ||
          (state === 'pending'
            ? `"${rawQuery}" was already requested and is waiting for owner review.`
            : `"${rawQuery}" was already requested, reviewed, and denied.`);
        emptyStateCopy.hidden = false;
      }
      return;
    }

    // State is 'requestable'
    if (inlineRequestStatus) inlineRequestStatus.hidden = true;
    if (inlineRequestBtn && inlineRequestName) {
      inlineRequestBtn.hidden = !(visible > 0 && !exactMatchVisible);
      inlineRequestName.textContent = rawQuery;
      inlineRequestBtn.textContent = currentUser
        ? `Not seeing "${rawQuery}"? Request it →`
        : `Not seeing "${rawQuery}"? Sign in to request →`;
      inlineRequestBtn.disabled = false;
    }

    if (emptyStateTitle && emptyStateCopy && requestToolBtn) {
      emptyStateTitle.textContent = `No tools match "${rawQuery}"`;
      emptyStateCopy.textContent = currentUser
        ? 'Not on the menu yet. Submit one request for owner review.'
        : 'Not on the menu yet. Sign in with Google to request it once.';
      emptyStateCopy.hidden = false;
      requestToolBtn.hidden = false;
      requestToolBtn.disabled = false;
      requestToolBtn.textContent = currentUser
        ? `Request "${rawQuery}" for Menu`
        : `Sign in with Google to Request "${rawQuery}"`;
    }

    if (requestAuthHint) {
      if (currentUser) {
        const display = currentUser.displayName
          ? `${currentUser.displayName} (${currentUser.email || ''})`
          : currentUser.email || 'Signed in';
        requestAuthHint.textContent = `Requesting as ${display}`;
      } else {
        requestAuthHint.textContent =
          'Browsing is open to everyone — sign in once to submit a tool request.';
      }
      requestAuthHint.hidden = false;
    }
  }

  function resetCatalogFilters() {
    if (searchInput) searchInput.value = '';
    if (heroSearchInput) heroSearchInput.value = '';
    selectedCategory = 'All';
    onlyOriginCli = false;
    lastFeedbackKey = '';
    if (originCliToggle) {
      originCliToggle.classList.remove('is-active');
      originCliToggle.setAttribute('aria-pressed', 'false');
    }
    document.querySelectorAll('[data-category-select]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-category-select') === 'All');
    });
    if (requestFeedbackMsg) requestFeedbackMsg.hidden = true;
    applyCatalogFilters();
  }

  function updatePendingCountBadge(count) {
    const label = isOwner && count > 0 ? ` (${count})` : '';
    const desktopBadge = document.getElementById('nav-pending-count');
    if (desktopBadge) desktopBadge.textContent = label;
    document.querySelectorAll('.nav-pending-mirror').forEach((el) => {
      el.textContent = label;
    });
  }

  function syncAuthUi() {
    document.querySelectorAll('[data-owner-only]').forEach((el) => {
      el.hidden = !isOwner;
    });

    if (headerAuthBtn) {
      if (currentUser) {
        const firstName = (currentUser.displayName || currentUser.email || 'Account').split(/[\s@]/)[0];
        headerAuthBtn.textContent = `${firstName} · Sign Out`;
        headerAuthBtn.title = `Signed in as ${currentUser.email || ''}`;
      } else {
        headerAuthBtn.textContent = 'Sign In';
        headerAuthBtn.title = 'Sign in with Google';
      }
    }

    if (footerAuthBtn) {
      if (currentUser) {
        footerAuthBtn.textContent = `Signed in as ${currentUser.email || 'Account'} · Sign Out`;
      } else {
        footerAuthBtn.textContent = 'Sign In';
      }
    }

    if (!isOwner && reviewBackdrop && !reviewBackdrop.hidden) {
      closeReviewDrawer();
    }

    applyCatalogFilters();
  }

  async function signInWithGoogle() {
    if (!firebaseAuth || !googleProvider) {
      throw new Error('Sign-in is still loading. Please try again in a moment.');
    }
    const result = await signInWithPopup(firebaseAuth, googleProvider);
    currentUser = result.user;
    await syncSessionWithServer(currentUser);
    return currentUser;
  }

  async function signOutCurrentUser() {
    if (!firebaseAuth) return;
    await signOut(firebaseAuth);
    currentUser = null;
    isOwner = false;
    updatePendingCountBadge(0);
    syncAuthUi();
  }

  async function syncSessionWithServer(user) {
    if (!user) {
      isOwner = false;
      updatePendingCountBadge(0);
      syncAuthUi();
      return;
    }
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/auth/session/', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json();
      isOwner = Boolean(data.authenticated && data.is_owner);
      updatePendingCountBadge(isOwner ? Number(data.pending_count || 0) : 0);
    } catch {
      isOwner = false;
      updatePendingCountBadge(0);
    }
    syncAuthUi();
  }

  async function initFirebaseAuth() {
    try {
      const cfg = await fetch('/firebase-applet-config.json').then((r) => r.json());
      if (!cfg || !cfg.apiKey || cfg.projectId === 'remixed-project-id') {
        authReady = true;
        syncAuthUi();
        return;
      }
      const app = initializeApp(cfg);
      firebaseAuth = getAuth(app);
      googleProvider = new GoogleAuthProvider();
      onAuthStateChanged(firebaseAuth, async (user) => {
        currentUser = user;
        authReady = true;
        await syncSessionWithServer(user);
      });
    } catch {
      authReady = true;
      syncAuthUi();
    }
  }

  async function pingUniqueVisitor() {
    const visitorCountEl = document.getElementById('visitor-count-text');
    let alreadyPinged = false;
    try {
      alreadyPinged = window.sessionStorage.getItem(SESSION_PING_KEY) === '1';
    } catch {
      alreadyPinged = false;
    }

    try {
      if (!alreadyPinged) {
        const res = await fetch('/api/visitors/ping/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Device-Id': deviceId,
          },
          body: JSON.stringify({ device_id: deviceId }),
        });
        if (res.ok) {
          const data = await res.json();
          if (visitorCountEl && typeof data.unique_visitors === 'number') {
            visitorCountEl.textContent = String(data.unique_visitors);
          }
          try {
            window.sessionStorage.setItem(SESSION_PING_KEY, '1');
          } catch {
            // Ignore storage restriction
          }
        }
      }
    } catch {
      // Ignore transient network errors
    }
  }

  if (headerAuthBtn) {
    headerAuthBtn.addEventListener('click', async () => {
      if (currentUser) {
        await signOutCurrentUser();
      } else {
        try {
          await signInWithGoogle();
        } catch (error) {
          console.error("Google sign-in failed:", error.code, error.message);
        }
      }
    });
  }

  if (footerAuthBtn) {
    footerAuthBtn.addEventListener('click', async () => {
      if (currentUser) {
        await signOutCurrentUser();
      } else {
        try {
          await signInWithGoogle();
        } catch (error) {
          console.error("Google sign-in failed:", error.code, error.message);
        }
      }
    });
  }

  async function submitToolRequest(rawName, triggerBtn) {
    const queryName = String(rawName || '').trim();
    const key = queryName.toLowerCase();
    if (queryName.length < 2) return;

    if (triggerBtn) triggerBtn.disabled = true;
    try {
      let activeUser = currentUser;
      if (!activeUser) {
        try {
          activeUser = await signInWithGoogle();
        } catch {
          throw new Error('Please sign in with Google to submit a tool request.');
        }
      }
      if (!activeUser) {
        throw new Error('Please sign in with Google to submit a tool request.');
      }

      const idToken = await activeUser.getIdToken();
      const res = await fetch('/api/requests/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ query_name: queryName }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit request.');
      }

      lastFeedbackKey = key;
      requestStatusCache.set(key, data);

      if (isOwner) {
        await syncSessionWithServer(activeUser);
      }

      if (requestFeedbackMsg) {
        requestFeedbackMsg.textContent = data.message || 'Request submitted for review.';
        requestFeedbackMsg.classList.remove('is-error');
        requestFeedbackMsg.hidden = false;
      }
      applyCatalogFilters();

      if (isOwner && reviewBackdrop && !reviewBackdrop.hidden) {
        loadOwnerRequests();
      }
    } catch (err) {
      if (triggerBtn) triggerBtn.disabled = false;
      if (requestFeedbackMsg) {
        requestFeedbackMsg.textContent = err instanceof Error ? err.message : 'Request failed.';
        requestFeedbackMsg.classList.add('is-error');
        requestFeedbackMsg.hidden = false;
      }
    }
  }

  if (requestToolBtn) {
    requestToolBtn.addEventListener('click', () => {
      const q = searchInput ? searchInput.value : '';
      submitToolRequest(q, requestToolBtn);
    });
  }
  if (inlineRequestBtn) {
    inlineRequestBtn.addEventListener('click', () => {
      const q = searchInput ? searchInput.value : '';
      submitToolRequest(q, inlineRequestBtn);
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      if (heroSearchInput) heroSearchInput.value = searchInput.value;
      applyCatalogFilters();
    });
  }
  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (heroSearchInput) heroSearchInput.value = '';
      applyCatalogFilters();
      if (searchInput) searchInput.focus();
    });
  }
  if (originCliToggle) {
    originCliToggle.addEventListener('click', () => {
      onlyOriginCli = !onlyOriginCli;
      originCliToggle.classList.toggle('is-active', onlyOriginCli);
      originCliToggle.setAttribute('aria-pressed', onlyOriginCli ? 'true' : 'false');
      applyCatalogFilters();
    });
  }
  document.querySelectorAll('[data-category-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCategory = btn.getAttribute('data-category-select') || 'All';
      document.querySelectorAll('[data-category-select]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      applyCatalogFilters();
    });
  });
  if (resetFiltersBtn) resetFiltersBtn.addEventListener('click', resetCatalogFilters);
  if (emptyResetBtn) emptyResetBtn.addEventListener('click', resetCatalogFilters);

  function bindCardInteractions(rootEl) {
    rootEl.querySelectorAll('[data-copy-verify]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cmdEl = btn.querySelector('.verify-cmd-text');
        if (!cmdEl) return;
        const original = cmdEl.textContent || '';
        try {
          await navigator.clipboard.writeText(original);
          cmdEl.textContent = 'Copied!';
          window.setTimeout(() => {
            cmdEl.textContent = original;
          }, 1400);
        } catch {
          // Ignore clipboard errors
        }
      });
    });

    rootEl.querySelectorAll('[data-save-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => toggleSaveTool(btn.getAttribute('data-save-toggle')));
    });
  }

  function insertToolCardIntoMenu(tool) {
    if (!catalogGrid || !tool || !tool.slug) return;
    if (catalogGrid.querySelector(`[data-tool-slug="${CSS.escape(tool.slug)}"]`)) {
      return;
    }

    const article = document.createElement('article');
    article.className = 'tool-card';
    article.setAttribute('data-tool-slug', tool.slug);
    article.setAttribute('data-tool-name', String(tool.name || '').toLowerCase());
    article.setAttribute('data-tool-category', String(tool.category || ''));
    article.setAttribute('data-tool-origin', tool.origin_cli ? 'true' : 'false');
    article.setAttribute(
      'data-tool-search',
      `${tool.name} ${tool.category} ${tool.tagline} ${tool.verify_command}`.toLowerCase()
    );
    article.setAttribute('data-verify-macos', tool.macos_verify || tool.verify_command);
    article.setAttribute('data-verify-windows', tool.windows_verify || tool.verify_command);
    article.setAttribute('data-verify-linux', tool.linux_verify || tool.verify_command);

    const activeVerify =
      activeOs === 'windows'
        ? tool.windows_verify || tool.verify_command
        : activeOs === 'linux'
        ? tool.linux_verify || tool.verify_command
        : tool.macos_verify || tool.verify_command;

    const accent = /^#[0-9a-fA-F]{6}$/.test(String(tool.accent_color || ''))
      ? tool.accent_color
      : '#5B3420';
    const detailBase = `/tools/${encodeURIComponent(tool.slug)}/`;

    article.innerHTML = `
      <div>
        <div class="tool-header-row">
          <div class="tool-identity">
            <div class="tool-monogram" style="background-color: ${escapeHtml(accent)};" aria-hidden="true">
              ${escapeHtml(tool.monogram)}
            </div>
            <div class="tool-title-block">
              <h3 class="tool-name">
                <a href="${escapeHtml(detailBase)}">${escapeHtml(tool.name)}</a>
              </h3>
              <div class="tool-meta">
                <span>${escapeHtml(tool.category)}</span>
                <span aria-hidden="true">·</span>
                <span class="tabular-nums">${escapeHtml(String(tool.setup_time_minutes || 5))}m</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            class="save-icon-btn"
            data-save-toggle="${escapeHtml(tool.slug)}"
            aria-label="Save ${escapeHtml(tool.name)} to Order Tray"
            aria-pressed="false"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
            </svg>
          </button>
        </div>

        <p class="tool-tagline">${escapeHtml(tool.tagline)}</p>

        <div class="menu-leader-list">
          <a href="${escapeHtml(safeHttpUrl(tool.download_url))}" target="_blank" rel="noopener noreferrer" class="menu-leader-row">
            <span class="menu-leader-key">Download</span>
            <span class="menu-leader-dots" aria-hidden="true"></span>
            <span class="menu-leader-val">${escapeHtml(tool.download_display)} ↗</span>
          </a>
          <a href="${escapeHtml(safeHttpUrl(tool.docs_url))}" target="_blank" rel="noopener noreferrer" class="menu-leader-row">
            <span class="menu-leader-key">Docs</span>
            <span class="menu-leader-dots" aria-hidden="true"></span>
            <span class="menu-leader-val">${escapeHtml(tool.docs_display)} ↗</span>
          </a>
          <a href="${escapeHtml(safeHttpUrl(tool.tutorial_url))}" target="_blank" rel="noopener noreferrer" class="menu-leader-row">
            <span class="menu-leader-key">Tutorial</span>
            <span class="menu-leader-dots" aria-hidden="true"></span>
            <span class="menu-leader-val">${escapeHtml(tool.tutorial_display)} ↗</span>
          </a>
          <div class="menu-leader-row">
            <span class="menu-leader-key">Verify</span>
            <span class="menu-leader-dots" aria-hidden="true"></span>
            <button type="button" class="verify-copy-chip" data-copy-verify="${escapeHtml(tool.slug)}" title="Copy verify command">
              <code class="verify-cmd-text">${escapeHtml(activeVerify)}</code>
            </button>
          </div>
        </div>
      </div>

      <div class="tool-card-footer">
        <a
          href="${escapeHtml(detailBase)}?os=${encodeURIComponent(activeOs)}"
          class="btn-primary btn-sm flex-1 text-center tool-detail-link"
          data-detail-base="${escapeHtml(detailBase)}"
        >
          Setup Guide
        </a>
        <span class="card-status-text" data-status-for="${escapeHtml(tool.slug)}">
          ${escapeHtml(osDisplayName(activeOs))}
        </span>
      </div>
    `;

    catalogGrid.appendChild(article);
    bindCardInteractions(article);
    syncUiWithTray();
    applyCatalogFilters();
  }

  // Owner Review Drawer (Google Sign-In verified as owner only)
  let reviewRequests = [];
  let reviewErrorText = '';
  let reviewSuccessText = '';
  let busyRequestId = null;

  const reviewBackdrop = document.getElementById('owner-review-backdrop');
  const closeReviewBtn = document.getElementById('close-review-btn');
  const reviewBody = document.getElementById('review-drawer-body');
  const reviewSubtitle = document.getElementById('review-drawer-subtitle');

  async function adminFetch(url, method = 'GET', body = null) {
    if (!currentUser) {
      const err = new Error('Please sign in with your owner Google account.');
      err.status = 401;
      throw err;
    }
    const idToken = await currentUser.getIdToken();
    const headers = {
      Authorization: `Bearer ${idToken}`,
    };
    const opts = { method, headers };
    if (body !== null) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Request failed');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function renderRequesterLine(req) {
    if (req.requester_email || req.requester_name) {
      const name = req.requester_name || req.requester_email;
      const emailPart = req.requester_email ? ` (${req.requester_email})` : '';
      return `<p class="review-requester-line">Requested by <strong>${escapeHtml(name)}</strong>${escapeHtml(emailPart)}</p>`;
    }
    return '<p class="review-requester-line">Requested prior to sign-in requirement</p>';
  }

  function renderReviewDrawer() {
    if (!reviewBody || !reviewSubtitle) return;

    if (!currentUser || !isOwner) {
      reviewSubtitle.textContent = 'Owner access only';
      reviewBody.innerHTML = `
        <div class="review-card">
          <h3 class="empty-title">Owner Review</h3>
          <p class="review-help">
            Sign in with the site owner Google account to view requests and see who submitted them.
          </p>
          ${!currentUser ? '<button type="button" id="drawer-google-signin-btn" class="btn-primary">Sign In with Google</button>' : ''}
        </div>
      `;
      const btn = document.getElementById('drawer-google-signin-btn');
      if (btn) {
        btn.addEventListener('click', async () => {
          try {
            await signInWithGoogle();
            if (isOwner) {
              await loadOwnerRequests();
            } else {
              renderReviewDrawer();
            }
          } catch {
            // Ignore popup close
          }
        });
      }
      return;
    }

    const pending = reviewRequests.filter((r) => r.status === 'pending');
    const declined = reviewRequests.filter((r) => r.status === 'rejected');
    reviewSubtitle.textContent = `${pending.length} pending request${pending.length === 1 ? '' : 's'}`;

    const statsHtml = ownerVisitorStats
      ? `
        <div class="review-stats-card">
          <span class="review-stats-title">Visitors &amp; Devices Served</span>
          <span class="review-stats-meta">
            <strong>${escapeHtml(String(ownerVisitorStats.unique_visitors || 0))}</strong> unique devices ·
            ${escapeHtml(String(ownerVisitorStats.by_device?.desktop || 0))} desktop ·
            ${escapeHtml(String(ownerVisitorStats.by_device?.mobile || 0))} mobile ·
            ${escapeHtml(String(ownerVisitorStats.by_device?.tablet || 0))} tablet
          </span>
        </div>
      `
      : '';

    const pendingHtml =
      pending.length === 0
        ? `
          <div class="tray-empty-card">
            <h3 class="empty-title">No pending requests</h3>
            <p class="empty-copy">
              When visitors sign in and request a missing tool, their name, email, and request appear here.
            </p>
          </div>
        `
        : pending
            .map((req) => {
              const isBusy = busyRequestId === req.id;
              return `
                <div class="review-card">
                  <div class="review-req-head">
                    <span class="review-req-name">${escapeHtml(req.query_name)}</span>
                    <span class="review-req-status">Pending</span>
                  </div>
                  ${renderRequesterLine(req)}
                  ${req.requester_note ? `<p class="review-help">${escapeHtml(req.requester_note)}</p>` : ''}
                  <div class="review-actions-row">
                    <button
                      type="button"
                      class="btn-primary btn-sm flex-1"
                      data-accept-req="${req.id}"
                      ${busyRequestId !== null ? 'disabled' : ''}
                    >
                      ${isBusy ? 'Adding with AI...' : 'Accept & Add with AI'}
                    </button>
                    <button
                      type="button"
                      class="btn-outline"
                      data-decline-req="${req.id}"
                      ${busyRequestId !== null ? 'disabled' : ''}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              `;
            })
            .join('');

    const declinedHtml =
      declined.length > 0
        ? `
          <div class="review-section-label">Declined Requests</div>
          ${declined
            .map(
              (req) => `
                <div class="review-card">
                  <div class="review-req-head">
                    <span class="review-req-name">${escapeHtml(req.query_name)}</span>
                    <span class="review-req-status is-rejected">Reviewed &amp; Denied</span>
                  </div>
                  ${renderRequesterLine(req)}
                </div>
              `
            )
            .join('')}
        `
        : '';

    reviewBody.innerHTML = `
      <div class="review-toolbar">
        <span class="review-help">Signed in as ${escapeHtml(currentUser.email || 'Owner')}</span>
        <button type="button" id="owner-logout-btn" class="text-action-btn">Sign Out</button>
      </div>
      ${statsHtml}
      ${reviewSuccessText ? `<p class="review-success">${escapeHtml(reviewSuccessText)}</p>` : ''}
      ${reviewErrorText ? `<p class="review-error">${escapeHtml(reviewErrorText)}</p>` : ''}
      ${pendingHtml}
      ${declinedHtml}
    `;

    const logoutBtn = document.getElementById('owner-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        reviewErrorText = '';
        reviewSuccessText = '';
        await signOutCurrentUser();
      });
    }

    reviewBody.querySelectorAll('[data-accept-req]').forEach((btn) => {
      btn.addEventListener('click', () => handleAcceptRequest(Number(btn.getAttribute('data-accept-req'))));
    });
    reviewBody.querySelectorAll('[data-decline-req]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeclineRequest(Number(btn.getAttribute('data-decline-req'))));
    });
  }

  async function loadOwnerRequests() {
    try {
      const data = await adminFetch('/api/admin/requests/');
      reviewRequests = Array.isArray(data.requests) ? data.requests : [];
      ownerVisitorStats = data.visitor_stats || null;
      updatePendingCountBadge(Number(data.pending_count || 0));
      renderReviewDrawer();
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        isOwner = false;
        syncAuthUi();
      }
      reviewErrorText = err instanceof Error ? err.message : 'Unable to load requests.';
      renderReviewDrawer();
    }
  }

  async function handleAcceptRequest(reqId) {
    if (!reqId || busyRequestId !== null) return;
    busyRequestId = reqId;
    reviewErrorText = '';
    reviewSuccessText = '';
    renderReviewDrawer();

    try {
      const data = await adminFetch(`/api/admin/requests/${reqId}/accept/`, 'POST', {});
      reviewRequests = Array.isArray(data.requests) ? data.requests : reviewRequests;
      ownerVisitorStats = data.visitor_stats || ownerVisitorStats;
      updatePendingCountBadge(Number(data.pending_count || 0));
      requestStatusCache.clear();
      if (requestFeedbackMsg) requestFeedbackMsg.hidden = true;

      if (data.tool) {
        reviewSuccessText = `${data.tool.name} was added to the menu!`;
        insertToolCardIntoMenu(data.tool);
      }
    } catch (err) {
      reviewErrorText = err instanceof Error ? err.message : 'Unable to add tool with AI.';
    } finally {
      busyRequestId = null;
      renderReviewDrawer();
    }
  }

  async function handleDeclineRequest(reqId) {
    if (!reqId || busyRequestId !== null) return;
    busyRequestId = reqId;
    reviewErrorText = '';
    reviewSuccessText = '';
    renderReviewDrawer();

    try {
      const data = await adminFetch(`/api/admin/requests/${reqId}/decline/`, 'POST', {});
      reviewRequests = Array.isArray(data.requests) ? data.requests : reviewRequests;
      ownerVisitorStats = data.visitor_stats || ownerVisitorStats;
      updatePendingCountBadge(Number(data.pending_count || 0));
      requestStatusCache.clear();
      reviewSuccessText = 'Request declined.';
      applyCatalogFilters();
    } catch (err) {
      reviewErrorText = err instanceof Error ? err.message : 'Unable to decline request.';
    } finally {
      busyRequestId = null;
      renderReviewDrawer();
    }
  }

  async function openReviewDrawer() {
    if (!reviewBackdrop || !isOwner) return;
    reviewBackdrop.hidden = false;
    reviewErrorText = '';
    reviewSuccessText = '';
    if (reviewBody) {
      reviewBody.innerHTML = '<div class="review-card"><p class="review-help">Loading requests...</p></div>';
    }
    await loadOwnerRequests();
  }

  function closeReviewDrawer() {
    if (reviewBackdrop) reviewBackdrop.hidden = true;
  }

  document.querySelectorAll('[data-open-review]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (mobileMenuToggle && mobileNav && !mobileNav.hidden) {
        mobileMenuToggle.setAttribute('aria-expanded', 'false');
        mobileNav.hidden = true;
      }
      openReviewDrawer();
    });
  });
  if (closeReviewBtn) closeReviewBtn.addEventListener('click', closeReviewDrawer);
  if (reviewBackdrop) {
    reviewBackdrop.addEventListener('click', (e) => {
      if (e.target === reviewBackdrop) closeReviewDrawer();
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && reviewBackdrop && !reviewBackdrop.hidden) {
      closeReviewDrawer();
    }
  });

  function setGlobalOs(osKey) {
    activeOs = osKey;
    try {
      window.localStorage.setItem(OS_PREF_KEY, osKey);
    } catch {
      // Ignore storage error
    }

    document.querySelectorAll('[data-os-select]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-os-select') === osKey);
    });

    document.querySelectorAll('.tool-card').forEach((card) => {
      const cmd = card.getAttribute(`data-verify-${osKey}`);
      const cmdEl = card.querySelector('.verify-cmd-text');
      if (cmd && cmdEl) cmdEl.textContent = cmd;
      const detailLink = card.querySelector('.tool-detail-link');
      if (detailLink) {
        const base = detailLink.getAttribute('data-detail-base');
        if (base) detailLink.setAttribute('href', `${base}?os=${encodeURIComponent(osKey)}`);
      }
    });

    document.querySelectorAll('[data-detail-os-tab]').forEach((tab) => {
      tab.classList.toggle('is-active', tab.getAttribute('data-detail-os-tab') === osKey);
    });
    document.querySelectorAll('[data-os-panel]').forEach((panel) => {
      panel.hidden = panel.getAttribute('data-os-panel') !== osKey;
    });

    syncUiWithTray();
  }

  document.querySelectorAll('[data-os-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const osKey = btn.getAttribute('data-os-select');
      if (osKey) setGlobalOs(osKey);
    });
  });

  document.querySelectorAll('[data-detail-os-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const osKey = tab.getAttribute('data-detail-os-tab');
      if (osKey) setGlobalOs(osKey);
    });
  });

  bindCardInteractions(document);

  document.querySelectorAll('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.getAttribute('data-copy-text') || '';
      const originalLabel = btn.textContent || 'Copy';
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copied';
        window.setTimeout(() => {
          btn.textContent = originalLabel;
        }, 1600);
      } catch {
        // Ignore clipboard errors
      }
    });
  });

  document.querySelectorAll('[data-step-toggle]').forEach((btn) => {
    btn.addEventListener('click', () =>
      toggleToolStep(btn.getAttribute('data-step-toggle'), btn.getAttribute('data-step-name'))
    );
  });

  document.querySelectorAll('[data-add-path]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const slugs = (btn.getAttribute('data-add-path') || '').split(',').filter(Boolean);
      await addBatchToTray(slugs);
      btn.textContent = 'Added!';
      window.setTimeout(() => {
        btn.textContent = 'Add Flight';
      }, 1600);
    });
  });

setGlobalOs(activeOs);
applyCatalogFilters();
refreshTray();
initFirebaseAuth();
pingUniqueVisitor();

