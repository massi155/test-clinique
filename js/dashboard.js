{
  const $ = (id) => document.getElementById(id);
  let S = load();
  const ui = { day: null, lastLog: '', tab: 'journee', edtDay: null, edtDoc: 'sb', hrsFor: null, gm: null };
  const ME_KEY = 'clinique-demo-me';
  let ME = 'sb'; try { ME = localStorage.getItem(ME_KEY) || 'sb'; } catch (e) {}
  const NAMES = ['M. Durand', 'Mme Petit', 'Lucas M., 6 ans', 'Mme Roux', 'M. Garcia', 'Emma L.', 'M. Bernard', 'Mme Fontaine', 'Hugo P.', 'Mme Leroy', 'M. Morel', 'Chloé A.', 'M. Lambert', 'Mme Girard', 'Nathan B.', 'Mme Chevalier'];
  const KIDS = ['Lucas M., 6 ans', 'Inès T., 3 ans', 'Adam K., 9 ans', 'Jade R., 18 mois', 'Noah P., 5 ans', 'Léna B., 11 ans', 'Sacha D., 2 ans', 'Rose F., 7 ans'];
  const MOTIFS = { sb: ['Suivi', 'Douleur au dos', 'Renouvellement', 'Certificat sport', 'Bilan sanguin'], ml: ['Contrôle tension', 'ECG', 'Palpitations'], im: ['Grain de beauté', 'Eczéma', 'Acné'], kh: ['Vaccin', 'Fièvre', 'Bilan de croissance'], an: ['Suivi de grossesse', 'Frottis', 'Contraception'] };
  const ST = { arrived: 'En salle d\'attente', incall: 'En consultation', done: 'Terminé' };
  const AG = [
    { id: 'plan', name: 'Assistant Planification', tint: 'rgba(61,123,255,.55)', unit: 'RDV placés', role: 'Range chaque rendez-vous chez le bon médecin et remplit les créneaux annulés.' },
    { id: 'acc', name: 'Assistant Accueil', tint: 'rgba(20,184,159,.6)', unit: 'demandes triées', role: "Lit le motif du patient, repère les urgences et choisit la bonne spécialité." },
    { id: 'rap', name: 'Assistant Rappels', tint: 'rgba(255,170,60,.55)', unit: 'messages envoyés', role: 'Envoie les confirmations et les rappels SMS la veille du rendez-vous.' },
    { id: 'vis', name: 'Assistant Visio', tint: 'rgba(122,77,255,.6)', unit: 'visios lancées', role: "Gère la salle d'attente visio et propose le médecin libre le plus adapté." }
  ];
  const AGENT_OF = { Planification: 'plan', Accueil: 'acc', Rappels: 'rap', Visio: 'vis' };
  const COLORS = { Planification: '#9cbcff', Accueil: '#7ff0d9', Rappels: '#ffd27a', Visio: '#c7b3ff', Système: '#d4def5' };
  const on = (id) => !S.agentsOff[id];

  function planDays() { const t = new Date(); const ds = nextDays(5); if (dayKey(ds[0]) !== dayKey(t)) return ds; return ds; }
  ui.day = dayKey(planDays()[0]);

  function stats() {
    const today = planDays()[0]; let total = 0, used = 0, online = 0;
    for (const d of DOCTORS) for (const s of daySlots(S, d, today)) { total++; if (s.taken || s.appt) used++; if (s.appt) online++; }
    return { total, used, online, rate: total ? Math.round(used / total * 100) : 0 };
  }

  function visits() {
    const date = planDays()[0]; const k = dayKey(date); const out = [];
    const docs = ME === 'acc' ? DOCTORS : [docById(ME)];
    if (!S.visits) S.visits = {};
    for (const d of docs) for (const sl of daySlots(S, d, date)) {
      if (!sl.appt && !sl.taken) continue;
      const r = seeded(d.id + k + sl.t + 'p'); const key = d.id + '|' + k + '|' + sl.t;
      const w = who(d, k, sl);
      out.push({ key, d, k, t: sl.t, h: sl.h, mode: sl.mode, online: w.online, appt: sl.appt, name: w.name, motif: w.motif, newp: w.newp, note: w.note, acct: w.acct, st: S.visits[key] || '' });
    }
    return out.sort((a, b) => a.h - b.h || a.d.id.localeCompare(b.d.id));
  }

  const longDay = (k) => { const x = fmtDay(k); return x[0].toUpperCase() + x.slice(1); };
  const edtDocId = () => (ME === 'acc' ? ui.edtDoc : ME);
  function who(d, k, sl) {
    if (sl.appt) return { name: sl.appt.patient, motif: sl.appt.motif, online: !sl.appt.manual, newp: sl.appt.newp, note: sl.appt.note, acct: sl.appt.account && sl.appt.account !== sl.appt.patient ? sl.appt.account : '' };
    const r = seeded(d.id + k + sl.t + 'p'); const L = d.id === 'kh' ? KIDS : NAMES;
    return { name: L[r % L.length], motif: MOTIFS[d.id][r % MOTIFS[d.id].length], online: false };
  }

  function actBtn(v) {
    if (v.st === 'done') return '<span class="stt done">Terminé</span>';
    if (v.st === 'incall') return `<button type="button" class="qb" data-visit="${v.key}" data-to="done">Terminer</button>`;
    if (v.mode === 'visio') return `<button type="button" class="qb teal" data-visit="${v.key}" data-to="incall">Démarrer la visio</button>`;
    if (v.st === 'arrived') return `<button type="button" class="qb" data-visit="${v.key}" data-to="incall">Appeler le patient</button>`;
    return `<button type="button" class="qb ghost" data-visit="${v.key}" data-to="arrived">Patient arrivé</button>`;
  }

  function renderDay() {
    const v = visits(); const date = planDays()[0];
    const isToday = dayKey(date) === dayKey(new Date());
    const left = v.filter((x) => x.st !== 'done');
    const next = left.find((x) => x.st === 'incall') || left[0];
    const doc = ME === 'acc' ? null : docById(ME);
    $('dayTitle').textContent = (ME === 'acc' ? 'Tous les patients' : 'Mes patients') + (isToday ? " aujourd'hui" : ' · ' + fmtDay(dayKey(date)));
    $('dayCount').textContent = left.length + ' à voir · ' + (v.length - left.length) + ' terminé' + (v.length - left.length > 1 ? 's' : '');
    if (!next) $('nextp').innerHTML = '<div class="sh"><h2>Prochain patient</h2></div><div class="empty big">Journée terminée, bravo !</div>';
    else {
      const ini = next.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      $('nextp').innerHTML = `<div class="sh"><h2>${next.st === 'incall' ? 'Patient en cours' : 'Prochain patient'}</h2><span>${isToday ? '' : 'Prochaine journée de consultation'}</span></div>
        <div class="np"><div class="av big">${esc(ini)}</div><div><b>${esc(next.name)}</b><span>${next.t} · ${esc(next.motif)}</span>
        <em class="mode ${next.mode === 'visio' ? 'v' : ''}">${next.mode === 'visio' ? 'En visio' : 'Au cabinet · ' + next.d.room}${ME === 'acc' ? ' · ' + next.d.short : ''}</em>
        ${next.st ? `<em class="stt">${ST[next.st]}</em>` : ''}</div></div>
        <div class="npa">${actBtn(next)}<button type="button" class="qb ghost" data-visit="${next.key}" data-to="done">Marquer absent / reporter</button></div>
        ${next.note ? `<q class="gq">Note du patient : ${esc(next.note)}</q>` : ''}
        <p class="expl">${next.newp ? '<b>Nouveau patient.</b> ' : ''}${next.acct ? 'Rendez-vous pris par ' + esc(next.acct) + '. ' : ''}${next.online ? 'Rendez-vous pris en ligne par le patient. ' : ''}Le dossier et les dernières ordonnances s'ouvrent avec la consultation.</p>`;
    }
    $('dayList').innerHTML = v.length ? v.map((x) => `<div class="drow ${x.st === 'done' ? 'off' : ''} ${x === next ? 'cur' : ''}"><time>${x.t}</time>
      <div class="dtx"><b>${esc(x.name)}${x.online ? '<span class="prio">en ligne</span>' : ''}${x.newp ? '<span class="prio hi">nouveau patient</span>' : ''}</b><span>${esc(x.motif)} · ${x.mode === 'visio' ? 'visio' : 'cabinet'}${ME === 'acc' ? ' · ' + x.d.short : ''}</span></div>${actBtn(x)}<button type="button" class="more" data-slot="${x.key}" aria-label="Modifier le rendez-vous de ${esc(x.t)}">Modifier</button></div>`).join('')
      : '<div class="empty">Pas de consultation prévue ce jour-là.</div>';
  }

  function renderHead() {
    const st = stats(); const waiting = S.queue.filter((q) => q.status === 'waiting').length;
    const d = new Date();
    $('today').textContent = DAYS_LONG[d.getDay()][0].toUpperCase() + DAYS_LONG[d.getDay()].slice(1) + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' · ' + nowTime();
    const who = ME === 'acc' ? 'Bonjour l\'équipe d\'accueil' : 'Bonjour ' + docById(ME).name;
    const mineLeft = visits().filter((x) => x.st !== 'done').length;
    const nsym = S.symptoms.filter((x) => x.status === 'new').length;
    $('headline').textContent = `${who} : ${mineLeft} patient${mineLeft > 1 ? 's' : ''} à voir, ${waiting + nsym} demande${waiting + nsym > 1 ? 's' : ''} de patients en attente.`;
    $('navQ').textContent = (waiting + S.symptoms.filter((x) => x.status === 'new').length) || '';
    const incall = S.queue.filter((q) => q.status === 'incall').length;
    const avg = waiting ? Math.round(S.queue.filter((q) => q.status === 'waiting').reduce((a, q) => a + (Date.now() - q.since), 0) / waiting / 60000) : 0;
    const K = [
      ['Rendez-vous du jour', st.used, st.online + ' pris en ligne'],
      ['Visios en cours', incall, DOCTORS.filter((x) => x.visio).length + ' médecins consultent en visio'],
      ["Patients en attente visio", waiting, waiting ? 'attente moyenne ' + avg + ' min' : 'personne n\'attend'],
      ['Agenda rempli à', st.rate + ' %', (st.total - st.used) + ' créneaux encore libres']
    ];
    $('kpis').innerHTML = K.map(([l, v, dd]) => `<div class="glass kpi"><div class="l">${l}</div><div class="v">${v}</div><div class="d">${dd}</div></div>`).join('');
    $('nbActive').textContent = AG.filter((a) => on(a.id)).length + ' assistants actifs';
  }

  function renderAgents() {
    $('agentList').innerHTML = AG.map((a) => {
      const last = S.log.find((l) => AGENT_OF[l.a] === a.id);
      const act = on(a.id);
      return `<article class="glass agent ${act ? '' : 'paused'}">
        <div class="row"><div class="ic" style="background:${a.tint}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 3v4M9 13h.01M15 13h.01M9.5 16.5h5"/></svg></div>
        <div><div class="nm">${a.name}</div><div class="st" style="color:${act ? '#7ff0d9' : '#ffd27a'}">${act ? '● En marche' : 'En pause'}</div></div>
        <button type="button" class="sw" role="switch" aria-checked="${act}" aria-label="${a.name}" data-agent="${a.id}"></button></div>
        <div class="role">${a.role}</div>
        <div class="n"><b>${S.stats[a.id]}</b> ${a.unit}</div>
        <div class="last">${last ? esc(last.m) : 'En attente de demandes…'}</div></article>`;
    }).join('');
  }

  function renderPlan() {
    const ds = planDays();
    $('days').innerHTML = ds.map((d) => { const k = dayKey(d); return `<button type="button" data-day="${k}" class="${k === ui.day ? 'on' : ''}">${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}</button>`; }).join('');
    const date = new Date(ui.day + 'T12:00'); const H0 = 8, H1 = 19, span = H1 - H0;
    const x = (h) => ((h - H0) / span * 100);
    let html = `<div class="hours"><div style="width:150px;flex:none"></div><div>${Array.from({ length: span }, (_, i) => `<b style="left:${x(H0 + i)}%">${H0 + i}h</b>`).join('')}</div></div>`;
    const n = new Date(); const nowH = n.getHours() + n.getMinutes() / 60;
    const nowLine = ui.day === dayKey(n) && nowH > H0 && nowH < H1 ? `<div class="now" style="left:${x(nowH)}%"></div>` : '';
    for (const d of DOCTORS) {
      const blocks = daySlots(S, d, date).map((s) => {
        const cls = s.appt ? (s.appt.mode === 'visio' ? 'v' : 'c') + (s.appt.manual ? '' : ' mine') : s.taken ? (s.mode === 'visio' ? 'v' : 'c') : s.blocked ? 'blocked' : 'free';
        const label = s.appt ? esc(s.appt.patient) : s.taken ? s.t : '';
        const tip = s.t + (s.appt ? ' · ' + s.appt.patient + ' (' + s.appt.mode + ')' : s.taken ? ' · réservé' : s.blocked ? ' · bloqué' : ' · libre') + ' — toucher pour modifier';
        return `<button type="button" class="blk ${cls}" data-slot="${slotKey(d.id, ui.day, s.t)}" title="${esc(tip)}" aria-label="${esc(d.short + ' ' + tip)}" style="left:${x(s.h)}%;width:calc(${x(s.end) - x(s.h)}% - 3px)">${label}</button>`;
      }).join('');
      html += `<div class="prow"><div class="pname"><strong>${d.short}</strong><br><span>${d.spe}</span></div><div class="track">${blocks || (isOff(S, d.id, ui.day) ? '<span class="offl">Absent</span>' : '')}${nowLine}</div></div>`;
    }
    $('plan').innerHTML = html;
  }

  function renderQueue() {
    const list = S.queue.filter((q) => q.status !== 'done');
    if (!list.length) { $('queue').innerHTML = '<div class="empty">Personne n\'attend en visio pour le moment.</div>'; return; }
    $('queue').innerHTML = list.map((q) => {
      const ini = q.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      const wait = Math.max(1, Math.round((Date.now() - q.since) / 60000));
      const sug = q.sug ? docById(q.sug) : null;
      let btn = '';
      const target = sug || (ME !== 'acc' && docById(ME).visio ? docById(ME) : doctorFreeNow(S));
      if (q.status === 'waiting') btn = target ? `<button type="button" class="qb" data-assign="${q.id}" data-doc="${target.id}">${ME === target.id ? 'Je le prends' : 'Confier à ' + esc(target.short)}</button>` : '<span class="empty">Aucun médecin libre</span>';
      else if (q.status === 'assigned') btn = `<button type="button" class="qb done" disabled>${q.invited ? 'Invité · en attente du patient' : 'Connexion…'}</button>`;
      else btn = `<button type="button" class="qb done" disabled>En visio · ${esc(docById(q.doc).short)}</button>`;
      return `<div class="q"><div class="av">${esc(ini)}</div><div class="tx">
        <b>${esc(q.name)}${q.prio ? `<span class="prio ${q.hi ? 'hi' : ''}">${esc(q.prio)}</span>` : ''}${q.me ? '<span class="prio">en ligne</span>' : ''}</b>
        <span>${esc(q.reason)} · attend depuis ${wait} min</span>
        ${sug && q.status === 'waiting' ? `<em>Conseil de l'assistant : ${esc(sug.name)} (${esc(sug.spe.toLowerCase())})</em>` : ''}</div>${btn}</div>`;
    }).join('');
  }

  /* ---------- Symptômes reçus par message ---------- */
  const ago = (t) => { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? 'il y a ' + m + ' min' : 'il y a ' + Math.round(m / 60) + ' h'; };
  const replier = (sym) => { if (ME !== 'acc') return docById(ME); const t = triage(sym.text); return docById(t.spe) || docById('sb'); };
  function renderSym() {
    const list = S.symptoms.slice().sort((a, b) => (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1) || b.at - a.at).slice(0, 12);
    if (!list.length) { $('symList').innerHTML = '<div class="empty">Aucun message de symptômes.</div>'; return; }
    $('symList').innerHTML = list.map((x) => {
      const t = triage(x.text); const ini = x.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      const done = x.status !== 'new';
      return `<article class="sym ${done ? 'done' : ''} ${t.hi && !done ? 'hi' : ''}"><div class="av">${esc(ini)}</div><div class="tx">
        <b>${esc(x.name)}<span class="prio ${t.hi ? 'hi' : ''}">${esc(t.prio)}</span>${x.me ? '<span class="prio">site patient</span>' : ''}</b>
        <q>${esc(x.text)}</q>
        <span>${x.since ? 'Depuis : ' + esc(x.since.toLowerCase()) + ' · ' : ''}reçu ${ago(x.at)}</span>
        <em>Assistant Accueil : ${esc(t.note)}</em>
        ${done ? `<span class="stt done">${x.status === 'visio' ? 'Visio proposée' : x.status === 'closed' ? 'Classé' : 'Répondu'}${x.by ? ' par ' + esc(docById(x.by).short) : ''}${x.reply ? ' : « ' + esc(x.reply.slice(0, 90)) + (x.reply.length > 90 ? '…' : '') + ' »' : ''}</span>` : ''}</div>
        ${done ? '' : `<div class="sacts"><button type="button" class="qb" data-sym="${x.id}" data-sa="reply">Répondre par message</button><button type="button" class="qb teal" data-sym="${x.id}" data-sa="visio">Proposer une visio</button><button type="button" class="qb ghost" data-sym="${x.id}" data-sa="close">Classer</button></div>`}</article>`;
    }).join('');
  }
  const REPLIES = [
    "Rien d'inquiétant d'après votre description : repos, bonne hydratation, et paracétamol si besoin. Reprenez contact si ça ne passe pas sous 3 jours.",
    'Je préfère vous examiner : prenez rendez-vous en ligne avec moi cette semaine, au cabinet ou en visio.',
    "Je vous prépare une ordonnance, elle sera dans vos documents d'ici ce soir.",
    "Pouvez-vous m'envoyer une photo de la zone concernée dans vos messages ?"
  ];
  function openReply(id) {
    const x = S.symptoms.find((y) => y.id === id); const d = replier(x);
    ui.gm = { sym: id };
    $('gmBox').innerHTML = `<div class="sh"><h2 id="gmTitle">Répondre à ${esc(x.name)}</h2><span>${esc(d.name)}</span></div>
      <q class="gq">${esc(x.text)}</q>
      <div class="rq">${REPLIES.map((r, i) => `<button type="button" data-rq="${i}">${esc(r.split(/[:.]/)[0])}</button>`).join('')}</div>
      <label class="gf">Votre réponse<textarea id="gmReply" rows="4" placeholder="Écrivez votre réponse au patient…"></textarea></label>
      <p class="expl">Le patient la reçoit dans « Mes messages » du site.</p>
      <div class="gbtns"><button type="button" class="qb" data-symsend="${id}">Envoyer la réponse</button><button type="button" class="qb ghost" data-gclose="1">Annuler</button></div>`;
    $('gm').hidden = false; setTimeout(() => $('gmReply').focus(), 30);
  }
  function symAct(id, act, text) {
    S = load(); const x = S.symptoms.find((y) => y.id === id); if (!x) return; const d = replier(x);
    x.by = d.id;
    if (act === 'reply') {
      x.status = 'answered'; x.reply = text;
      if (x.me) S.messages.push({ from: 'doc', doc: d.id, text, t: nowTime(), unread: true, re: x.text.slice(0, 70) + (x.text.length > 70 ? '…' : '') });
      addLog(S, 'Accueil', `${d.short} a répondu par message aux symptômes de ${x.name}.`);
    } else if (act === 'visio') {
      const vd = d.visio ? d : doctorFreeNow(S) || docById('sb'); x.by = vd.id; x.status = 'visio';
      const q = { id: 'q' + Date.now().toString(36), name: x.name, reason: x.text, since: Date.now(), status: 'assigned', doc: vd.id, me: !!x.me, invited: true };
      S.queue.push(q); S.stats.vis++;
      if (x.me) S.messages.push({ from: 'doc', doc: vd.id, text: "J'ai lu vos symptômes. J'aimerais en savoir un peu plus : je vous propose qu'on en parle en visio, je suis disponible maintenant.", t: nowTime(), unread: true, re: x.text.slice(0, 70) + (x.text.length > 70 ? '…' : ''), visio: q.id });
      addLog(S, 'Visio', `${vd.short} propose une visio à ${x.name} suite à ses symptômes. Invitation envoyée.`);
    } else { x.status = 'closed'; addLog(S, 'Accueil', `Message de symptômes de ${x.name} classé par ${d.short}.`); }
    save(S);
  }

  function renderLog() {
    const top = S.log[0] ? S.log[0].t + S.log[0].m : '';
    $('log').innerHTML = S.log.slice(0, 18).map((l, i) => `<div class="${i === 0 && top !== ui.lastLog ? 'new' : ''}"><time>${l.t}</time><div><strong style="color:${COLORS[l.a] || '#fff'}">${esc(l.a)}</strong> · <span>${esc(l.m)}</span></div></div>`).join('');
    ui.lastLog = top;
  }

  function renderBooked() {
    const list = S.appointments.filter((a) => a.status !== 'cancelled').sort((a, b) => b.created - a.created);
    if (!list.length) { $('booked').innerHTML = '<div class="empty">Aucun rendez-vous pris en ligne pour l\'instant. Réservez un créneau depuis la <a href="index.html">vue patient</a> : il apparaîtra ici et dans le planning.</div>'; return; }
    $('booked').innerHTML = `<table class="bk"><thead><tr><th>Patient</th><th>Médecin</th><th>Date</th><th>Mode</th><th>Motif</th></tr></thead><tbody>${list.map((a) => `<tr><td>${esc(a.patient)}</td><td>${esc(docById(a.doc).short)}</td><td>${esc(fmtDay(a.day))} · ${esc(a.time)}</td><td>${a.mode === 'visio' ? 'Visio' : 'Cabinet'}</td><td>${esc(a.motif)}</td></tr>`).join('')}</tbody></table>`;
  }

  /* ---------- Onglets ---------- */
  function renderTabs() {
    document.querySelectorAll('.side-nav .tab').forEach((b) => { b.classList.toggle('on', b.dataset.tab === ui.tab); b.setAttribute('aria-current', b.dataset.tab === ui.tab ? 'page' : 'false'); });
    document.querySelectorAll('.view').forEach((v) => { v.hidden = v.dataset.view !== ui.tab; });
    const waiting = S.queue.filter((q) => q.status === 'waiting').length;
    const nsym = S.symptoms.filter((x) => x.status === 'new').length;
    const al = $('visioAlert'); al.hidden = !waiting && !nsym;
    const parts = [];
    if (nsym) parts.push(`${nsym} message${nsym > 1 ? 's' : ''} de symptômes à lire`);
    if (waiting) parts.push(`${waiting} patient${waiting > 1 ? 's attendent' : ' attend'} en visio`);
    al.innerHTML = `<span class="dot2"></span><b>${parts.join(' · ')}</b><span>Voir les demandes →</span>`;
  }

  /* ---------- Emploi du temps : semaine en cours ---------- */
  const pl = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
  /* Rendez-vous réels qui ne tombent plus dans les horaires (horaires réduits, absence). */
  function orphans(d) {
    return S.appointments.filter((a) => a.doc === d.id && a.status !== 'cancelled' && planDays().some((x) => dayKey(x) === a.day)
      && !daySlots(S, d, new Date(a.day + 'T12:00')).some((y) => y.appt && y.appt.id === a.id));
  }
  function renderEdt() {
    const d = docById(edtDocId()); const ds = planDays();
    const orph = orphans(d);
    $('edtOrph').hidden = !orph.length;
    $('edtOrph').innerHTML = `<b>${pl(orph.length, 'rendez-vous')} à replacer</b><span>Ils tombent en dehors de vos nouveaux horaires ou un jour d'absence.</span>` + orph.map((a) => `<div class="orow"><span>${esc(a.patient)} · ${esc(fmtDay(a.day))} à ${a.time}</span><button type="button" class="qb" data-slot="${slotKey(d.id, a.day, a.time)}" data-sub="move">Déplacer</button><button type="button" class="qb ghost" data-slot="${slotKey(d.id, a.day, a.time)}">Annuler…</button></div>`).join('');
    if (!ui.edtDay) ui.edtDay = dayKey(ds[0]);
    $('edtDocWrap').hidden = ME !== 'acc';
    $('edtWho').textContent = d.name + ' · ' + d.spe;
    $('edtDays').innerHTML = ds.map((x) => {
      const k = dayKey(x); const all = daySlots(S, d, x); const busy = all.filter((y) => y.appt || y.taken).length;
      return `<button type="button" data-eday="${k}" class="${k === ui.edtDay ? 'on' : ''}">${DAYS[x.getDay()]} ${x.getDate()} ${MONTHS[x.getMonth()]}<small>${isOff(S, d.id, k) ? 'absent' : all.length ? busy + ' patients' : 'fermé'}</small></button>`;
    }).join('');
    const k = ui.edtDay; const date = new Date(k + 'T12:00'); const off = isOff(S, d.id, k);
    const sl = daySlots(S, d, date);
    $('dayOff').textContent = off ? 'Je consulte finalement ce jour-là' : 'Je suis absent toute la journée';
    const nR = sl.filter((y) => y.appt || y.taken).length, nL = sl.filter((y) => !y.appt && !y.taken && !y.blocked).length, nB = sl.filter((y) => y.blocked).length;
    $('edtSum').textContent = off ? longDay(k) + ' : absent, aucun patient ne peut réserver.'
      : `${longDay(k)} : ${nR} rendez-vous, ${nL} créneau${nL > 1 ? 'x' : ''} libre${nL > 1 ? 's' : ''}, ${pl(nB, 'bloqué')}.`;
    if (off) { $('edtSlots').innerHTML = '<div class="empty">Journée marquée « absent ». Les rendez-vous de ce jour sont à déplacer avec le secrétariat.</div>'; return; }
    if (!sl.length) { $('edtSlots').innerHTML = '<div class="empty">Pas de consultation ce jour-là. Vous pouvez en ajouter dans « Mes horaires habituels » ci-dessous.</div>'; return; }
    $('edtSlots').innerHTML = sl.map((y) => {
      const w = (y.appt || y.taken) ? who(d, k, y) : null;
      const cls = y.appt || y.taken ? (y.mode === 'visio' ? 'v' : 'c') + (y.appt && !y.appt.manual ? ' mine' : '') : y.blocked ? 'blocked' : 'free';
      return `<button type="button" class="sl ${cls}" data-slot="${slotKey(d.id, k, y.t)}"><time>${y.t}</time><span>${w ? esc(w.name) : y.blocked ? 'Bloqué' : 'Libre'}</span><small>${w ? (y.mode === 'visio' ? 'visio' : 'cabinet') : y.blocked ? 'toucher pour débloquer' : '+ ajouter'}</small></button>`;
    }).join('');
  }

  /* ---------- Emploi du temps : horaires habituels ---------- */
  const OPTS = (() => { const o = []; for (let h = 7; h <= 21; h += 0.25) o.push(h); return o; })();
  const sel = (name, val) => `<select data-h="${name}">${OPTS.map((h) => `<option value="${h}" ${Math.abs(h - val) < 1e-6 ? 'selected' : ''}>${hm(h).replace(':', 'h')}</option>`).join('')}</select>`;
  function renderHrs(force) {
    const d = docById(edtDocId()); if (ui.hrsFor === d.id && !force) return; ui.hrsFor = d.id;
    const H = hoursOf(S, d);
    $('hrs').innerHTML = [1, 2, 3, 4, 5].map((wd) => {
      const r = H[wd] || []; const m = r.find((x) => x[0] < 13); const a = r.find((x) => x[0] >= 13);
      const part = (id, lbl, v, def) => `<label class="hp ${v ? '' : 'offp'}"><input type="checkbox" data-h="${wd}-${id}-on" ${v ? 'checked' : ''}> ${lbl}</label>
        <span class="hr ${v ? '' : 'offp'}">${sel(wd + '-' + id + '-a', (v || def)[0])}<em>à</em>${sel(wd + '-' + id + '-b', (v || def)[1])}</span>`;
      return `<div class="hrow"><b>${DAYS_LONG[wd][0].toUpperCase() + DAYS_LONG[wd].slice(1)}</b>${part('m', 'Matin', m, [9, 12])}${part('a', 'Après-midi', a, [14, 18])}</div>`;
    }).join('') + '<div class="hmsg" id="hmsg" aria-live="polite"></div>';
    $('slotLen').value = String(slotOf(S, d));
  }
  function saveHrs() {
    const d = docById(edtDocId()); const get = (n) => document.querySelector(`[data-h="${n}"]`);
    const out = {};
    for (const wd of [1, 2, 3, 4, 5]) {
      const r = [];
      for (const id of ['m', 'a']) {
        if (!get(`${wd}-${id}-on`).checked) continue;
        const a = +get(`${wd}-${id}-a`).value; const b = +get(`${wd}-${id}-b`).value;
        if (b <= a) { $('hmsg').textContent = `${DAYS_LONG[wd]} : l'heure de fin doit être après l'heure de début.`; $('hmsg').className = 'hmsg err'; return; }
        r.push([a, b]);
      }
      if (r.length === 2 && r[0][1] > r[1][0]) { $('hmsg').textContent = `${DAYS_LONG[wd]} : le matin et l'après-midi se chevauchent.`; $('hmsg').className = 'hmsg err'; return; }
      if (r.length) out[wd] = r;
    }
    S = load(); S.hours = S.hours || {}; S.slotLen = S.slotLen || {};
    S.hours[d.id] = out; S.slotLen[d.id] = +$('slotLen').value;
    addLog(S, 'Planification', `Horaires de ${d.short} modifiés à la main : créneaux recalculés pour les patients.`);
    save(S); renderHrs(true);
    const o = orphans(d);
    $('hmsg').textContent = o.length ? `Horaires enregistrés. Attention : ${o.length > 1 ? o.length + ' rendez-vous tombent' : '1 rendez-vous tombe'} en dehors des nouveaux horaires, voir « à replacer » plus haut.` : 'Horaires enregistrés. Les patients voient déjà les nouveaux créneaux.';
    $('hmsg').className = o.length ? 'hmsg err' : 'hmsg ok';
  }

  /* ---------- Fenêtre « modifier un créneau » ---------- */
  function slotInfo(key) {
    const [did, k, t] = key.split('|'); const d = docById(did);
    let sl = daySlots(S, d, new Date(k + 'T12:00')).find((x) => x.t === t);
    if (!sl) { const appt = S.appointments.find((a) => a.doc === did && a.day === k && a.time === t && a.status !== 'cancelled'); if (appt) sl = { t, appt, taken: false, blocked: false, mode: appt.mode, orphan: true }; }
    return { d, k, t, sl };
  }
  function openGm(key, sub) { ui.gm = { key, sub: sub || '' }; renderGm(); $('gm').hidden = false; setTimeout(() => { const f = $('gmBox').querySelector('input, .qb'); if (f) f.focus(); }, 30); }
  function closeGm() { ui.gm = null; $('gm').hidden = true; }
  function renderGm() {
    const { d, k, t, sl } = slotInfo(ui.gm.key);
    if (!sl) { closeGm(); return; }
    const head = `<div class="sh"><h2 id="gmTitle">${longDay(k)} · ${t}</h2><span>${esc(d.name)}</span></div>`;
    let body = '';
    if (sl.appt || sl.taken) {
      const w = who(d, k, sl);
      if (ui.gm.sub === 'move') {
        const opts = planDays().map((x) => { const f = freeSlots(S, d, x); return f.length ? `<optgroup label="${longDay(dayKey(x))}">${f.map((y) => `<option value="${dayKey(x)}|${y.t}">${longDay(dayKey(x))} à ${y.t}</option>`).join('')}</optgroup>` : ''; }).join('');
        body = `<p class="gp"><b>${esc(w.name)}</b> · ${esc(w.motif)}</p>
          <label class="gf">Nouveau créneau libre<select id="gmTo">${opts}</select></label>
          <p class="expl">Le patient est prévenu par SMS automatiquement.</p>
          <div class="gbtns"><button type="button" class="qb" data-gact="move">Déplacer le rendez-vous</button><button type="button" class="qb ghost" data-gsub="">Retour</button></div>`;
      } else {
        body = `<div class="np"><div class="av">${esc(w.name.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase())}</div><div><b>${esc(w.name)}</b><span>${esc(w.motif)} · ${sl.mode === 'visio' ? 'en visio' : 'au cabinet, ' + d.room}</span>${w.online ? '<em class="stt">Pris en ligne par le patient</em>' : ''}</div></div>
          <div class="gbtns"><button type="button" class="qb" data-gsub="move">Déplacer</button><button type="button" class="qb danger" data-gact="cancel">Annuler le rendez-vous</button><button type="button" class="qb ghost" data-gclose="1">Fermer</button></div>`;
      }
    } else if (sl.blocked) {
      body = `<p class="gp">Ce créneau est bloqué : aucun patient ne peut le réserver.</p>
        <div class="gbtns"><button type="button" class="qb" data-gact="unblock">Débloquer ce créneau</button><button type="button" class="qb ghost" data-gclose="1">Fermer</button></div>`;
    } else {
      body = `<p class="gp">Créneau libre. Ajoutez un patient (appel téléphonique, passage à l'accueil…) ou bloquez-le.</p>
        <label class="gf">Nom du patient<input id="gmName" type="text" placeholder="Ex. : Mme Martin" autocomplete="off"></label>
        <label class="gf">Motif (facultatif)<input id="gmMotif" type="text" placeholder="Ex. : contrôle"></label>
        ${d.visio ? '<div class="gseg" role="group" aria-label="Mode de consultation"><button type="button" class="on" data-gmode="cabinet" aria-pressed="true">Au cabinet</button><button type="button" data-gmode="visio" aria-pressed="false">En visio</button></div>' : ''}
        <div class="gbtns"><button type="button" class="qb" data-gact="add">Ajouter le patient</button><button type="button" class="qb ghost" data-gact="block">Bloquer (pause, réunion…)</button></div>`;
    }
    $('gmBox').innerHTML = head + body;
  }
  function gmAct(act) {
    S = load(); const { d, k, t, sl } = slotInfo(ui.gm.key); if (!sl) return closeGm();
    const key = ui.gm.key; S.slotOv = S.slotOv || {};
    const where = `${d.short}, ${fmtDay(k)} ${t}`;
    if (act === 'add') {
      const name = $('gmName').value.trim(); if (!name) { $('gmName').focus(); $('gmName').classList.add('bad'); return; }
      const m = $('gmBox').querySelector('[data-gmode].on');
      S.appointments.push({ id: 'm' + Date.now().toString(36), doc: d.id, day: k, time: t, mode: m ? m.dataset.gmode : 'cabinet', motif: $('gmMotif').value.trim() || 'Consultation', patient: name, status: 'confirmed', created: Date.now(), manual: true });
      addLog(S, 'Planification', `RDV ajouté à la main : ${name}, ${where}.`); addLog(S, 'Rappels', `SMS de confirmation envoyé à ${name}.`);
    } else if (act === 'block') { S.slotOv[key] = 'block'; addLog(S, 'Planification', `Créneau bloqué : ${where}. Il n'est plus proposé aux patients.`); }
    else if (act === 'unblock') { delete S.slotOv[key]; addLog(S, 'Planification', `Créneau débloqué : ${where}. De nouveau proposé aux patients.`); }
    else if (act === 'cancel') {
      const w = who(d, k, sl);
      if (sl.appt) S.appointments.find((x) => x.id === sl.appt.id).status = 'cancelled'; else S.slotOv[key] = 'free';
      addLog(S, 'Planification', `RDV de ${w.name} annulé par le cabinet (${where}). Créneau proposé à la liste d'attente.`);
      addLog(S, 'Rappels', `${w.name} prévenu(e) par SMS de l'annulation.`);
    } else if (act === 'move') {
      const [nk, nt] = $('gmTo').value.split('|'); if (!nk) return; const w = who(d, k, sl);
      if (sl.appt) { const a = S.appointments.find((x) => x.id === sl.appt.id); a.day = nk; a.time = nt; }
      else { S.slotOv[key] = 'free'; S.appointments.push({ id: 'm' + Date.now().toString(36), doc: d.id, day: nk, time: nt, mode: sl.mode, motif: w.motif, patient: w.name, status: 'confirmed', created: Date.now(), manual: true }); }
      addLog(S, 'Planification', `RDV de ${w.name} déplacé : ${fmtDay(k)} ${t} → ${fmtDay(nk)} ${nt}.`);
      addLog(S, 'Rappels', `${w.name} prévenu(e) par SMS de son nouvel horaire.`);
    }
    closeGm(); save(S);
  }

  function all() { S = load(); renderTabs(); renderEdt(); renderHrs(); renderDay(); renderHead(); renderAgents(); renderPlan(); renderSym(); renderQueue(); renderLog(); renderBooked(); }

  /* ------- Boucle des agents (simulés dans le navigateur) ------- */
  let tick = 0;
  function agentsTick() {
    S = load(); tick++; let changed = false;
    for (const q of S.queue) {
      if (q.status === 'waiting' && !q.prio && on('acc')) {
        const t = triage(q.reason); q.prio = t.prio; q.hi = t.hi; q.spe = t.spe; S.stats.acc++;
        addLog(S, 'Accueil', `${q.name} : priorité ${t.prio.toLowerCase()}. ${t.note}`); changed = true; break;
      }
      if (q.status === 'waiting' && q.prio && !q.sug && on('vis')) {
        const pref = docById(q.spe); const d = pref && pref.visio ? pref : doctorFreeNow(S) || DOCTORS[0];
        q.sug = d.id; addLog(S, 'Visio', `Suggestion pour ${q.name} : ${d.short}, disponible maintenant. En attente de validation.`); changed = true; break;
      }
      if (!q.me && q.status === 'assigned') { q.status = 'incall'; q.at = Date.now(); changed = true; }
      if (!q.me && q.status === 'incall' && Date.now() - (q.at || 0) > 45000) {
        q.status = 'done'; S.stats.rap++; addLog(S, 'Rappels', `Fin de visio de ${q.name} : compte rendu et ordonnance envoyés.`); changed = true;
      }
    }
    if (tick % 4 === 0 && on('rap')) {
      const up = S.appointments.filter((a) => a.status !== 'cancelled');
      const a = up[tick % Math.max(1, up.length)];
      S.stats.rap++;
      addLog(S, 'Rappels', a ? `Confirmation envoyée à ${a.patient} pour son RDV du ${fmtDay(a.day)} à ${a.time}.` : 'Rappels SMS de demain envoyés : 3 confirmations reçues.'); changed = true;
    }
    if (changed) save(S); else all();
  }

  /* ------- Actions ------- */
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-gclose]'); if (g) { closeGm(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) { ui.tab = b.dataset.tab; renderTabs(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (b.dataset.slot) { openGm(b.dataset.slot, b.dataset.sub); return; }
    if (b.dataset.gsub !== undefined) { ui.gm.sub = b.dataset.gsub; renderGm(); return; }
    if (b.dataset.gact) { gmAct(b.dataset.gact); return; }
    if (b.dataset.sym) { if (b.dataset.sa === 'reply') openReply(b.dataset.sym); else symAct(b.dataset.sym, b.dataset.sa); return; }
    if (b.dataset.rq) { $('gmReply').value = REPLIES[+b.dataset.rq]; $('gmReply').focus(); return; }
    if (b.dataset.symsend) { const v = $('gmReply').value.trim(); if (!v) { $('gmReply').classList.add('bad'); $('gmReply').focus(); return; } const id = b.dataset.symsend; closeGm(); symAct(id, 'reply', v); return; }
    if (b.id === 'newSym') {
      S = load();
      const P = [['Lucas M., 7 ans', 'Mal au ventre depuis hier soir, a vomi une fois, pas de fièvre.', 'Aujourd\'hui'], ['Ahmed K.', 'Je dois renouveler mon traitement pour la tension, il me reste 5 jours.', ''], ['Martine P.', 'Essoufflement et douleur dans la poitrine en montant les escaliers.', '2 à 7 jours'], ['Inès V.', 'Mal de gorge et ganglions gonflés, difficile d\'avaler.', '2 à 7 jours']];
      const [name, text, since] = P[Math.floor(Math.random() * P.length)]; const t = triage(text);
      S.symptoms.unshift({ id: 's' + Date.now().toString(36), name, text, since, at: Date.now(), status: 'new' }); S.stats.acc++;
      addLog(S, 'Accueil', `Symptômes reçus par message de ${name} : priorité ${t.prio.toLowerCase()}. ${t.note}`); save(S); return;
    }
    if (b.dataset.gmode) { b.parentElement.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); return; }
    if (b.dataset.eday) { ui.edtDay = b.dataset.eday; renderEdt(); return; }
    if (b.id === 'dayOff') {
      S = load(); S.off = S.off || {}; const d = docById(edtDocId()); const key = d.id + '|' + ui.edtDay;
      if (S.off[key]) delete S.off[key]; else S.off[key] = true;
      addLog(S, 'Planification', S.off[key] ? `${d.short} absent le ${fmtDay(ui.edtDay)} : plus aucun créneau proposé ce jour-là.` : `${d.short} consulte de nouveau le ${fmtDay(ui.edtDay)}.`);
      save(S); return;
    }
    if (b.id === 'hrsSave') { saveHrs(); return; }
    if (b.id === 'hrsReset') {
      S = load(); const d = docById(edtDocId()); if (S.hours) delete S.hours[d.id]; if (S.slotLen) delete S.slotLen[d.id];
      addLog(S, 'Planification', `Horaires de ${d.short} remis par défaut.`); save(S); renderHrs(true); return;
    }
    if (b.dataset.agent) {
      S = load(); const id = b.dataset.agent; S.agentsOff[id] = !S.agentsOff[id];
      addLog(S, 'Système', `${AG.find((a) => a.id === id).name} ${S.agentsOff[id] ? 'mis en pause' : 'réactivé'} par l'équipe.`); save(S);
    } else if (b.dataset.day) { ui.day = b.dataset.day; renderPlan(); }
    else if (b.dataset.visit) {
      S = load(); if (!S.visits) S.visits = {}; S.visits[b.dataset.visit] = b.dataset.to;
      const [did, , t] = b.dataset.visit.split('|');
      if (b.dataset.to === 'done') { S.stats.rap++; addLog(S, 'Rappels', `Consultation de ${t} terminée (${docById(did).short}) : compte rendu envoyé au patient.`); }
      if (b.dataset.to === 'arrived') addLog(S, 'Accueil', `Patient de ${t} arrivé en salle d'attente (${docById(did).short}).`);
      save(S);
    }
    else if (b.dataset.assign) {
      S = load(); const q = S.queue.find((x) => x.id === b.dataset.assign); if (!q) return;
      q.status = 'assigned'; q.doc = b.dataset.doc || q.sug; q.sug = q.sug || q.doc; S.stats.vis++;
      addLog(S, 'Visio', `${q.name} connecté(e) à ${docById(q.doc).short} (validé par l'équipe).`); save(S);
    } else if (b.id === 'newReq') {
      S = load();
      const P = [['Lucas M., 7 ans', 'Toux et fièvre depuis hier'], ['Sophie T.', 'Plaque rouge qui gratte sur le bras'], ['Ahmed K.', 'Renouvellement de traitement hypertension'], ['Martine P.', 'Douleur thoracique en montant les escaliers'], ['Inès V.', 'Mal de gorge depuis 3 jours']];
      const [name, reason] = P[Math.floor(Math.random() * P.length)];
      S.queue.push({ id: 'q' + Date.now().toString(36), name, reason, since: Date.now(), status: 'waiting' });
      addLog(S, 'Accueil', `Nouvelle demande de visio : ${name}.`); save(S);
    } else if (b.id === 'optimize') {
      if (!on('plan')) { S = load(); addLog(S, 'Système', "L'agent Planification est en pause : optimisation impossible."); save(S); return; }
      b.disabled = true; b.textContent = 'Optimisation en cours…';
      setTimeout(() => {
        S = load(); const date = new Date(ui.day + 'T12:00'); let n = 0;
        const W = ['Liste d\'attente · M. Durand', 'Liste d\'attente · Mme Roche', 'Liste d\'attente · M. Faure', 'Liste d\'attente · Mme Colin'];
        for (const d of DOCTORS) {
          const f = freeSlots(S, d, date); if (!f.length || n >= 4) continue;
          const s = f[0];
          S.appointments.push({ id: 'ai' + Date.now().toString(36) + n, doc: d.id, day: ui.day, time: s.t, mode: d.visio && n % 2 ? 'visio' : 'cabinet', motif: 'Placé depuis la liste d\'attente', patient: W[n].split(' · ')[1], status: 'confirmed', created: Date.now() + n });
          n++;
        }
        S.stats.plan += n; S.stats.rap += n;
        addLog(S, 'Planification', n ? `${n} créneaux libres du ${fmtDay(ui.day)} comblés avec la liste d'attente.` : 'Planning déjà optimal, aucun trou à combler.');
        if (n) addLog(S, 'Rappels', `${n} patients prévenus par SMS de leur nouveau créneau.`);
        save(S); b.disabled = false; b.textContent = 'Remplir les créneaux libres';
      }, 1600);
    } else if (b.id === 'reset') reset();
  });

  $('me').innerHTML = DOCTORS.map((d) => `<option value="${d.id}">${d.name} · ${d.spe}</option>`).join('') + '<option value="acc">Accueil / secrétariat</option>';
  $('me').value = ME;
  $('me').addEventListener('change', () => { ME = $('me').value; try { localStorage.setItem(ME_KEY, ME); } catch (e) {} ui.hrsFor = null; all(); });
  $('edtDoc').innerHTML = DOCTORS.map((d) => `<option value="${d.id}">${d.name}</option>`).join('');
  $('edtDoc').addEventListener('change', () => { ui.edtDoc = $('edtDoc').value; ui.hrsFor = null; all(); });
  document.addEventListener('change', (e) => { const c = e.target; if (c.type === 'checkbox' && c.dataset.h) { const row = c.closest('.hrow'); const lbl = c.closest('.hp'); lbl.classList.toggle('offp', !c.checked); lbl.nextElementSibling.classList.toggle('offp', !c.checked); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.gm) closeGm(); });

  window.addEventListener('clinique:update', all);
  window.addEventListener('storage', all);
  setInterval(agentsTick, 3500);
  all();
}
