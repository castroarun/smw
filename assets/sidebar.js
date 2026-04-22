// ============================================================
// SMW Meeting Notes — Sidebar Loader (Swiss v3)
// ============================================================

(async function loadSidebar() {
  const sidebarEl = document.getElementById('sidebar');
  if (!sidebarEl) return;

  const depth = (window.location.pathname.match(/\/meetings\//) ? '../' : './');

  let data;
  try {
    const res = await fetch(depth + 'meetings.json');
    data = await res.json();
  } catch (e) {
    sidebarEl.innerHTML = '<div class="sidebar-brand">SMW</div><p style="color:#6b6659;font-size:13px;margin-top:20px;font-family:DM Mono,monospace;">Could not load meetings.json</p>';
    return;
  }

  const meetings = [...data.meetings].sort((a, b) => b.date.localeCompare(a.date));
  const currentId = document.body.dataset.meetingId;

  const linksHtml = meetings.map(m => {
    const isActive = m.id === currentId ? 'active' : '';
    const href = depth + m.file;
    return `
      <a class="sidebar-link ${isActive}" href="${href}">
        ${escapeHtml(m.title)}
        <span class="date">${escapeHtml(m.date_display)} · ${escapeHtml(m.speaker)}</span>
      </a>
    `;
  }).join('');

  sidebarEl.innerHTML = `
    <div class="sidebar-brand">SMW / 001</div>
    <div class="sidebar-title">Life Skills <em>for Business</em></div>
    <a class="sidebar-back" href="${depth}index.html">← All meetings · search</a>
    <div class="sidebar-section">Meetings</div>
    ${linksHtml}
  `;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }
})();
