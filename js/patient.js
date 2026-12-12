{
  let S = load();
  const days = nextDays(5);
  const ui = { need: 'all', mode: 'any', pick: {}, sheet: null, typing: false, since: '', q: '', f: {} };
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
  const mine = () => S.appointments.filter((a) => a.status !== 'cancelled' && (a.patient === PATIENT.name || a.account === PATIENT.name)).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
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
    renderFilters();
    $('needs').innerHTML = NEEDS.map((n) => `<button type="button" data-need="${n.id}" class="${n.id === ui.need ? 'on' : ''}" aria-pressed="${n.id === ui.need}"><b>${n.label}</b><span>${n.sub}</span></button>`).join('');
    $('modes').innerHTML = MODES.map(([id, l]) => `<button type="button" data-pmode="${id}" class="${id === ui.mode ? 'on' : ''}" aria-pressed="${id === ui.mode}">${l}</button>`).join('');
  }

  const FILTERS = [['soon', "Disponible aujourd'hui ou demain"], ['s1', 'Sans dépassement (secteur 1)'], ['en', "Parle anglais"]];
  const norm = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function firstSlot(d) { for (const day of days) { const f = freeSlots(S, d, day); if (f.length) return { day: dayKey(day), time: f[0].t, i: days.indexOf(day) }; } return null; }
  function renderFilters() { $('filters').innerHTML = FILTERS.map(([id, l]) => `<button type="button" data-filter="${id}" class="${ui.f[id] ? 'on' : ''}" aria-pressed="${!!ui.f[id]}">${l}</button>`).join(''); }
  function matches(d) {
    const P = PROFILES[d.id];
    if (ui.q) { const hay = norm([d.name, d.spe, ...P.exp, ...P.motifs].join(' ')); if (!norm(ui.q).split(/\s+/).every((w) => hay.includes(w))) return false; }
    if (ui.f.s1 && !P.s1) return false;
    if (ui.f.en && !P.lang.includes('Anglais')) return false;
    if (ui.f.soon) { const f = firstSlot(d); if (!f || f.i > 1) return false; }
    return true;
  }

  function renderDocs() {
    const list = DOCTORS.filter((d) => (ui.q || ui.need === 'all' || d.id === ui.need) && (ui.mode !== 'visio' || d.visio) && matches(d));
    if (!list.length) { $('docs').innerHTML = `<div class="card">Aucun médecin ne correspond à votre recherche. <button type="button" class="btn link" id="clearF">Effacer la recherche et les filtres</button></div>`; return; }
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
          <div class="chips"><span class="chip">Cabinet · ${d.room}</span>${d.visio ? '<span class="chip v">Visio possible</span>' : ''}<span class="chip g">${PROFILES[d.id].s1 ? 'Secteur 1' : 'Secteur 2'} · ${PROFILES[d.id].tarifs[0][1]}</span></div>
          <button type="button" class="btn link prof" data-profile="${d.id}">Voir le profil, les tarifs et l'accès</button></div></div>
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
      <div class="nx"><span>${a.patient !== PATIENT.name ? 'Prochain rendez-vous de ' + esc(a.patient) : 'Votre prochain rendez-vous'}</span><b>${longDay(a.day)} à ${a.time}</b><em>${d.name} · ${place(a, d)}</em></div>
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
        <div class="info"><strong>${a.time} · ${d.name}</strong><br>${place(a, d)}${a.patient !== PATIENT.name ? ` · <b>pour ${esc(a.patient)}</b>` : ''}<br><span class="hint">${esc(a.motif)}</span>
          <button type="button" class="alert-t ${a.alert ? 'on' : ''}" data-alert="${a.id}" aria-pressed="${!!a.alert}">${a.alert ? '🔔 Alerte activée : je serai prévenu(e) si un créneau plus tôt se libère' : '🔕 Me prévenir si un créneau plus tôt se libère'}</button></div>
        <div class="aa">${a.mode === 'visio' ? `<a class="btn teal sm" href="visio.html?rdv=${a.id}">Rejoindre</a>` : ''}<button class="x mv" type="button" data-move="${a.id}">Déplacer</button><button class="x" type="button" data-cancel="${a.id}">Annuler</button></div>
        ${a.offer ? `<div class="offer"><b>Un créneau plus tôt s'est libéré : ${longDay(a.offer.day)} à ${a.offer.time}</b><div><button type="button" class="btn primary sm" data-take="${a.id}">Avancer mon rendez-vous</button><button type="button" class="btn link" data-skip="${a.id}">Non merci</button></div></div>` : ''}</div>`;
    }).join('');
  }

  function renderEspace() {
    $('docList').innerHTML = S.docs.map((x) => `<div class="dline"><span class="dico">📄</span><div class="info"><strong>${esc(x.name)}</strong><br><span class="hint">${esc(x.kind)} · ${esc(x.who)} · ${esc(x.date)}${x.doc ? ' · partagé avec ' + esc(docById(x.doc).short) : ''}</span></div><button type="button" class="x mv" data-viewdoc="${x.id}">Ouvrir</button></div>`).join('');
    $('relList').innerHTML = S.relatives.map((r) => `<div class="dline"><span class="avatar sm2">${esc(r.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2))}</span><div class="info"><strong>${esc(r.name)}</strong><br><span class="hint">${esc(r.rel)}</span></div>${r.id === 'me' ? '' : `<button type="button" class="x" data-delrel="${r.id}">Retirer</button>`}</div>`).join('');
  }

  /* Alerte « créneau plus tôt » : l'assistant Planification surveille les annulations. */
  const earlier = (a) => { const d = docById(a.doc); const out = []; for (const day of days) { const k = dayKey(day); if (k > a.day) break; for (const f of freeSlots(S, d, day)) if (k < a.day || f.t < a.time) out.push(k + '|' + f.t); } return out; };
  function checkAlerts() {
    let changed = false;
    for (const a of mine()) {
      if (!a.alert || a.offer) continue;
      const fresh = earlier(a).filter((x) => !(a.seen || []).includes(x));
      if (!fresh.length) continue;
      const [day, time] = fresh[0].split('|'); a.offer = { day, time }; changed = true;
      S.messages.push({ from: 'doc', doc: a.doc, text: `Bonne nouvelle : un créneau plus tôt s'est libéré, ${fmtDay(day)} à ${time}. Vous pouvez avancer votre rendez-vous depuis « Mes rendez-vous ».`, t: nowTime(), unread: true });
      addLog(S, 'Planification', `Créneau libéré (${docById(a.doc).short}, ${fmtDay(day)} ${time}) proposé à ${a.patient}, qui avait demandé une alerte.`);
    }
    if (changed) save(S);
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
        <div class="lbl">Pour qui&nbsp;?</div>
        <div class="pills">${S.relatives.map((r) => `<button type="button" data-for="${r.id}" class="${s.for === r.id ? 'on' : ''}" aria-pressed="${s.for === r.id}">${esc(r.id === 'me' ? 'Moi' : r.name)}</button>`).join('')}<a class="pl-add" href="#espace" data-close="1">+ Ajouter un proche</a></div>
        <div class="lbl">Avez-vous déjà consulté ce médecin&nbsp;?</div>
        <div class="pills">${[['yes', 'Oui'], ['no', 'Non, c\'est la première fois']].map(([v, l]) => `<button type="button" data-known="${v}" class="${s.known === v ? 'on' : ''}" aria-pressed="${s.known === v}">${l}</button>`).join('')}</div>
        <div class="lbl">Motif de la consultation</div>
        <div class="pills">${PROFILES[d.id].motifs.map((m) => `<button type="button" data-motif="${esc(m)}" class="${s.motif === m ? 'on' : ''}" aria-pressed="${s.motif === m}">${esc(m)}</button>`).join('')}</div>
        <label class="field">Informations pour le médecin (facultatif)<input id="note" type="text" placeholder="Ex. : apporter les résultats de la prise de sang" value="${esc(s.note || '')}"></label>
        <p class="price">${esc(PROFILES[d.id].tarifs[s.mode === 'visio' && PROFILES[d.id].tarifs[1] ? 1 : 0].join(' : '))} · ${esc(PROFILES[d.id].secteur)} · Carte Vitale acceptée</p>
        <p class="od-err" id="bkErr" hidden>Choisissez le motif de la consultation.</p>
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
        <div class="bring"><b>${a.mode === 'visio' ? 'Pour la visio' : 'À apporter'}</b><ul>${a.mode === 'visio' ? '<li>Un endroit calme, avec caméra et micro</li><li>Votre carte Vitale à portée de main</li><li>Vos ordonnances en cours</li>' : '<li>Votre carte Vitale et votre carte de mutuelle</li><li>Vos ordonnances et résultats récents</li><li>Arrivez 5 minutes avant, ' + esc(d.room) + '</li>'}</ul></div>
        <p class="center hint">Vous recevrez un rappel par SMS la veille. Le rendez-vous apparaît déjà dans l'agenda du médecin.</p>
        <button class="btn ghost big" type="button" data-ics="${a.id}">📅 Ajouter à mon agenda</button>
        <a class="btn primary big" href="#suivi" data-close="1">Voir mes rendez-vous</a>
        <button class="btn link" type="button" data-close="1">Fermer</button>`;
    } else if (s.kind === 'profile') {
      const d = docById(s.doc); const P = PROFILES[d.id]; const f = firstSlot(d);
      const H = hoursOf(S, d); const DN = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
      box.innerHTML = `<div class="sum"><div class="avatar" style="background:${d.bg};color:${d.fg}">${d.ini}</div><div><h2 id="sheetTitle">${d.name}</h2><span>${d.spe}</span></div></div>
        <p>${esc(P.bio)}</p>
        <div class="pf"><b>Expertises</b><div class="chips">${P.exp.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div></div>
        <div class="pf"><b>Tarifs</b>${P.tarifs.map(([a, b]) => `<div class="row2"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}<span class="hint">${esc(P.secteur)} · ${esc(CLINIC.vitale)}</span></div>
        <div class="pf"><b>Moyens de paiement</b><span>${esc(CLINIC.pay)}</span></div>
        <div class="pf"><b>Langues parlées</b><span>${esc(P.lang.join(', '))}</span></div>
        <div class="pf"><b>Horaires de consultation</b>${[1, 2, 3, 4, 5].map((i) => `<div class="row2"><span>${DN[i]}</span><span>${(H[i] || []).map(([x, y]) => hm(x) + '–' + hm(y)).join(', ') || 'Pas de consultation'}</span></div>`).join('')}</div>
        <div class="pf"><b>Adresse et accès</b><span>${esc(CLINIC.addr)} · ${esc(d.room)}</span><span class="hint">${esc(CLINIC.access)}</span></div>
        ${f ? `<button type="button" class="btn primary big" data-doc="${d.id}" data-day="${f.day}" data-time="${f.time}">Prendre rendez-vous · ${longDay(f.day)} à ${f.time}</button>` : '<p class="hint">Complet cette semaine.</p>'}
        <button class="btn link" type="button" data-close="1">Fermer</button>`;
    } else if (s.kind === 'viewdoc') {
      const x = S.docs.find((y) => y.id === s.id);
      box.innerHTML = `<h2 id="sheetTitle">${esc(x.name)}</h2><p class="hint">${esc(x.kind)} · ${esc(x.who)} · ${esc(x.date)}${x.doc ? ' · ' + esc(docById(x.doc).name) : ''}</p>
        <div class="docprev"><b>Clinique Lumen</b><span>${esc(x.kind)}</span><i></i><i></i><i class="s"></i><i></i><i class="s"></i><small>Aperçu de démonstration</small></div>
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

  function all() { S = load(); checkAlerts(); renderNeeds(); renderDocs(); renderNext(); renderAppts(); renderMsgs(); renderEspace(); renderOnline(); if (ui.sheet && ui.sheet.kind !== 'done') renderSheet(); }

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
      const forId = ui.need === 'kh' && S.relatives.find((r) => r.id !== 'me') ? S.relatives.find((r) => r.id !== 'me').id : 'me';
      openSheet({ kind: 'book', doc: d.id, day: t.dataset.day, time: t.dataset.time, mode: ui.mode === 'visio' && d.visio ? 'visio' : 'cabinet', for: forId, known: S.appointments.some((x) => x.doc === d.id && x.account === PATIENT.name) ? 'yes' : '' });
    }
    else if (ui.sheet && ui.sheet.kind === 'book' && (t.dataset.mode || t.dataset.for || t.dataset.known || t.dataset.motif)) {
      const s = ui.sheet; s.note = $('note').value;
      if (t.dataset.mode) s.mode = t.dataset.mode; if (t.dataset.for) s.for = t.dataset.for; if (t.dataset.known) s.known = t.dataset.known; if (t.dataset.motif) s.motif = t.dataset.motif;
      renderSheet();
    }
    else if (t.dataset.filter) { ui.f[t.dataset.filter] = !ui.f[t.dataset.filter]; renderNeeds(); renderDocs(); }
    else if (t.id === 'clearF') { ui.f = {}; ui.q = ''; $('q').value = ''; ui.need = 'all'; ui.mode = 'any'; renderNeeds(); renderDocs(); }
    else if (t.dataset.profile) openSheet({ kind: 'profile', doc: t.dataset.profile });
    else if (t.dataset.viewdoc) openSheet({ kind: 'viewdoc', id: t.dataset.viewdoc });
    else if (t.dataset.delrel) { S = load(); S.relatives = S.relatives.filter((r) => r.id !== t.dataset.delrel); save(S); all(); }
    else if (t.dataset.ics) ics(S.appointments.find((x) => x.id === t.dataset.ics));
    else if (t.dataset.alert) {
      S = load(); const a = S.appointments.find((x) => x.id === t.dataset.alert); a.alert = !a.alert; a.seen = a.alert ? earlier(a) : []; delete a.offer;
      if (a.alert) addLog(S, 'Planification', `Alerte activée : ${a.patient} veut avancer son RDV avec ${docById(a.doc).short} si un créneau se libère.`);
      save(S); all(); toast(a.alert ? 'Alerte activée' : 'Alerte désactivée');
    }
    else if (t.dataset.take) {
      S = load(); const a = S.appointments.find((x) => x.id === t.dataset.take); const o = a.offer;
      if (!freeSlots(S, docById(a.doc), new Date(o.day + 'T12:00')).some((f) => f.t === o.time)) { delete a.offer; save(S); all(); toast('Ce créneau vient d\'être pris.'); return; }
      const from = fmtDay(a.day) + ' ' + a.time; a.day = o.day; a.time = o.time; delete a.offer; a.alert = false;
      addLog(S, 'Planification', `${a.patient} a avancé son RDV avec ${docById(a.doc).short} : ${from} → ${fmtDay(a.day)} ${a.time}.`);
      save(S); ui.sheet = { kind: 'done', appt: a, moved: true }; all(); openSheet(ui.sheet);
    }
    else if (t.dataset.skip) { S = load(); const a = S.appointments.find((x) => x.id === t.dataset.skip); a.seen = (a.seen || []).concat(a.offer.day + '|' + a.offer.time); delete a.offer; save(S); all(); }
    else if (t.id === 'confirm') {
      S = load(); const s = ui.sheet; const d = docById(s.doc);
      if (!s.motif) { $('bkErr').hidden = false; $('bkErr').scrollIntoView({ block: 'center' }); return; }
      const rel = S.relatives.find((r) => r.id === s.for) || S.relatives[0];
      if (S.appointments.some((x) => x.doc === d.id && x.day === s.day && x.time === s.time && x.status !== 'cancelled')) { toast('Ce créneau vient d\'être pris, choisissez-en un autre.'); closeSheet(); all(); return; }
      const a = { id: 'r' + Date.now().toString(36), doc: d.id, day: s.day, time: s.time, mode: s.mode, motif: s.motif, newp: s.known === 'no', note: $('note').value.trim(), patient: rel.name, account: PATIENT.name, status: 'confirmed', created: Date.now() };
      S.appointments.push(a);
      addLog(S, 'Planification', `Nouveau RDV : ${rel.name} avec ${d.short}, ${fmtDay(a.day)} ${a.time} (${a.mode}) · ${a.motif}${a.newp ? ' · nouveau patient' : ''}.`);
      addLog(S, 'Rappels', `Rappel SMS programmé la veille du RDV de ${rel.name}.`);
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

  $('q').addEventListener('input', () => { ui.q = $('q').value.trim(); renderDocs(); });
  $('addRel').addEventListener('submit', (e) => {
    e.preventDefault(); const v = $('relName').value.trim(); if (!v) { $('relName').focus(); return; }
    S = load(); S.relatives.push({ id: 'p' + Date.now().toString(36), name: v, rel: 'Proche' }); save(S); $('relName').value = ''; all(); toast(v + ' a été ajouté(e) à vos proches');
  });
  $('upload').addEventListener('change', () => {
    const f = $('upload').files[0]; if (!f) return;
    S = load(); S.docs.unshift({ id: 'd' + Date.now().toString(36), name: f.name, kind: 'Ajouté par vous', doc: 'sb', date: "aujourd'hui", who: PATIENT.name });
    addLog(S, 'Accueil', `${PATIENT.name} a ajouté un document (${f.name}) partagé avec ${docById('sb').short}.`);
    save(S); $('upload').value = ''; all(); toast('Document ajouté et partagé avec votre médecin traitant');
  });
  /* Fichier agenda (.ics) pour ajouter le RDV à Google Agenda, Outlook ou l'agenda du téléphone. */
  function ics(a) {
    const d = docById(a.doc); const dt = (k, t) => k.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
    const end = hm(toH(a.time) + slotOf(S, d) / 60);
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Clinique Lumen//Demo//FR', 'BEGIN:VEVENT', 'UID:' + a.id + '@clinique-lumen.demo', 'DTSTAMP:' + dt(dayKey(new Date()), '00:00'), 'DTSTART:' + dt(a.day, a.time), 'DTEND:' + dt(a.day, end),
      'SUMMARY:RDV ' + d.name + ' (' + a.motif + ')', 'LOCATION:' + (a.mode === 'visio' ? 'Visio' : CLINIC.addr + ' - ' + d.room), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const el = document.createElement('a'); el.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); el.download = 'rendez-vous-clinique.ics'; el.click();
    toast('Fichier agenda téléchargé');
  }
  window.addEventListener('storage', all);
  if (location.hash === '#suivi' || location.hash === '#suivi-msg') markRead();
  setInterval(renderOnline, 5000);
  all();
}
