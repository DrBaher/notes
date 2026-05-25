// Header search for a Lettuce-published static site.
// Fetches search.json on first focus, filters titles + body snippets as you type,
// shows up to 10 results in a dropdown beneath the input.
(function () {
  const input = document.querySelector('.lettuce-search-input');
  const results = document.querySelector('.lettuce-search-results');
  if (!input || !results) return;

  const container = document.querySelector('.lettuce-search');
  const fetchURL = (container && container.dataset && container.dataset.url) || 'search.json';

  let entries = null;
  async function ensure() {
    if (entries) return;
    try {
      const r = await fetch(fetchURL, { cache: 'force-cache' });
      entries = await r.json();
    } catch (_) {
      entries = [];
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function render(query) {
    if (!query) { results.hidden = true; results.innerHTML = ''; return; }
    const q = query.toLowerCase();
    const matches = (entries || [])
      .map(function (e) {
        const titleIdx = (e.title || '').toLowerCase().indexOf(q);
        const text = e.text || '';
        const textIdx = text.toLowerCase().indexOf(q);
        if (titleIdx === -1 && textIdx === -1) return null;
        const score = titleIdx !== -1 ? -1000 + titleIdx : textIdx;
        let snippet = '';
        if (textIdx !== -1) {
          const start = Math.max(0, textIdx - 30);
          const end = Math.min(text.length, textIdx + query.length + 60);
          snippet = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
        }
        return { entry: e, score: score, snippet: snippet };
      })
      .filter(Boolean)
      .sort(function (a, b) { return a.score - b.score; })
      .slice(0, 10);

    if (matches.length === 0) {
      results.innerHTML = '<li class="lettuce-search-empty">No matches</li>';
    } else {
      results.innerHTML = matches.map(function (m) {
        const snip = m.snippet ? '<span class="s">' + esc(m.snippet) + '</span>' : '';
        return '<li><a href="' + esc(m.entry.url) + '"><span class="t">' +
               esc(m.entry.title) + '</span>' + snip + '</a></li>';
      }).join('');
    }
    results.hidden = false;
  }

  let pending;
  input.addEventListener('input', async function (e) {
    await ensure();
    clearTimeout(pending);
    pending = setTimeout(function () { render(e.target.value.trim()); }, 50);
  });
  input.addEventListener('focus', function () { ensure(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { input.value = ''; render(''); }
  });
  document.addEventListener('click', function (e) {
    if (!results.contains(e.target) && e.target !== input) results.hidden = true;
  });
})();
