(() => {
  if (new URL(location.href).searchParams.get('tour') !== '1') return;
  const stops = [
    ['top', 'Research room', 'Open the middle poster to enter Black Mirror.'],
    ['black-mirror-hologram', 'Black Mirror', 'Trace a write and watch what happens to the host file.'],
    ['dogwhistle-figure', 'DogWhistle', 'Swap the references. Which mark moves farther?'],
    ['earshot-figure', 'Earshot', 'Move the audit to the receiver, then compare model arms.'],
    ['perk-figure', 'Perk Lab', 'Step through the pilot until the index and the file disagree.'],
    ['mirage-figure', 'Mirage', 'Verify the record, edit it, then verify the same signature again.'],
    ['trust-boundary', 'Repository atlas', 'Inspect the two data types, then reveal what the gate missed.'],
    ['security', 'Security research', 'Compare the vendor outcomes, including the closed reports.'],
    ['failures', 'Failure audit', 'Find Warden on the scale, then open its finding.'],
    ['writing', 'Papers', 'Pick a paper to follow a research question in depth.'],
    ['background', 'Background', 'See the operations work behind the research.']
  ];
  const aliases = {featured:'dogwhistle-figure',earshot:'earshot-figure',mirage:'mirage-figure',work:'trust-boundary','black-mirror-replay':'black-mirror-hologram','audit-list':'failures'};
  const queryLinks = [...document.querySelectorAll('a[href*="#audit-list"]')];
  function setTourLinks(enabled) {
    for (const link of queryLinks) {
      const url = new URL(link.href);
      if (enabled) url.searchParams.set('tour', '1');
      else url.searchParams.delete('tour');
      link.href = url.href;
    }
  }
  setTourLinks(true);
  let current = 0;
  const bar = document.createElement('nav');
  bar.className = 'tour-bar';
  bar.setAttribute('aria-label','Portfolio walkthrough');
  bar.innerHTML = '<div class="tour-content"><div class="tour-copy"><div class="tour-position"><span class="tour-count"></span><select aria-label="Jump to a walkthrough stop"></select></div><p aria-live="polite"></p></div><div class="tour-controls"><button type="button" data-prev>Back</button><button type="button" data-next>Next</button><button type="button" data-end aria-label="Exit walkthrough">Exit</button></div></div>';
  document.body.append(bar);
  document.body.classList.add('in-tour');
  const select = bar.querySelector('select');
  const back = bar.querySelector('[data-prev]');
  const next = bar.querySelector('[data-next]');
  stops.forEach(([id,title])=>select.add(new Option(title,id)));
  function followFragment() {
    const hash = location.hash.slice(1);
    const id = aliases[hash] || hash;
    const index = stops.findIndex(stop=>stop[0]===id);
    if (index >= 0 || !hash) current = Math.max(0,index);
    else if (document.getElementById(hash)?.closest('.atlas-entry')) current = stops.findIndex(stop=>stop[0]==='trust-boundary');
    select.value = stops[current][0];
    bar.querySelector('.tour-count').textContent = (current+1)+' / '+stops.length;
    bar.querySelector('p').textContent = stops[current][2];
    back.disabled = current===0;
    next.textContent = current===stops.length-1?'Finish':'Next';
  }
  function go(index) {
    if (index<0 || index>=stops.length) return;
    if (current===0 && index===1) {
      document.querySelector('.room-question').click();
      return;
    }
    location.hash = stops[index][0];
  }
  const size = new ResizeObserver(()=>{
    document.body.style.setProperty('--tour-height',bar.offsetHeight+'px');
  });
  function exit() {
    const url = new URL(location.href);
    url.searchParams.delete('tour');
    history.replaceState(history.state,'',url);
    window.removeEventListener('hashchange',followFragment);
    window.removeEventListener('popstate',followFragment);
    size.disconnect();
    setTourLinks(false);
    bar.remove();
    document.body.classList.remove('in-tour');
    document.body.style.removeProperty('--tour-height');
    const target=document.getElementById(stops[current][0]);
    if (target) {
      target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
    }
  }
  select.addEventListener('change',()=>go(select.selectedIndex));
  back.addEventListener('click',()=>go(current-1));
  next.addEventListener('click',()=>current===stops.length-1?exit():go(current+1));
  bar.querySelector('[data-end]').addEventListener('click',exit);
  window.addEventListener('hashchange',followFragment);
  window.addEventListener('popstate',followFragment);
  size.observe(bar);
  followFragment();
})();
