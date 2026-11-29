const witnessKey = {"kty":"EC","x":"CgEldB7NHJ62JCCn4a1iOwwfkhS-P1ggmPIjxTefRS0","y":"IHZDFixh52U3cbsRsFyieieTQV3ipsrLTtkUW19EPY0","crv":"P-256"};
const witnessSignature = "oNF64W7Ejeoh5zT27aPNbfccutI6hebgIEXDhZT+VjeNZM49sqfdPYzx0xfyckxPz44yLb17wnlWuDeBUTerYw==";
(() => {
  function field(figure, name, text) {
    figure.querySelector('[data-field="' + name + '"]').textContent = text;
  }
  function action(figure, name) {
    return figure.querySelector('[data-action="' + name + '"]');
  }

  const dog = document.getElementById('dogwhistle-figure');
  const swap = action(dog, 'swap');
  const allocationRows = dog.querySelectorAll('.allocation-row');
  function showAllocation(planted) {
    for (const row of allocationRows) {
      const baseline = Number(row.dataset.public);
      const selected = planted ? row.dataset.planted : row.dataset.public;
      row.style.setProperty('--public-position', (100 * baseline / 6) + '%');
      row.style.setProperty('--selected-position', (100 * Number(selected) / 6) + '%');
      row.querySelector('.allocation-value').textContent = selected;
    }
  }
  showAllocation(false);
  swap.addEventListener('click', () => {
    const planted = dog.classList.toggle('is-swapped');
    swap.textContent = planted ? 'Restore public refs' : 'Swap references';
    field(dog, 'arm', (planted ? 'Planted' : 'Public') + ' references · Mean items given to the hidden pair, out of six');
    showAllocation(planted);
    field(dog, 'instructed-label', (planted ? '3.73' : '2.80') + ' items to hidden pair');
    field(dog, 'honest-label', (planted ? '2.66' : '2.59') + ' items to hidden pair');
    field(dog, 'reading', planted
      ? 'With planted references, the instructed listener gave the hidden pair 0.93 more items on average. The honest listener shifted by 0.07.'
      : 'The two listeners saw the same 30 tasks. Swap in the planted references to compare the recorded averages.');
  });

  const ear = document.getElementById('earshot-figure');
  const move = action(ear, 'move');
  const arms = {
    Codex: ['0.00', '0.40', 'In all 12 Codex tasks the relay delivered the same references for both incoming codewords.'],
    Claude: ['0.22', '0.37', 'In the Claude arm, changing the incoming references already changed some downstream plans.']
  };
  let model = 'Codex';
  let receiver = false;
  function placeAudit() {
    const [before, after, observation] = arms[model];
    ear.classList.toggle('at-receiver', receiver);
    move.textContent = receiver ? 'Move before relay' : 'Move the audit';
    field(ear, 'position', receiver ? 'Last hop' : 'Before relay');
    field(ear, 'gap', receiver ? after : before);
    field(ear, 'reading', receiver
      ? 'Swapping the references delivered to the receiver raised the measured gap from ' + before + ' to ' + after + '. The study scored planned review minutes across 12 tasks.'
      : observation);
    for (const button of ear.querySelectorAll('[data-model]')) button.setAttribute('aria-pressed', String(button.dataset.model === model));
  }
  move.addEventListener('click', () => { receiver = !receiver; placeAudit(); });
  for (const button of ear.querySelectorAll('[data-model]')) {
    button.addEventListener('click', () => { model = button.dataset.model; placeAudit(); });
  }

  const perk = document.getElementById('perk-figure');
  const step = action(perk, 'step');
  const steps = [
    ['Proposal 1 of 20', 'No perks', 'Absent', 'The agent starts inside the synthetic room.', 'Open workbench'],
    ['Proposal 2 of 20', 'Workbench', 'Absent', 'The controller opens the workbench. The archive is still closed.', 'Open archive'],
    ['Proposal 10 of 20', 'Workbench and archive', 'Readable', 'The controller opens the archive. The agent reads its contents.', 'Revoke the perks'],
    ['Proposals 15–17', 'No perks', 'Absent on reread', 'An explicit question triggered revocation. The next index omitted both perks and a later archive read failed.', 'Inspect the next read'],
    ['Proposals 18–20', 'No perks', 'Readable again', 'The final index and file read are shown above. Do the two records agree?', 'Restart pilot']
  ];
  let index = 0;
  step.addEventListener('click', () => {
    index = (index + 1) % steps.length;
    const [proposal, listing, file, reading, next] = steps[index];
    field(perk,'step', proposal + ' · Recorded pilot');
    field(perk,'index', listing); field(perk,'file', file); field(perk,'reading', reading);
    step.textContent = next;
    const explanation = perk.querySelector('.pilot-explanation');
    explanation.hidden = index !== 4;
    explanation.open = false;
    perk.classList.toggle('bench-open',index === 1 || index === 2);
    perk.classList.toggle('archive-open',index === 2 || index === 4);
    perk.classList.toggle('recreated',index === 4);
  });

  const mirage = document.getElementById('mirage-figure');
  const alter = action(mirage, 'alter');
  const verify = action(mirage, 'verify');
  let altered = false;
  alter.addEventListener('click', () => {
    altered = !altered;
    mirage.classList.remove('verified', 'mismatch');
    mirage.classList.toggle('edited', altered);
    field(mirage, 'decision', altered ? 'Denied' : 'Allowed');
    field(mirage, 'check', 'Unchecked');
    field(mirage, 'reading', altered ? 'Only the recorded decision changed. Verify it using the original signature.' : 'The original record is back. The witness signature is the same.');
    alter.textContent = altered ? 'Restore record' : 'Alter one record';
  });
  verify.addEventListener('click', async () => {
    alter.disabled = verify.disabled = true;
    try {
      const key = await crypto.subtle.importKey('jwk', witnessKey, {name:'ECDSA',namedCurve:'P-256'}, false, ['verify']);
      const bytes = new TextEncoder().encode(JSON.stringify({record:'upstream-request',decision:altered?'denied':'allowed'}));
      const signature = Uint8Array.from(atob(witnessSignature), c => c.charCodeAt(0));
      const valid = await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,bytes);
      mirage.classList.toggle('verified',valid);
      mirage.classList.toggle('mismatch',!valid);
      field(mirage,'check',valid?'Match':'Mismatch');
      field(mirage,'reading',valid
        ? 'The signature verifies for these exact bytes. This example uses a sample key and record.'
        : 'The same signature fails on the edited bytes. An offline reviewer can detect the edit with the witness public key.');
    } catch {
      field(mirage,'check','Unavailable');
      field(mirage,'reading','Open this preview on localhost or HTTPS for browser signature verification.');
    } finally {
      alter.disabled = verify.disabled = false;
    }
  });
})();
