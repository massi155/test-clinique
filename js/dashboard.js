{
  const $ = (id) => document.getElementById(id);
  let S = load();
  const ui = { day: null, lastLog: '' };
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
      out.push({ key, d, t: sl.t, h: sl.h, mode: sl.mode, online: !!sl.appt, appt: sl.appt,
        name: sl.appt ? sl.appt.patient : (d.id === 'kh' ? KIDS : NAMES)[r % (d.id === 'kh' ? KIDS : NAMES).length],
        motif: sl.appt ? sl.appt.motif : MOTIFS[d.id][r % MOTIFS[d.id].length], st: S.visits[key] || '' });
    }
    return out.sort((a, b) => a.h - b.h || a.d.id.localeCompare(b.d.id));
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
        <p class="expl">${next.online ? 'Rendez-vous pris en ligne par le patient. ' : ''}Le dossier et les dernières ordonnances s'ouvrent avec la consultation.</p>`;
    }
    $('dayList').innerHTML = v.length ? v.map((x) => `<div class="drow ${x.st === 'done' ? 'off' : ''} ${x === next ? 'cur' : ''}"><time>${x.t}</time>
      <div class="dtx"><b>${esc(x.name)}${x.online ? '<span class="prio">en ligne</span>' : ''}</b><span>${esc(x.motif)} · ${x.mode === 'visio' ? 'visio' : 'cabinet'}${ME === 'acc' ? ' · ' + x.d.short : ''}</span></div>${actBtn(x)}</div>`).join('')
      : '<div class="empty">Pas de consultation prévue ce jour-là.</div>';
  }

  function renderHead() {
    const st = stats(); const waiting = S.queue.filter((q) => q.status === 'waiting').length;
    const d = new Date();
    $('today').textContent = DAYS_LONG[d.getDay()][0].toUpperCase() + DAYS_LONG[d.getDay()].slice(1) + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' · ' + nowTime();
    const who = ME === 'acc' ? 'Bonjour l\'équipe d\'accueil' : 'Bonjour ' + docById(ME).name;
    const mineLeft = visits().filter((x) => x.st !== 'done').length;
    $('headline').textContent = `${who} : ${mineLeft} patient${mineLeft > 1 ? 's' : ''} à voir, ${waiting} demande${waiting > 1 ? 's' : ''} de visio en attente.`;
    $('navQ').textContent = waiting || '';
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
        const cls = s.appt ? (s.appt.mode === 'visio' ? 'v' : 'c') + ' mine' : s.taken ? (s.mode === 'visio' ? 'v' : 'c') : 'free';
        const label = s.appt ? esc(s.appt.patient) : s.taken ? s.t : '';
        const tip = s.t + (s.appt ? ' · ' + s.appt.patient + ' (' + s.appt.mode + ')' : s.taken ? ' · réservé' : ' · libre');
        return `<div class="blk ${cls}" title="${esc(tip)}" style="left:${x(s.h)}%;width:calc(${x(s.end) - x(s.h)}% - 3px)">${label}</div>`;
      }).join('');
      html += `<div class="prow"><div class="pname"><strong>${d.short}</strong><br><span>${d.spe}</span></div><div class="track">${blocks || ''}${nowLine}</div></div>`;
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
      else if (q.status === 'assigned') btn = `<button type="button" class="qb done" disabled>Connexion…</button>`;
      else btn = `<button type="button" class="qb done" disabled>En visio · ${esc(docById(q.doc).short)}</button>`;
      return `<div class="q"><div class="av">${esc(ini)}</div><div class="tx">
        <b>${esc(q.name)}${q.prio ? `<span class="prio ${q.hi ? 'hi' : ''}">${esc(q.prio)}</span>` : ''}${q.me ? '<span class="prio">en ligne</span>' : ''}</b>
        <span>${esc(q.reason)} · attend depuis ${wait} min</span>
        ${sug && q.status === 'waiting' ? `<em>Conseil de l'assistant : ${esc(sug.name)} (${esc(sug.spe.toLowerCase())})</em>` : ''}</div>${btn}</div>`;
    }).join('');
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

  function all() { S = load(); renderDay(); renderHead(); renderAgents(); renderPlan(); renderQueue(); renderLog(); renderBooked(); }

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
    const b = e.target.closest('button'); if (!b) return;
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
  $('me').addEventListener('change', () => { ME = $('me').value; try { localStorage.setItem(ME_KEY, ME); } catch (e) {} all(); });

  window.addEventListener('clinique:update', all);
  window.addEventListener('storage', all);
  setInterval(agentsTick, 3500);
  all();
}
