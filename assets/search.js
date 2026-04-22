// ============================================================
// SMW Meeting Notes — Search, Filter, Stats (Swiss v3)
// ============================================================

(async function initSearch() {
  const input = document.getElementById('search-input');
  const clearBtn = document.getElementById('search-clear');
  const tagFilters = document.getElementById('tag-filters');
  const resultsEl = document.getElementById('results');
  const emptyEl = document.getElementById('empty-state');
  const metaEl = document.getElementById('search-meta');

  if (!input || !resultsEl) return;

  // Load data
  let meetings = [];
  try {
    const res = await fetch('meetings.json');
    const data = await res.json();
    meetings = data.meetings || [];
  } catch (e) {
    resultsEl.innerHTML = `<div class="error-state">Couldn't load meetings.json. Check that the file is in the site root.</div>`;
    return;
  }

  meetings.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  // Populate hero stats
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setText('count-meetings', meetings.length);
  setText('count-speakers', new Set(meetings.map(m => m.speaker)).size);
  const allTagSet = new Set();
  meetings.forEach(m => (m.tags || []).forEach(t => allTagSet.add(t)));
  setText('count-tags', allTagSet.size);
  const lastDate = meetings[0] && meetings[0].date_display;
  if (lastDate) setText('last-updated', `Last updated · ${lastDate.toUpperCase()}`);

  // Build tag chip list
  const tagCount = new Map();
  meetings.forEach(m => (m.tags || []).forEach(t => tagCount.set(t, (tagCount.get(t) || 0) + 1)));
  const allTags = [...tagCount.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);

  let activeTags = new Set();
  let currentQuery = '';

  // Accept ?tag=foo from URL (deep-link from meeting pages)
  const urlTag = new URLSearchParams(window.location.search).get('tag');
  if (urlTag && allTags.includes(urlTag)) activeTags.add(urlTag);

  if (allTags.length) {
    tagFilters.innerHTML = allTags.map(tag => `
      <button class="tag-chip ${activeTags.has(tag) ? 'active' : ''}" data-tag="${escapeAttr(tag)}" type="button">
        ${escapeHtml(tag)}
        <span class="tag-chip-count">${tagCount.get(tag)}</span>
      </button>
    `).join('');
    tagFilters.addEventListener('click', e => {
      const btn = e.target.closest('.tag-chip');
      if (!btn) return;
      const tag = btn.dataset.tag;
      if (activeTags.has(tag)) {
        activeTags.delete(tag);
        btn.classList.remove('active');
      } else {
        activeTags.add(tag);
        btn.classList.add('active');
      }
      render();
    });
  }

  // Search input (debounced)
  let debounceTimer = null;
  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      currentQuery = input.value.trim().toLowerCase();
      clearBtn.classList.toggle('visible', currentQuery.length > 0);
      render();
    }, 120);
  });

  clearBtn.addEventListener('click', () => {
    input.value = '';
    currentQuery = '';
    clearBtn.classList.remove('visible');
    activeTags.clear();
    tagFilters.querySelectorAll('.tag-chip.active').forEach(el => el.classList.remove('active'));
    render();
    input.focus();
  });

  // Keyboard: "/" focuses search
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      input.focus();
    }
  });

  function scoreMeeting(m, query, tagSet) {
    if (tagSet.size > 0) {
      const mtags = new Set(m.tags || []);
      for (const t of tagSet) if (!mtags.has(t)) return -1;
    }
    if (!query) return 1;

    const haystack = [m.title, m.speaker, m.summary, m.keywords, (m.tags || []).join(' '), m.date_display]
      .filter(Boolean).join(' \n ').toLowerCase();

    const tokens = query.split(/\s+/).filter(Boolean);
    let score = 0;
    for (const tok of tokens) {
      if (!haystack.includes(tok)) return -1;
      if ((m.title || '').toLowerCase().includes(tok)) score += 4;
      if ((m.speaker || '').toLowerCase().includes(tok)) score += 3;
      if ((m.summary || '').toLowerCase().includes(tok)) score += 2;
      if ((m.tags || []).some(t => t.toLowerCase().includes(tok))) score += 2;
      score += 1;
    }
    return score;
  }

  function render() {
    const scored = meetings
      .map(m => ({ m, s: scoreMeeting(m, currentQuery, activeTags) }))
      .filter(x => x.s >= 0)
      .sort((a, b) => b.s - a.s || (b.m.date || '').localeCompare(a.m.date || ''));

    if (scored.length === 0) {
      resultsEl.innerHTML = '';
      resultsEl.style.display = 'none';
      emptyEl.hidden = false;
      metaEl.innerHTML = '';
      return;
    }

    emptyEl.hidden = true;
    resultsEl.style.display = '';
    metaEl.innerHTML = buildMetaText(scored.length, currentQuery, activeTags);

    resultsEl.innerHTML = scored.map(({ m }) => {
      // Split date display for the "big date" block: e.g. "Apr 22, 2026" -> day + year
      const dParts = (m.date_display || '').match(/^(\w+)\s+(\d+)/);
      const bigDate = dParts ? `${dParts[1]} ${dParts[2]}` : (m.date_display || '');
      return `
      <a class="result-card" href="${escapeAttr(m.file)}">
        <div class="result-date-block">
          <div class="d">${escapeHtml(bigDate)}</div>
          <div>${escapeHtml((m.date || '').slice(0, 4))}</div>
          <span class="speaker">${escapeHtml(m.speaker || '')}</span>
        </div>
        <div class="result-body">
          <h3 class="result-title">${highlight(m.title || '', currentQuery)}</h3>
          <p class="result-summary">${highlight(m.summary || '', currentQuery)}</p>
          <div class="result-tags">
            ${(m.tags || []).map(t => `<span class="result-tag ${activeTags.has(t) ? 'active' : ''}">${escapeHtml(t)}</span>`).join('')}
          </div>
        </div>
        <div class="result-arrow">→</div>
      </a>
    `;
    }).join('');
  }

  function buildMetaText(count, q, tagSet) {
    const parts = [];
    parts.push(`<b>${count}</b> meeting${count === 1 ? '' : 's'}`);
    if (q) parts.push(`matching "${escapeHtml(q)}"`);
    if (tagSet.size > 0) parts.push(`tagged ${[...tagSet].map(t => '#' + escapeHtml(t)).join(' + ')}`);
    return parts.join(' &middot; ');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }
  function escapeAttr(s) { return escapeHtml(s); }
  function highlight(text, q) {
    const safe = escapeHtml(text);
    if (!q) return safe;
    const tokens = q.split(/\s+/).filter(t => t.length >= 2);
    if (tokens.length === 0) return safe;
    const pattern = new RegExp(`(${tokens.map(escapeRegex).join('|')})`, 'ig');
    return safe.replace(pattern, '<mark>$1</mark>');
  }
  function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  render();
})();
