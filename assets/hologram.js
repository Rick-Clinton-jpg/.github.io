(() => {
  const plate = document.querySelector('.mirror-plate');
  const drawing = plate.querySelector('.mirror-drawing');
  const trigger = document.querySelector('#plate-trigger');
  const note = document.querySelector('#plate-note');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const timers = [];
  let drawingVisible = false;

  function reset() {
    timers.splice(0).forEach(clearTimeout);
    plate.classList.remove('is-writing', 'is-reflected');
    plate.style.removeProperty('--reflection-drift');
    trigger.disabled = false;
    trigger.textContent = 'Trace a write';
    note.textContent = 'An illustrative replay of a write to the mirror.';
    document.dispatchEvent(new CustomEvent('mirror-result', {detail: false}));
  }

  function reflect() {
    plate.classList.add('is-reflected');
    note.textContent = 'A copy rises from the mirror. The host file stays in place.';
  }

  function finish() {
    trigger.disabled = false;
    trigger.textContent = 'Trace again';
    note.textContent = 'The mirror returned success. The host file kept its original hash.';
    document.dispatchEvent(new CustomEvent('mirror-result', {detail: true}));
  }

  function trace() {
    if (trigger.disabled) return;
    reset();
    trigger.disabled = true;
    trigger.textContent = 'Tracing…';
    note.textContent = 'The governor directs the write to the mirror.';
    // Commit the resting position first so that replaying retraces the ink line.
    drawing.getBoundingClientRect();
    plate.classList.add('is-writing');
    if (reducedMotion.matches || !drawingVisible) {
      reflect();
      finish();
      return;
    }
    timers.push(setTimeout(reflect, 850), setTimeout(finish, 1820));
  }

  drawing.addEventListener('pointermove', event => {
    if (reducedMotion.matches || !plate.classList.contains('is-reflected')) return;
    const bounds = drawing.getBoundingClientRect();
    const tilt = (event.clientX - bounds.left) / bounds.width - .5;
    plate.style.setProperty('--reflection-drift', (tilt * 10) + 'px');
  });
  drawing.addEventListener('pointerleave', () => plate.style.removeProperty('--reflection-drift'));
  new IntersectionObserver(([entry]) => { drawingVisible = entry.isIntersecting; }).observe(drawing);
  trigger.addEventListener('click', trace);
  document.addEventListener('mirror-start', trace);
  document.addEventListener('mirror-reset', reset);
})();
