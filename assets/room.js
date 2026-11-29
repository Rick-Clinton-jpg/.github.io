(() => {
  const stage = document.querySelector('.living-stage');
  const hint = document.querySelector('.workbench-hint');
  const idleHint = hint.textContent;
  let timer;
  let active;
  function clear() {
    clearTimeout(timer);
    active?.classList.remove('awake');
    stage.classList.remove('is-typing');
    hint.textContent = idleHint;
    active = null;
  }
  stage.addEventListener('click', event => {
    const object = event.target.closest('button.room-object');
    if (!object) return;
    clear();
    active = object;
    object.classList.add('awake');
    const typing = object.classList.contains('obj-researcher');
    stage.classList.toggle('is-typing', typing);
    hint.textContent = typing ? 'Rick is typing…' : object.getAttribute('aria-label');
    timer = setTimeout(clear, typing ? 3200 : 1400);
  });
  window.addEventListener('pagehide', clear);
})();
