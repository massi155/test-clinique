{
  let S = load();
  const days = nextDays(5);
  const ui = { need: 'all', mode: 'any', pick: {}, sheet: null, typing: false, since: '' };
  const $ = (id) => document.getElementById(id);

  const NEEDS = [
    { id: 'all', label: 'Je ne sais pas', sub: 'Voir tous les médecins' },
    { id: 'sb', label: 'Problème courant', sub: 'Rhume, douleur, certificat · généraliste' },
    { id: 'kh', label: 'Pour mon enfant', sub: 'Pédiatre' },
    { id: 'ml', label: 'Cœur, tension', sub: 'Cardiologue' },
    { id: 'im', label: 'Peau', sub: 'Dermatologue' },
    { id: 'an', label: 'Suivi gynécologique', sub: 'Gynécologue' }
  ];
  const MODES = [['any', 'Peu importe'], ['cabinet', 'Au cabinet'], ['visio', 'En visio']];
  const QUICK = ['Fièvre', 'Toux', 'Mal de gorge', 'Mon enfant est malade', 'Problème de peau', "Renouvellement d'ordonnance"];
  const SINCE = ["Aujourd'hui", '2 à 7 jours', "Plus d'une semaine"];
  const MSG_QUICK = ["J'ai besoin d'une ordonnance", 'Je voudrais un rendez-vous', 'Merci docteur'];

  const longDay = (k) => { const s = fmtDay(k); return s[0].toUpperCase() + s.slice(1); };
  const mine = () => S.appointments.filter((a) => a.status !== 'cancelled' && a.patient === PATIENT.name).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
  const place = (a, d) => (a.mode === 'visio' ? 'En visio' : 'Au cabinet · ' + d.room);
  const ICON_OK = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3 3 7-7"/></svg>';

  function toast(t) {
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = t;
    document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
  }

  $('range').textContent = 'Disponibilités du ' + fmtDay(dayKey(days[0])) + ' au ' + fmtDay(dayKey(days[4])) + ', selon le planning de chaque médecin.';
  $('quick').innerHTML = QUICK.map((q) => `<button type="button" data-quick="${esc(q)}">${esc(q)}</button>`).join('');
  function renderSince() { $('since').innerHTML = SINCE.map((x) => `<button type="button" data-since="${esc(x)}" class="${ui.since === x ? 'on' : ''}" aria-pressed="${ui.since === x}">${esc(x)}</button>`).join(''); }
  renderSince();
  $('msgQuick').innerHTML = MSG_QUICK.map((q) => `<button type="button" data-msgq="${esc(q)}">${esc(q)}</button>`).join('');

  function renderNeeds() {
    $('needs').innerHTML = NEEDS.map((n) => `<button type="button" data-need="${n.id}" class="${n.id === ui.need ? 'on' : ''}" aria-pressed="${n.id === ui.need}"><b>${n.label}</b><span>${n.sub}</span></button>`).join('');
    $('modes').innerHTML = MODES.map(([id, l]) => `<button type="button" data-pmode="${id}" class="${id === ui.mode ? 'on' : ''}" aria-pressed="${id === ui.mode}">${l}</button>`).join('');
  }

  function renderDocs() {
    const list = DOCTORS.filter((d) => (ui.need === 'all' || d.id === ui.need) && (ui.mode !== 'visio' || d.visio));
    if (!list.length) { $('docs').innerHTML = '<div class="card">Ce médecin ne consulte pas en visio. Choisissez « Au cabinet » ou « Peu importe ».</div>'; return; }
    $('docs').innerHTML = list.map((d) => {
      let first = null;
      for (const day of days) { const f = freeSlots(S, d, day); if (f.length) { first = { day: dayKey(day), time: f[0].t }; break; } }
      const pk = ui.pick[d.id];
      let picker = '';
      if (pk) {
        const pills = days.map((day) => {
          const k = dayKey(day); const n = freeSlots(S, d, day).length;
          return `<button type="button" class="dpill ${k === pk ? 'on' : ''}" data-pday="${k}" data-doc="${d.id}" ${n ? '' : 'disabled'}><b>${DAYS[day.getDay()]} ${day.getDate()}</b><span>${n ? n + ' libres' : 'complet'}</span></button>`;
        }).join('');
        const slots = freeSlots(S, d, new Date(pk + 'T12:00'));
        picker = `<div class="picker"><div class="dpills">${pills}</div>
          <div class="slots">${slots.map((s) => `<button type="button" class="slot" data-doc="${d.id}" data-day="${pk}" data-time="${s.t}">${s.t}</button>`).join('') || '<span class="hint">Plus de créneau ce jour-là.</span>'}</div></div>`;
      }
      return `<article class="card doc2">
        <div class="who"><div class="avatar" style="background:${d.bg};color:${d.fg}">${d.ini}</div>
          <div><div class="name">${d.name}</div><div class="spe">${d.spe}</div>
          <div class="chips"><span class="chip">Cabinet · ${d.room}</span>${d.visio ? '<span class="chip v">Visio possible</span>' : ''}</div></div></div>
        <div class="acts">
          ${first ? `<button type="button" class="btn primary big" data-doc="${d.id}" data-day="${first.day}" data-time="${first.time}"><span>Premier créneau</span>${longDay(first.day)} à ${first.time}</button>` : '<span class="hint">Complet cette semaine</span>'}
          <button type="button" class="btn ghost" data-toggle="${d.id}" aria-expanded="${!!pk}">${pk ? 'Masquer les horaires' : 'Choisir une autre heure'}</button>
        </div>
        ${picker}</article>`;
    }).join('');
  }

  function renderNext() {
    const a = mine()[0];
    const n = mine().length;
    const un = S.messages.filter((m) => m.unread).length;
    $('tileSuivi').textContent = un ? un + ' nouveau' + (un > 1 ? 'x messages' : ' message') + ' du médecin' : n ? n + ' rendez-vous à venir · messages' : 'Suivi, ordonnances, questions au médecin';
    document.querySelector('.tile[href="#suivi"]').classList.toggle('has-new', !!un);
    if (!a) { $('nextCard').innerHTML = ''; return; }
    const d = docById(a.doc);
    $('nextCard').innerHTML = `<div class="nextc"><div class="avatar" style="background:${d.bg};color:${d.fg}">${d.ini}</div>
      <div class="nx"><span>Votre prochain rendez-vous</span><b>${longDay(a.day)} à ${a.time}</b><em>${d.name} · ${place(a, d)}</em></div>
      ${a.mode === 'visio' ? `<a class="btn teal" href="visio.html?rdv=${a.id}">Rejoindre la visio</a>` : ''}
      <button type="button" class="btn ghost" data-move="${a.id}">Déplacer</button>
      <button type="button" class="btn ghost" data-cancel="${a.id}">Annuler</button></div>`;
  }

  function renderAppts() {
    const list = mine();
    if (!list.length) { $('appts').innerHTML = '<p class="hint">Aucun rendez-vous à venir. <a href="#rdv">Prendre rendez-vous</a></p>'; return; }
    $('appts').innerHTML = list.map((a) => {
      const d = docById(a.doc); const dt = new Date(a.day + 'T12:00');
      return `<div class="appt"><div class="cal">${dt.getDate()}<small>${MONTHS[dt.getMonth()].toUpperCase()}</small></div>
        <div class="info"><strong>${a.time} · ${d.name}</strong><br>${place(a, d)}</div>
        <div class="aa">${a.mode === 'visio' ? `<a class="btn teal sm" href="visio.html?rdv=${a.id}">Rejoindre</a>` : ''}<button class="x mv" type="button" data-move="${a.id}">Déplacer</button><button class="x" type="button" data-cancel="${a.id}">Annuler</button></div></div>`;
    }).join('');
  }

  function renderMsgs() {
    $('msgs').innerHTML = S.messages.map((m) => `<div class="bub ${m.from} ${m.unread ? 'unread' : ''}">${m.from === 'doc' ? `<strong class="who">${esc(docById(m.doc || 'sb').name)}</strong>` : ''}${m.re ? `<em class="re">En réponse à vos symptômes : « ${esc(m.re)} »</em>` : ''}<div>${esc(m.text)}</div>${m.file ? `<span class="file">📄 ${esc(m.file)}</span>` : ''}${m.visio ? `<a class="btn teal sm vlink" href="visio.html?q=${esc(m.visio)}">Rejoindre la visio</a>` : ''}<time>${m.t}</time></div>`).join('') + (ui.typing ? '<div class="typing">Dr Benali est en train d\'écrire…</div>' : '');
    $('msgs').scrollTop = 1e6;
  }

  function renderOnline() {
    const busy = new Set(S.queue.filter((q) => q.status === 'incall' || q.status === 'assigned').map((q) => q.doc));
    const on = DOCTORS.filter((d) => d.visio && !busy.has(d.id)).length;
    const wait = Math.max(2, S.queue.filter((q) => q.status === 'waiting').length * 2);
    const txt = `${on} médecin${on > 1 ? 's' : ''} disponible${on > 1 ? 's' : ''} · environ ${wait} min d'attente`;
    $('wait').textContent = txt; $('visioWait').textContent = 'Pour plus de détails · environ ' + wait + ' min d\'attente';
  }

  /* ---------- Fenêtre de confirmation (bas d'écran sur mobile) ---------- */
  function openSheet(s) { ui.sheet = s; renderSheet(); $('sheet').hidden = false; document.body.style.overflow = 'hidden'; setTimeout(() => { const f = $('sheetBox').querySelector('button.primary, .btn.primary'); if (f) f.focus(); }, 30); }
  function closeSheet() { ui.sheet = null; $('sheet').hidden = true; document.body.style.overflow = ''; }

  function renderSheet() {
    const s = ui.sheet; if (!s) return; const box = $('sheetBox');
    if (s.kind === 'book') {
      const d = docById(s.doc);
      box.innerHTML = `<h2 id="sheetTitle">Confirmer votre rendez-vous</h2>
        <div class="sum"><div class="avatar" style="background:${d.bg};color:${d.fg}">${d.ini}</div><div><b>${d.name}</b><span>${d.spe}</span></div></div>
        <div class="when">${longDay(s.day)} à ${s.time}</div>
        ${d.visio ? `<div class="lbl">Comment souhaitez-vous consulter&nbsp;?</div>
        <div class="seg"><button type="button" data-mode="cabinet" class="${s.mode === 'cabinet' ? 'on' : ''}" aria-pressed="${s.mode === 'cabinet'}">Au cabinet<small>${d.room}</small></button><button type="button" data-mode="visio" class="${s.mode === 'visio' ? 'on' : ''}" aria-pressed="${s.mode === 'visio'}">En visio<small>depuis chez vous</small></button></div>`
        : `<div class="lbl">Au cabinet · ${d.room} (ce médecin ne consulte pas en visio)</div>`}
        <label class="field">Motif (facultatif)<input id="motif" type="text" placeholder="Ex. : contrôle annuel" value="${esc(s.motif || '')}"></label>
        <button class="btn primary big" type="button" id="confirm">Confirmer le rendez-vous</button>
        <button class="btn link" type="button" data-close="1">Retour</button>`;
    } else if (s.kind === 'move') {
      const a = S.appointments.find((x) => x.id === s.id); const d = docById(a.doc);
      const pills = days.map((day) => { const k = dayKey(day); const n = freeSlots(S, d, day).length; return `<button type="button" class="dpill ${k === s.day ? 'on' : ''}" data-mday="${k}" ${n ? '' : 'disabled'}><b>${DAYS[day.getDay()]} ${day.getDate()}</b><span>${n ? n + ' libres' : 'complet'}</span></button>`; }).join('');
      const slots = freeSlots(S, d, new Date(s.day + 'T12:00'));
      box.innerHTML = `<h2 id="sheetTitle">Déplacer votre rendez-vous</h2>
        <p class="hint">Actuellement : <b>${longDay(a.day)} à ${a.time}</b> avec ${d.name}. Choisissez un nouvel horaire :</p>
        <div class="dpills">${pills}</div>
        <div class="slots">${slots.map((x) => `<button type="button" class="slot" data-mtime="${x.t}">${x.t}</button>`).join('') || '<span class="hint">Plus de créneau ce jour-là.</span>'}</div>
        <button class="btn link" type="button" data-close="1">Garder l'horaire actuel</button>`;
    } else if (s.kind === 'done') {
      const a = s.appt; const d = docById(a.doc);
      box.innerHTML = `<div class="okbig">${ICON_OK}</div><h2 id="sheetTitle" class="center">${s.moved ? 'C\'est déplacé' : 'C\'est réservé'}&nbsp;!</h2>
        <p class="center">${d.name}<br><b>${longDay(a.day)} à ${a.time}</b><br>${place(a, d)}</p>
        <p class="center hint">Vous recevrez un SMS de rappel la veille. Le rendez-vous apparaît déjà dans l'agenda du médecin.</p>
        <a class="btn primary big" href="#suivi" data-close="1">Voir mes rendez-vous</a>
        <button class="btn link" type="button" data-close="1">Fermer</button>`;
    } else if (s.kind === 'cancel') {
      const a = S.appointments.find((x) => x.id === s.id); const d = docById(a.doc);
      box.innerHTML = `<h2 id="sheetTitle">Annuler ce rendez-vous&nbsp;?</h2>
        <p>${d.name}<br><b>${longDay(a.day)} à ${a.time}</b></p>
        <p class="hint">Le créneau sera proposé à un autre patient en attente.</p>
        <button class="btn danger big primary" type="button" id="doCancel">Oui, annuler</button>
        <button class="btn link" type="button" data-close="1">Non, garder</button>`;
    }
  }

  function all() { S = load(); renderNeeds(); renderDocs(); renderNext(); renderAppts(); renderMsgs(); renderOnline(); if (ui.sheet && ui.sheet.kind !== 'done') renderSheet(); }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, a[data-close]'); if (!t) return;
    if (t.dataset.close) { closeSheet(); return; }
    if (t.dataset.need) { ui.need = t.dataset.need; ui.pick = {}; renderNeeds(); renderDocs(); }
    else if (t.dataset.pmode) { ui.mode = t.dataset.pmode; renderNeeds(); renderDocs(); }
    else if (t.dataset.toggle) {
      const id = t.dataset.toggle;
      if (ui.pick[id]) delete ui.pick[id];
      else { const d = docById(id); const day = days.find((x) => freeSlots(S, d, x).length) || days[0]; ui.pick[id] = dayKey(day); }
      renderDocs();
    }
    else if (t.dataset.pday) { ui.pick[t.dataset.doc] = t.dataset.pday; renderDocs(); }
    else if (t.dataset.time) {
      const d = docById(t.dataset.doc);
      openSheet({ kind: 'book', doc: d.id, day: t.dataset.day, time: t.dataset.time, mode: ui.mode === 'visio' && d.visio ? 'visio' : 'cabinet' });
    }
    else if (t.dataset.mode && ui.sheet) { ui.sheet.motif = $('motif').value; ui.sheet.mode = t.dataset.mode; renderSheet(); }
    else if (t.id === 'confirm') {
      S = load(); const s = ui.sheet; const d = docById(s.doc);
      if (S.appointments.some((x) => x.doc === d.id && x.day === s.day && x.time === s.time && x.status !== 'cancelled')) { toast('Ce créneau vient d\'être pris, choisissez-en un autre.'); closeSheet(); all(); return; }
      const a = { id: 'r' + Date.now().toString(36), doc: d.id, day: s.day, time: s.time, mode: s.mode, motif: $('motif').value.trim() || 'Consultation', patient: PATIENT.name, status: 'confirmed', created: Date.now() };
      S.appointments.push(a);
      addLog(S, 'Planification', `Nouveau RDV : ${PATIENT.name} avec ${d.short}, ${fmtDay(a.day)} ${a.time} (${a.mode}).`);
      addLog(S, 'Rappels', `Rappel SMS programmé la veille du RDV de ${PATIENT.name}.`);
      save(S); ui.sheet = { kind: 'done', appt: a }; ui.pick = {}; all(); renderSheet();
    }
    else if (t.dataset.cancel) openSheet({ kind: 'cancel', id: t.dataset.cancel });
    else if (t.dataset.move) {
      const a = S.appointments.find((x) => x.id === t.dataset.move); const d = docById(a.doc);
      const day = days.find((x) => freeSlots(S, d, x).length) || days[0];
      openSheet({ kind: 'move', id: a.id, day: dayKey(day) });
    }
    else if (t.dataset.mday) { ui.sheet.day = t.dataset.mday; renderSheet(); }
    else if (t.dataset.mtime) {
      S = load(); const a = S.appointments.find((x) => x.id === ui.sheet.id); const d = docById(a.doc);
      const from = fmtDay(a.day) + ' ' + a.time; a.day = ui.sheet.day; a.time = t.dataset.mtime;
      addLog(S, 'Planification', `${PATIENT.name} a déplacé son RDV avec ${d.short} : ${from} → ${fmtDay(a.day)} ${a.time}.`);
      addLog(S, 'Rappels', `Rappel SMS mis à jour pour ${PATIENT.name}.`);
      save(S); ui.sheet = { kind: 'done', appt: a, moved: true }; all(); renderSheet();
    }
    else if (t.id === 'doCancel') {
      S = load(); const a = S.appointments.find((x) => x.id === ui.sheet.id); closeSheet(); if (!a) return;
      a.status = 'cancelled';
      addLog(S, 'Planification', `Annulation : ${docById(a.doc).short} ${fmtDay(a.day)} ${a.time}. Créneau proposé à la liste d'attente.`);
      save(S); all(); toast('Rendez-vous annulé');
    }
    else if (t.dataset.quick) { const r = $('reason'); r.value = r.value.trim() ? r.value.trim().replace(/[.,;]?$/, ', ') + t.dataset.quick.toLowerCase() : t.dataset.quick; r.focus(); $('odErr').hidden = true; }
    else if (t.dataset.since) { ui.since = ui.since === t.dataset.since ? '' : t.dataset.since; renderSince(); }
    else if (t.id === 'sendSym') sendSymptoms();
    else if (t.id === 'goVisio' || t.id === 'goVisio2') startVisio();
    else if (t.id === 'careAgain') { $('careDone').hidden = true; $('careForm').hidden = false; $('reason').focus(); }
    else if (t.dataset.msgq) { $('msg').value = t.dataset.msgq; $('send').requestSubmit(); }
    else if (t.id === 'reset') reset();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.sheet) closeSheet(); });
  /* Les nouveaux messages du médecin sont marqués « lus » quand le patient ouvre ses messages. */
  function markRead() { S = load(); if (!S.messages.some((m) => m.unread)) return; setTimeout(() => { S = load(); S.messages.forEach((m) => { delete m.unread; }); save(S); all(); }, 2500); }
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href="#suivi"], a[href="#suivi-msg"]'); if (a) markRead(); });

  /* ---------- Un souci de santé : message de symptômes OU visio ---------- */
  function motif() { const v = $('reason').value.trim(); return v ? v + (ui.since ? ' (depuis : ' + ui.since.toLowerCase() + ')' : '') : ''; }
  function startVisio() {
    S = load();
    const reason = motif() || 'Consultation rapide';
    const q = { id: 'q' + Date.now().toString(36), name: PATIENT.name, reason, since: Date.now(), status: 'waiting', me: true };
    S.queue.push(q);
    addLog(S, 'Accueil', `Demande de visio de ${PATIENT.name} : « ${reason} ».`);
    save(S);
    location.href = 'visio.html?q=' + q.id;
  }
  function sendSymptoms() {
    const text = $('reason').value.trim();
    if (!text) { $('odErr').hidden = false; $('reason').focus(); return; }
    S = load();
    const t = triage(text);
    S.symptoms.unshift({ id: 's' + Date.now().toString(36), name: PATIENT.name, text, since: ui.since, at: Date.now(), status: 'new', me: true });
    S.stats.acc++;
    addLog(S, 'Accueil', `Symptômes reçus par message de ${PATIENT.name} : priorité ${t.prio.toLowerCase()}. ${t.note}`);
    save(S);
    $('reason').value = ''; ui.since = ''; renderSince(); $('odErr').hidden = true;
    $('careForm').hidden = true; $('careDone').hidden = false; $('careDone').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  $('ondemand').addEventListener('submit', (e) => { e.preventDefault(); sendSymptoms(); });
  $('reason').addEventListener('input', () => { $('odErr').hidden = true; });

  $('send').addEventListener('submit', (e) => {
    e.preventDefault(); const v = $('msg').value.trim(); if (!v) return;
    S = load(); S.messages.push({ from: 'me', doc: 'sb', text: v, t: nowTime() }); save(S); $('msg').value = '';
    ui.typing = true; renderMsgs();
    setTimeout(() => {
      S = load(); ui.typing = false;
      const r = /rdv|rendez|dispo/i.test(v) ? "Vous pouvez réserver directement un créneau dans mon planning, l'assistant s'occupe du reste."
        : /ordonnance|renouvel/i.test(v) ? "Je vous prépare l'ordonnance, elle sera dans vos documents dans la journée."
        : /merci/i.test(v) ? 'Avec plaisir, bonne journée !'
        : 'Bien reçu, je regarde cela entre deux consultations et je vous réponds.';
      S.messages.push({ from: 'doc', doc: 'sb', text: r, t: nowTime() }); save(S); renderMsgs();
    }, 2200);
  });

  window.addEventListener('storage', all);
  if (location.hash === '#suivi' || location.hash === '#suivi-msg') markRead();
  setInterval(renderOnline, 5000);
  all();
}
