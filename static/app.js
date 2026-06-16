/* ── State ───────────────────────────────────────────────────────────── */
let currentEntries = [];
let expandedCards  = new Set();

/* ── DOM refs ────────────────────────────────────────────────────────── */
const feedGrid    = document.getElementById('feedGrid');
const loadingState= document.getElementById('loadingState');
const errorState  = document.getElementById('errorState');
const errorMsg    = document.getElementById('errorMsg');
const refreshBtn  = document.getElementById('refreshBtn');
const refreshIcon = document.getElementById('refreshIcon');
const statusDot   = document.querySelector('.status-dot');
const statusLabel = document.getElementById('statusLabel');
const headerMeta  = document.getElementById('headerMeta');
const modalOverlay= document.getElementById('modalOverlay');
const tweetText   = document.getElementById('tweetText');
const charCount   = document.getElementById('charCount');
const tweetSourceCard = document.getElementById('tweetSourceCard');

/* ── Helpers ─────────────────────────────────────────────────────────── */
function setStatus(state) {
  statusDot.className = 'status-dot';
  if (state === 'loading') {
    statusDot.classList.add('loading');
    statusLabel.textContent = 'Fetching…';
  } else if (state === 'error') {
    statusDot.classList.add('error');
    statusLabel.textContent = 'Error';
  } else {
    statusLabel.textContent = 'Live';
  }
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch { return iso; }
}

function truncate(str, max) {
  if (!str) return '';
  return str.length > max ? str.slice(0, max - 1) + '…' : str;
}

/* ── Fetch ───────────────────────────────────────────────────────────── */
async function loadReleases() {
  setStatus('loading');
  refreshBtn.disabled = true;
  refreshIcon.classList.add('spinning');
  loadingState.classList.remove('hidden');
  errorState.classList.add('hidden');
  feedGrid.classList.add('hidden');
  feedGrid.innerHTML = '';
  headerMeta.textContent = '';

  try {
    const res  = await fetch('/api/releases');
    const data = await res.json();

    if (!data.ok) throw new Error(data.error || 'Unknown server error');

    currentEntries = data.entries;
    renderFeed(data.entries);
    setStatus('ok');
    const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    headerMeta.textContent = `Last updated: ${now}  ·  ${data.entries.length} entries`;
  } catch (err) {
    errorMsg.textContent = err.message;
    errorState.classList.remove('hidden');
    loadingState.classList.add('hidden');
    setStatus('error');
    console.error('Feed error:', err);
  } finally {
    refreshBtn.disabled = false;
    refreshIcon.classList.remove('spinning');
  }
}

/* ── Render ──────────────────────────────────────────────────────────── */
function renderFeed(entries) {
  loadingState.classList.add('hidden');
  feedGrid.classList.remove('hidden');
  expandedCards.clear();

  if (entries.length === 0) {
    feedGrid.innerHTML = '<p style="color:var(--text-3);grid-column:1/-1;text-align:center;padding:60px 0;">No entries found.</p>';
    return;
  }

  feedGrid.innerHTML = entries.map((entry, i) => buildCard(entry, i)).join('');
}

function buildCard(entry, idx) {
  const date  = formatDate(entry.updated);
  const title = entry.title || 'Release Update';
  const link  = entry.link  || '#';
  const hasLink = entry.link && entry.link !== '#';

  const titleHTML = hasLink
    ? `<a href="${escAttr(link)}" target="_blank" rel="noopener">${escHtml(title)}</a>`
    : escHtml(title);

  // Use rich HTML content if available, otherwise plain text
  const bodyInner = entry.content_html
    ? entry.content_html
    : `<p>${escHtml(entry.plain_summary)}</p>`;

  return `
    <article class="release-card" id="card-${idx}" data-idx="${idx}">
      <div class="card-header">
        <div class="card-title">${titleHTML}</div>
        ${date ? `<div class="card-date">${date}</div>` : ''}
      </div>
      <div class="card-body card-body-collapsed" id="body-${idx}">
        ${bodyInner}
      </div>
      <div class="card-actions">
        <button class="expand-btn" id="expand-${idx}" onclick="toggleExpand(${idx})" aria-expanded="false">
          <span class="expand-chevron" id="chevron-${idx}">▾</span>
          <span id="expand-label-${idx}">Show more</span>
        </button>
        <button class="tweet-card-btn" onclick="openTweetModal(${idx})" aria-label="Tweet this release">
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.252 5.622 5.912-5.622Zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          Tweet this
        </button>
      </div>
    </article>`;
}

/* ── Expand / Collapse ───────────────────────────────────────────────── */
function toggleExpand(idx) {
  const body    = document.getElementById(`body-${idx}`);
  const btn     = document.getElementById(`expand-${idx}`);
  const chevron = document.getElementById(`chevron-${idx}`);
  const label   = document.getElementById(`expand-label-${idx}`);

  if (expandedCards.has(idx)) {
    expandedCards.delete(idx);
    body.classList.add('card-body-collapsed');
    btn.classList.remove('expanded');
    btn.setAttribute('aria-expanded', 'false');
    label.textContent = 'Show more';
  } else {
    expandedCards.add(idx);
    body.classList.remove('card-body-collapsed');
    btn.classList.add('expanded');
    btn.setAttribute('aria-expanded', 'true');
    label.textContent = 'Show less';
  }
}

/* ── Tweet Modal ─────────────────────────────────────────────────────── */
function openTweetModal(idx) {
  const entry = currentEntries[idx];
  if (!entry) return;

  // Source preview (plain text for display)
  tweetSourceCard.textContent = entry.plain_summary || entry.title;

  // Build a default tweet draft
  const title    = entry.title || 'BigQuery Update';
  const link     = entry.link  || 'https://cloud.google.com/bigquery/docs/release-notes';
  const hashtags = ' #BigQuery #GoogleCloud #GCP';
  const maxBody  = 280 - link.length - hashtags.length - 3; // " – "
  const body     = truncate(title, maxBody);
  const draft    = `${body} – ${link}${hashtags}`;

  tweetText.value = draft.slice(0, 280);
  updateCharCount();

  modalOverlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  setTimeout(() => tweetText.focus(), 80);
}

function closeModal(event) {
  if (event && event.target !== modalOverlay) return; // only close on overlay click
  modalOverlay.classList.add('hidden');
  document.body.style.overflow = '';
}

// Also close on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    modalOverlay.classList.add('hidden');
    document.body.style.overflow = '';
  }
});

function updateCharCount() {
  const remaining = 280 - tweetText.value.length;
  charCount.textContent = remaining;
  charCount.className = 'char-count';
  if (remaining < 0)  charCount.classList.add('over');
  else if (remaining < 30) charCount.classList.add('warn');
}

function buildTweetUrl() {
  const text  = tweetText.value.trim();
  if (!text) return false;
  const url   = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text);
  document.getElementById('tweetLink').href = url;
  return true;
}

/* ── Escaping helpers ────────────────────────────────────────────────── */
function escHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function escAttr(str) {
  if (!str) return '';
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ── Boot ────────────────────────────────────────────────────────────── */
loadReleases();
