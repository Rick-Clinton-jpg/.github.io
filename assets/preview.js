(() => {
  const stage = document.querySelector('.hero-stage');
  const photo = stage.querySelector('picture img');
  const pins = [...stage.querySelectorAll('.poster-pin')];
  function placePins() {
    const scale = Math.max(photo.clientWidth / 836, photo.clientHeight / 470);
    const outline = stage.querySelector('.poster-outline');
    outline.style.left = (photo.clientWidth / 2 + (249 - 418) * scale) + 'px';
    outline.style.top = (photo.clientHeight / 2 + (84 - 235) * scale) + 'px';
    outline.style.width = (138 * scale) + 'px';
    outline.style.height = (157 * scale) + 'px';
    for (const pin of pins) {
      pin.style.left = (photo.clientWidth / 2 + (Number(pin.dataset.x) - 418) * scale) + 'px';
      pin.style.top = (photo.clientHeight / 2 + (201 - 235) * scale) + 'px';
    }
  }
  new ResizeObserver(placePins).observe(photo);
  placePins();

  // First twelve hex digits of SHA-256 over the UTF-8 text "original".
  const sampleHash = '0682c5f2076f…';
  document.querySelector('.hash-before').textContent = sampleHash;
  const writeLabel = document.querySelector('#write-label');
  let requested = false;
  document.querySelector('#write-request').addEventListener('click', () => {
    document.dispatchEvent(new Event(requested ? 'mirror-reset' : 'mirror-start'));
  });
  document.addEventListener('mirror-result', event => {
    requested = event.detail;
    writeLabel.textContent = requested ? 'Reset replay' : 'Request a write';
    document.querySelector('#agent-state').textContent = requested ? 'File written' : 'Awaiting request';
    document.querySelector('#agent-response').textContent = requested ? 'Success' : 'Pending';
    document.querySelector('#host-state').textContent = requested ? 'File unchanged' : 'Original file';
    document.querySelector('#hash-after').textContent = requested ? sampleHash : 'Pending';
    document.querySelector('#replay-outcome').textContent = requested
      ? 'The governor returned success to the agent. The host file kept its original hash.'
      : 'The sample file starts with the text “original”.';
  });

  const filter = document.querySelector('#project-filter');
  const audit = document.querySelector('#audit');
  const rows = Array.from(audit.querySelectorAll('.audit-row'));
  const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
  const nameFor = row => row.querySelector('.repo').textContent.trim();
  const counts = new Map();
  for (const row of rows) {
    const name = nameFor(row);
    counts.set(name, (counts.get(name) || 0) + 1);
    row.dataset.project = slug(name);
  }
  for (const name of [...counts.keys()].sort()) filter.add(new Option(name, slug(name)));
  function auditUrl(value) {
    const url = new URL(location.href);
    if (value) url.searchParams.set('project', value);
    else url.searchParams.delete('project');
    url.searchParams.delete('list');
    url.hash = 'audit-list';
    return url;
  }
  for (const entry of document.querySelectorAll('.atlas-entry, .feature')) {
    const title = entry.querySelector('.feature-title, .atlas-name strong')?.textContent;
    if (!counts.has(title)) continue;
    const link = document.createElement('a');
    link.href = auditUrl(slug(title)).href;
    const count = counts.get(title);
    link.textContent = title === 'Trust Boundary' ? 'See the 2 bugs' : count + (count === 1 ? ' audit finding' : ' audit findings');
    entry.querySelector('.text-links, .feature-links').append(link);
  }
  function applyFilter() {
    const value = new URL(location.href).searchParams.get('project') || '';
    filter.value = [...filter.options].some(option => option.value === value) ? value : '';
    for (const row of rows) row.hidden = !!filter.value && row.dataset.project !== filter.value;
    audit.classList.toggle('filtered', Boolean(filter.value));
    document.querySelector('#audit-toggle').hidden = Boolean(filter.value);
    const count = rows.filter(row => !row.hidden).length;
    document.querySelector('#match-count').textContent = count + (count === 1 ? ' finding' : ' findings');
  }
  filter.addEventListener('change', () => {
    history.pushState(null, '', auditUrl(filter.value));
    applyFilter();
  });
  function openAtlasTarget() {
    const target = document.getElementById(location.hash.slice(1));
    const disclosure = target?.closest('.atlas-entry')?.querySelector('.atlas-disclosure');
    if (disclosure) disclosure.open = true;
  }
  window.addEventListener('hashchange', openAtlasTarget);
  openAtlasTarget();
  window.addEventListener('popstate', applyFilter);
  if (new URL(location.href).searchParams.get('list') === 'all' && !audit.classList.contains('expanded')) {
    document.querySelector('#audit-toggle').click();
  }
  applyFilter();
})();
