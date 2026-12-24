// Les amis : une amitié ou un groupe = un « lien », protégé par son propre code secret. Ma carte est déposée dans chacun de mes liens.
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', hasard = (n, a) => [...crypto.getRandomValues(new Uint8Array(n))].map(o => a[o % a.length]).join('');
const joli = c => c.match(/.{4}/g).join('-'), propreCode = t => (t.toUpperCase().match(/[A-HJ-NP-Z2-9]{4}-?[A-HJ-NP-Z2-9]{4}-?[A-HJ-NP-Z2-9]{4}/g) || []).at(-1)?.replace(/-/g, '');
const api = async (code, chemin, v, methode, suite = '') => { const r = await fetch(`${SERVEUR}/groupes/${code}${chemin}.json${suite}`, { signal: AbortSignal.timeout?.(8000), ...(methode ? { method: methode } : v != null ? { method: 'PUT', body: JSON.stringify(v) } : {}) }); if (!r.ok) throw r.status; return r.json(); };
// db.duo = { id, liens: [{ code, type: 'ami' ou 'grp', nom, enjeu, ids, h }], amis: [cartes lues], signes, vu, rival }
const migrerDuo = d => !d || d.liens ? d : { id: d.id, vu: d.vu, t: d.t, amis: d.amis || [], signes: d.signes || [], liens: [{ code: d.code, type: d.amis?.length > 1 ? 'grp' : 'ami', nom: d.amis?.length > 1 ? 'Le groupe' : '', nomT: 0, enjeu: d.enjeu || null, ids: (d.amis || []).map(a => a.id) }] };
const liens = () => db.duo?.liens || [], lienCode = c => liens().find(l => l.code === c), groupes = () => liens().filter(l => l.type === 'grp'), attentes = () => liens().filter(l => l.type === 'ami' && !l.ids.length);
const personne = id => db.duo?.amis?.find(a => a.id === id), lienDe = id => liens().find(l => l.type === 'ami' && l.ids.includes(id)) || liens().find(l => l.ids.includes(id));
const mesAmis = () => (db.duo?.amis || []).filter(a => liens().some(l => l.type === 'ami' && l.ids.includes(a.id)));
// Ce qui part en ligne : prénom, rang, 20 dernières séances, progression, jours d'entraînement. Jamais la forme du jour.
function carte() {
  const c = cote(db), w = lundi(jourDe(Date.now())), sem = semaines(db), e = db.encours, tr = travail(db, Date.now() - 7 * JOUR);
  const seances = [...db.seances].sort((a, b) => b.debut - a.debut).slice(0, 20).map(s => { const b = bilanSeance(s); return { id: s.id, nom: nomDe(s), teinte: teinteS(s), jour: jourDe(s.debut), salle: salleNom(s.salle), min: s.importe ? 0 : Math.max(1, Math.round((s.fin - s.debut) / 6e4)), note: note(s), g: b.g, p: b.p, t: b.t, rec: records(db, s).length,
    exos: s.exos.filter(e => e.series.length).map(e => [e.nom, [...new Set(e.series.map(x => (e.type === 'duo' ? x.parts : x.parts.slice(0, 1)).map(p => kgs(p.kg)).join(' + ')))].join(', '), e.series.map(x => decrire(x.parts)).join(', ')]) }; });
  const depuis = plusJours(w, -28), jours = Object.fromEntries(db.seances.filter(s => jourDe(s.debut) >= depuis).map(s => [jourDe(s.debut), teinteS(s)]));
  const detail = photo => JSON.stringify({ ...(photo ? { photo } : {}), seances, progres: progres(db), jours, total: db.seances.length, depuis: db.seances.length ? Math.min(...db.seances.map(s => s.debut)) : 0, travail: tr,
    sem: Object.fromEntries(Object.entries(sem).sort().slice(-30).map(([k, l]) => [k, l.map(q => [q.n, q.id, q.joker ? 1 : 0])])),
    live: e ? { nom: nomDe(e), teinte: teinteS(e), faits: e.exos.filter(x => x.series.length && exoFini(x)).length, total: e.exos.filter(x => !x.passe).length, exo: e.exos[e.i]?.nom || '', t: Math.max(e.debut, ...e.exos.flatMap(x => x.series.map(q => q.t || 0))) } : null }), avec = detail(photoOk(db.photo));
  return { nom: db.nom, cote: c.cote, semaine: w, t: Date.now(), detail: avec.length < 59000 ? avec : detail('') };   // la base refuse au-delà de 60 000 caractères
}
// Tout ce qui arrive d'un autre téléphone est contrôlé avant affichage.
function lireCarte(id, c) { try { const d = JSON.parse(c.detail), n = v => Number.isFinite(+v) ? +v : 0, t = (v, l = 60) => String(v ?? '').slice(0, l), jr = v => /^\d{4}-\d\d-\d\d$/.test(v), ob = o => Object.entries(o && typeof o === 'object' ? o : {});
  return { id, nom: t(c.nom, 20) || 'Joueur', photo: photoOk(d.photo), cote: n(c.cote), t: n(c.t), total: n(d.total), depuis: n(d.depuis), seances: (Array.isArray(d.seances) ? d.seances : []).slice(0, 20).filter(s => jr(s.jour)).map(s => ({ id: t(s.id, 30), nom: t(s.nom, 30) || 'Séance', teinte: couleur(s.teinte), jour: s.jour, salle: t(s.salle, 30), min: n(s.min), note: n(s.note), g: n(s.g), p: n(s.p), t: n(s.t), rec: n(s.rec), exos: (Array.isArray(s.exos) ? s.exos : []).slice(0, 20).map(e => [t(e[0]), t(e[1]), t(e[2], 90)]) })),
    progres: Object.fromEntries(ob(d.progres).slice(0, 60).map(([k, v]) => [k, { nom: t(v.nom), p: n(v.p), kg: n(v.kg), reps: n(v.reps) }])),
    jours: Object.fromEntries(ob(d.jours).slice(0, 40).filter(([k]) => jr(k)).map(([k, v]) => [k, couleur(v)])), travail: Object.fromEntries(MUSCLES.map(m => [m, n(d.travail?.[m])]).filter(q => q[1])),
    sem: Object.fromEntries(ob(d.sem).slice(-30).filter(([k, l]) => jr(k) && Array.isArray(l)).map(([k, l]) => [k, l.slice(0, 3).map(q => ({ n: n(q[0]), id: t(q[1], 30), joker: !!q[2] }))])),
    live: d.live ? { nom: t(d.live.nom, 30), teinte: couleur(d.live.teinte), faits: n(d.live.faits), total: n(d.live.total), exo: t(d.live.exo, 40), t: n(d.live.t) } : null }; } catch { return null; } }
// Empreinte de ma carte, sans les heures : elle dit si quelque chose a vraiment changé.
const empreinte = c => { const t = c.nom + c.cote + c.semaine + c.detail.replace(/"t":\d+\}\}$/, ''); let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; };
// Toutes les 45 s, on n'envoie que l'heure (présence). Ses 3 derniers chiffres viennent de l'empreinte : les amis ne relisent la carte entière que si elle a changé.
let enSynchro = false, encore = false, etat = '';
async function synchro() {
  if (reel || !SERVEUR || !liens().length) return; if (enSynchro) { encore = true; return; } enSynchro = true; encore = false;
  const d = db.duo, moi = carte(), h = empreinte(moi), t = moi.t = Math.floor(Date.now() / 1000) * 1000 + h % 1000, ou = {}, signes = []; let rates = 0;
  const heure = s => Math.min(+s?.t || 0, Date.now()), dernier = o => Object.values(o || {}).sort((a, b) => heure(b) - heure(a))[0];
  await Promise.all(d.liens.map(async l => { try {
    const la = Object.keys(await api(l.code, '/joueurs', null, null, '?shallow=true') || {});
    if (la.includes(d.id) && l.h === h) await api(l.code, `/joueurs/${d.id}/t`, t); else { await api(l.code, '/joueurs/' + d.id, moi); l.h = h; }
    const avant = l.ids.length; l.ids = la.filter(k => k !== d.id && /^j[a-z0-9]{8,24}$/.test(k)).slice(0, PLACES); l.parti = l.type === 'ami' && avant && la.includes(d.id) && !l.ids.length;
    const sg = await api(l.code, '/signes') || {}, nom = dernier(sg.nom), enj = dernier(sg.enjeu);
    if (nom && heure(nom) >= (l.nomT || 0)) { l.type = 'grp'; l.nom = String(nom.nom ?? '').slice(0, 30) || 'Groupe'; l.nomT = heure(nom); }
    if (enj && heure(enj) >= (l.enjeu?.t || 0)) l.enjeu = { txt: String(enj.nom ?? '').slice(0, 30), t: heure(enj) };
    for (const [k, s] of Object.entries(sg[d.id] || {})) if (SIGNES[s?.quoi]) signes.push({ de: k, quoi: s.quoi, nom: String(s.nom ?? '').slice(0, 30), t: heure(s) });
  } catch { rates++; } for (const k of l.ids) ou[k] ??= l.code; }));
  const lus = await Promise.all(Object.entries(ou).map(async ([id, code]) => { const a = d.amis.find(o => o.id === id); try {
    const v = +await api(code, `/joueurs/${id}/t`) || 0; if (a && a.rev === v % 1000 && Date.now() - a.lu < 36e5) return { ...a, t: Math.min(v, Date.now()) };
    const c = lireCarte(id, await api(code, '/joueurs/' + id)); return c ? { ...c, t: Math.min(c.t, Date.now()), rev: v % 1000, lu: Date.now() } : a; } catch { return a; } }));
  if (db.duo === d) {
    d.amis = lus.filter(Boolean); if (!rates) d.signes = signes; d.t = Date.now(); etat = rates ? (navigator.onLine === false ? 'Pas de réseau.' : 'Tout n’a pas pu être mis à jour.') : '';
    for (const l of d.liens.filter(o => o.parti)) { api(l.code, '/joueurs/' + d.id, null, 'DELETE').catch(() => {}); d.liens = d.liens.filter(o => o !== l); }   // l'ami est parti : l'amitié s'arrête des deux côtés
    garder(); rafraichir(); }
  enSynchro = false; if (encore) synchro();
}
function rafraichir() { const p = document.body.dataset.phase, q = $('#page'); badge(); if (p === 'duo') ecranDuo(); if (p !== 'page') return;
  if (q.dataset.vue) garderDefil(voirListe); else if (q.dataset.profil && q.dataset.sig !== sigProfil(q.dataset.profil)) garderDefil(() => profil(q.dataset.profil)); }
const publier = () => { if (db.duo) synchro(); };
setInterval(() => { if (!document.hidden) synchro(); }, 45e3);
const PLACES = 11, SIGNES = { respect: 'Respect', revanche: 'Je te reprends ça' }, signeNeuf = () => db.duo?.signes?.some(s => s.t > (db.duo.vu || 0) && personne(s.de));
const enLive = a => a.live && Date.now() - a.live.t < 40 * 6e4 ? a.live : null, enLigne = a => Date.now() - a.t < 11e4, potesEnSeance = () => (db.duo?.amis || []).filter(enLive);
const ilya = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 60 ? `il y a ${Math.max(2, m)} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : m < 2880 ? 'hier' : `il y a ${Math.round(m / 1440)} jours`; };
const avance = l => l.faits ? `${l.faits} exercice${l.faits > 1 ? 's' : ''} sur ${l.total}` : 'ça commence';
const presence = a => { const l = enLive(a); return l ? ['live', `En séance : ${esc(l.nom.toLowerCase())}, ${l.faits}/${l.total}`] : enLigne(a) ? ['la', 'Connecté'] : ['', a.t ? `Vu ${ilya(a.t)}` : 'Pas encore vu']; };
const sigProfil = id => { const a = personne(id); return a ? a.rev + presence(a)[1] : ''; };
const enjeuDe = a => (a && lienDe(a.id)?.enjeu?.txt) || '';
const ORDI = ['1re', '2e', '3e'];
// L'adversaire affiché : le dernier choisi, sinon le premier ami.
const pote = () => personne(db.duo?.rival) || mesAmis()[0] || db.duo?.amis?.[0];
// Tout le match en un objet : manches, phrase du moment, qui doit jouer.
function etatMatch(a) {
  const w = lundi(jourDe(Date.now())), sa = semaines(db), moi = sa[w] || [], lui = a?.sem[w] || [], d = duelSemaine(moi, lui, false), pal = a ? palmares(sa, a.sem, w) : [], n = a && esc(a.nom), i = moi.length;
  let phr, sous;
  if (!a) [phr, sous] = ['Ton pote n’est pas encore là.', 'Envoie-lui le code, le match démarre dès qu’il arrive.'];
  else if (d.gagnant === 'a') [phr, sous] = ['Tu as gagné la semaine.', enjeuDe(a) ? `${n} te doit : ${esc(enjeuDe(a).toLowerCase())}.` : 'Savoure. Lundi, on remet ça.'];
  else if (d.gagnant === 'b') [phr, sous] = [`${n} prend la semaine.`, enjeuDe(a) ? `Tu lui dois : ${esc(enjeuDe(a).toLowerCase())}. Revanche lundi.` : 'Revanche lundi.'];
  else if (d.gagnant === 'nul') [phr, sous] = ['Égalité parfaite.', 'Ça se règle lundi.'];
  else if (!moi.length && !lui.length) [phr, sous] = ['Nouvelle semaine.', '3 manches. Le premier à 2 gagne.'];
  else if (i < MANCHES && lui[i]) [phr, sous] = [`${n} a mis ${lui[i].n}.`, `Fais mieux à ta prochaine séance et la manche ${i + 1} est à toi.`];
  else if (lui.length < i) [phr, sous] = [`À ${n} de répondre.`, `Il faut battre ton ${moi[lui.length].n} dans la manche ${lui.length + 1}.`];
  else [phr, sous] = [d.a > d.b ? 'Tu mènes.' : d.a < d.b ? `${n} mène.` : 'Tout se joue maintenant.', `Prochaine manche : la ${i + 1}. Le premier qui s’entraîne met la pression.`];
  return { w, moi, lui, d, pal, phr, sous, i };
}
// Ligne ajoutée à l'écran de victoire : ce que la séance change dans le match.
function mancheDe(id) { const a = pote(); if (!a) return null; const { moi, lui, d } = etatMatch(a), i = moi.findIndex(q => q.id === id); if (i < 0) return null; return [`Manche ${i + 1}`, lui[i] ? `${moi[i].n} à ${lui[i].n}, ${d.m[i].qui === 'a' ? 'gagnée' : d.m[i].qui === 'b' ? `pour ${a.nom}` : 'nulle'}` : `${moi[i].n} sur 100, à ${a.nom} de répondre`]; }
function ecranDuo() {
  const d = db.duo, a = pote(); teinte('pecs'); if (!a) return voirListe(); phase('duo');
  const { moi, lui, d: m, pal, phr, sous, i, w } = etatMatch(a), h = H < 700 ? .35 : .38, r = .2, haut = v => .42 + v * .4;
  viser(scene('pecs', { h, x: .25, y: haut(m.a), r, decor: 0, lum: .85, x2: .75, y2: a ? haut(m.b) : -.6, r2: r }), .12);
  const y = v => h * H - haut(v) * r * W, fin = 7 - ((dateDe(jourDe(Date.now())).getDay() + 6) % 7), gs = pal.filter(q => q.gagnant === 'a').length, gl = pal.filter(q => q.gagnant === 'b').length, en = enjeuDe(a), li = a && enLive(a);
  let s = `<header>${RETOUR('amliste')}<h1>Le match</h1></header><div class="camp" style="top:${y(m.a)}px"><div class="gros">${m.a}</div></div>${a ? `<div class="camp d" style="top:${y(m.b)}px"><div class="gros">${m.b}</div></div>` : ''}
    <div class="noms" style="top:${h * H + 8}px"><button data-a="profil" data-v="moi">${esc(db.nom)}</button><button data-a="${a ? 'profil' : 'inviter'}" data-v="${a ? esc(a.id) : ''}">${a ? esc(a.nom) : 'Inviter'}</button></div><div class="panneau" style="top:${h * H + 52}px">
    <div class="phrase"><b>${phr}</b><span>${sous}</span></div>`;
  if (li) s += `<button class="live" data-a="profil" data-v="${esc(a.id)}"><i></i><span>${esc(a.nom)} s’entraîne en ce moment<small>${esc(li.nom)}, ${li.faits ? `${li.faits} exercice${li.faits > 1 ? 's' : ''} sur ${li.total}` : 'ça commence'}</small></span></button>`;
  s += `<div class="manches">${m.m.map((q, k) => { const c = (v, l, cote, b) => `<button class="${cote} ${q.qui === b ? 'gagne' : q.qui && q.qui !== 'nul' ? 'perdu' : ''} ${v == null ? 'vide' : ''}" ${v == null ? 'disabled' : `data-a="${b === 'a' ? 'detail' : 'seanceami'}" data-v="${esc(b === 'a' ? l[k].id : a.id + '|' + l[k].id)}"`}>${v ?? '–'}${l[k]?.joker ? '<small>joker</small>' : ''}</button>`; return `<div class="manche ${k === i && !m.gagnant ? 'prochaine' : ''}">${c(q.x, moi, 'g', 'a')}<span>Manche ${k + 1}<small>${q.qui === 'a' ? 'Pour toi' : q.qui === 'b' ? `Pour ${esc(a.nom)}` : q.qui === 'nul' ? 'Partagée' : k === i ? 'À toi' : `${ORDI[k]} séance`}</small></span>${c(q.y, lui, 'd', 'b')}</div>`; }).join('')}</div>`;
  s += (i < MANCHES && !m.gagnant && !E() ? `<button class="principal" data-a="finmenu">Jouer la manche ${i + 1}</button>` : '') + `<p class="doux petit centre">${etat || (fin === 1 ? 'Dernier jour. Nouveau match demain.' : `Encore ${fin} jours dans ce match.`)}</p>`;
  s += choix('enjeu', en ? `L’enjeu : ${esc(en.toLowerCase())}` : 'Mettre un enjeu', '', en ? 'Pour le perdant de la semaine' : 'Le perdant paie quoi ?');
  for (const g of d.signes || []) { const o = g.de === a?.id && a; if (o && Date.now() - g.t < 7 * JOUR) s += `<div class="ligne"><span>${esc(o.nom)} : « ${SIGNES[g.quoi]} »${g.nom ? `<small>Pour ta séance ${esc(g.nom.toLowerCase())}</small>` : ''}</span></div>`; }
  if (a) s += choix('profil', `Le profil de ${esc(a.nom)}`, esc(a.id), `${rangDe(a.cote).nom}, ${a.total} séance${a.total > 1 ? 's' : ''}`);
  if (pal.length) s += `<h2>Semaines gagnées</h2><div class="palm"><span class="gros">${gs}</span><div>${pal.slice(-12).map(q => `<i class="${q.gagnant}"></i>`).join('')}</div><span class="gros">${gl}</span></div>`;
  s += '<h2>Les règles</h2>' + choix('reglesmatch', 'Comment on gagne') + choix('profil', 'Ton profil', 'moi', 'Exactement ce que tes amis voient'); const y1 = $('.panneau')?.scrollTop || 0; $('#duo').innerHTML = s + '</div>'; $('.panneau').scrollTop = y1;
}
// ---------- profil : le tien ou celui d'un pote, même page
function profil(id) {
  const a = id === 'moi' ? lireCarte('moi', carte()) : personne(id); if (!a) return voirListe(); const moi = id === 'moi', r = rangDe(a.cote), li = enLive(a), w = lundi(jourDe(Date.now())), auj = jourDe(Date.now()), pm = moi ? {} : progres(db);
  const cases = Array.from({ length: 35 }, (_, i) => plusJours(w, i - 28)), cette = cases.slice(28).filter(j => a.jours[j]).length, forts = Object.entries(a.progres).sort((x, y) => (pm[y[0]] ? 1 : 0) - (pm[x[0]] ? 1 : 0) || y[1].p - x[1].p).slice(0, 8);
  const [pr, prt] = moi ? ['', ''] : presence(a);
  page(esc(a.nom), (moi ? `<button class="etat" data-a="photo">${monAvatar('grand')}<span>${db.photo ? 'Changer ta photo' : 'Ajouter une photo'}<small>${liens().length ? db.photo ? 'Tes amis la voient' : 'Tes amis la verront' : 'Visible par tes futurs amis'}</small></span></button>` : `<div class="etat"${a.photo ? ` data-a="voirphoto" data-v="${esc(a.id)}"` : ''}>${avatar(a, 'grand')}<span>${pr === 'live' ? 'En séance maintenant' : prt}</span></div>`) + `<div class="tuiles"><div><b>${r.nom}</b><small>${a.cote} points</small></div><div><b>${a.total}</b><small>séance${a.total > 1 ? 's' : ''}</small></div><div><b>${cette}</b><small>cette semaine</small></div></div>` +
    (li ? `<div class="live"><i></i><span>${esc(li.nom)}, ${avance(li)}${li.exo ? `<small>En ce moment : ${esc(li.exo.toLowerCase())}</small>` : ''}</span></div>` : a.seances[0] ? `<p class="doux">Dernière séance : ${esc(a.seances[0].nom.toLowerCase())}, ${a.seances[0].jour === auj ? 'aujourd’hui' : ecartJours(a.seances[0].jour, auj) === 1 ? 'hier' : `il y a ${ecartJours(a.seances[0].jour, auj)} jours`}.</p>` : '<p class="doux">Pas encore de séance.</p>') +
    (moi ? '' : `<button class="principal" data-a="face" data-v="${esc(a.id)}">Le match contre ${esc(a.nom)}</button>`) +
    `<h2>5 dernières semaines</h2><div class="cal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(j => `<small>${j}</small>`).join('')}${cases.map(j => `<i class="${j > auj ? 'futur' : ''} ${j === auj ? 'auj' : ''}" ${a.jours[j] ? `style="background:${CIEL[a.jours[j]].p}"` : ''}></i>`).join('')}</div>` +
    `<h2>Son corps, 7 derniers jours</h2>`.replace('Son', moi ? 'Ton' : 'Son') + `<div class="corps"><canvas id="corps" role="img" aria-label="Muscles travaillés"></canvas>${legendeCorps(a.travail)}</div>` +
    '<h2>Séances</h2>' + (a.seances.length ? a.seances.map(q => `<button class="ligne" data-a="seanceami" data-v="${esc(a.id)}|${esc(q.id)}" style="--c:${CIEL[q.teinte].p}"><span><i class="point" style="background:${CIEL[q.teinte].p}"></i>${esc(q.nom)}<small>${dateLongue(dateDe(q.jour), { weekday: 'short', day: 'numeric', month: 'long' })}${q.min ? `, ${q.min} min` : ''}${q.rec ? `, ${q.rec} record${q.rec > 1 ? 's' : ''}` : ''}</small></span><span class="gros">${q.note}</span></button>`).join('') : '<p class="doux">Aucune pour l’instant.</p>') +
    (forts.length ? `<h2>${moi ? 'Tes progrès' : 'Face à face'}</h2><p class="doux petit" style="margin-bottom:8px">Progression depuis le départ, chacun sur ses machines.</p>` + forts.map(([k, v]) => { const f = q => q ? `<b>${signe(q.p)} %</b><small>${q.reps} reps, ${kgs(q.kg)}</small>` : '<small>pas fait</small>'; return moi ? `<div class="ligne"><span>${esc(v.nom)}<small>${v.reps} reps, ${kgs(v.kg)}</small></span><b>${signe(v.p)} %</b></div>` : `<div class="face"><div>${f(pm[k])}</div><div class="doux">${esc(v.nom)}</div><div>${f(v)}</div></div>`; }).join('') : '') + (!moi && liens().some(l => l.type === 'ami' && l.ids.includes(id)) ? '<h2>Amitié</h2>' + choix('amretirer', `Retirer ${esc(a.nom)}`, id) : ''), retourProfil);
  $('#page').dataset.profil = id; $('#page').dataset.sig = sigProfil(id); corpsTr = a.travail; vise1 = -1; sculpter();
}
// ---------- la liste des amis et les groupes
let liste1 = 'amis', duMatch = false;   // d'où l'on vient : la liste, ou le code d'un groupe
const RETOUR = a => `<button class="retour" data-a="${a}" aria-label="Retour"><svg width="12" height="20" viewBox="0 0 11 18" aria-hidden="true"><path d="M9 2 2 9l7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
const avatar = (a, grand = '') => { const l = ['epaules', 'dos', 'pecs', 'jambes', 'or', 'rubis'], k = [...a.id].reduce((n, c) => n + c.charCodeAt(0), 0) % l.length; return `<span class="av ${grand}" style="--c:${CIEL[l[k]].p}${photoOk(a.photo) ? `;background-image:url(${a.photo})` : ''}">${photoOk(a.photo) ? '' : esc([...a.nom][0]?.toUpperCase() || '?')}<i class="${presence(a)[0]}"></i></span>`; };
const rangPresence = a => enLive(a) ? 0 : enLigne(a) ? 1 : 2, parPresence = l => [...l].sort((a, b) => rangPresence(a) - rangPresence(b) || b.t - a.t);
const partage = '<p class="doux petit" style="margin:18px 0 0">Tes amis et les membres de tes groupes voient ton prénom, ta photo si tu en mets une, ton rang, tes 20 dernières séances avec le nom de la salle, tes progrès, quand tu es connecté et quand tu t’entraînes. Jamais ta forme du jour.</p>';
function voirListe() { onglet = 'match'; const l = liste1 !== 'amis' && lienCode(liste1); if (l) pageGroupe(l); else { liste1 = 'amis'; pageAmis(); } }
function pageAmis() {
  teinte('pecs'); const am = parPresence(mesAmis()), gr = groupes(), att = attentes(), tt = parPresence(db.duo?.amis || []), li = tt.filter(enLive), co = tt.filter(enLigne), w = lundi(jourDe(Date.now())), sa = semaines(db);
  let s = '';
  if (!SERVEUR) s = '<p>Les amis ne sont pas encore en ligne.</p>';
  else if (!am.length && !gr.length && !att.length) s = '<p class="une">C’est mieux avec du monde.</p><p class="doux">Ajoute un ami : vous voyez qui s’entraîne, vos séances, et chaque semaine c’est un match.</p><button class="principal" style="margin-top:18px" data-a="amnouveau">Ajouter un ami</button>' + choix('rejoindre', 'J’ai un code') + choix('grpnouveau', 'Créer un groupe');
  else {
    s = `<p class="une">${li.length ? li.length === 1 ? `${esc(li[0].nom)} s’entraîne en ce moment.` : `${li.length} potes s’entraînent en ce moment.` : co.length ? co.length === 1 ? `${esc(co[0].nom)} est connecté.` : `${co.length} potes connectés.` : tt.length ? 'Personne en ligne. Prends de l’avance.' : 'Tes amis arrivent bientôt.'}</p>` + (etat ? `<p class="doux petit">${etat}</p>` : '');
    for (const g of (db.duo.signes || []).filter(g => Date.now() - g.t < 2 * JOUR)) { const o = personne(g.de); if (o) s += `<button class="live" data-a="face" data-v="${esc(o.id)}"><span>${esc(o.nom)} : « ${SIGNES[g.quoi]} »${g.nom ? `<small>Pour ta séance ${esc(g.nom.toLowerCase())}</small>` : ''}</span></button>`; }
    if (am.length) s += '<h2>Amis</h2>' + am.map(a => { const d = duelSemaine(sa[w], a.sem[w], false); return rangee(a, `<span class="manch"><b>${d.a} à ${d.b}</b><small>match</small></span>`); }).join('');
    for (const l of att) s += `<button class="ligne ami" data-a="inviter" data-v="${l.code}"><span class="av vide">?</span><span>Invitation en attente<small>${joli(l.code)}</small></span></button>`;
    s += choix('amnouveau', '+ Ajouter un ami') + '<h2>Groupes</h2>' + gr.map(l => { const m = l.ids.map(personne).filter(Boolean), n = m.filter(enLive).length, c = m.filter(enLigne).length; return `<button class="ligne ami" data-a="grp" data-v="${l.code}"><span class="pile">${m.slice(0, 3).map(avatar).join('') || '<span class="av vide">1</span>'}</span><span>${esc(l.nom)}<small>${l.ids.length + 1} membre${l.ids.length ? 's' : ''}${n ? `, ${n} en séance` : c ? `, ${c} connecté${c > 1 ? 's' : ''}` : ''}</small></span></button>`; }).join('') + choix('grpnouveau', '+ Créer un groupe') +
      '<h2>Et toi</h2>' + `<button class="ligne ami" data-a="profil" data-v="moi">${monAvatar()}<span>Ton profil<small>${db.photo ? 'Exactement ce que tes amis voient' : 'Ajoute ta photo'}</small></span></button>` + choix('rejoindre', 'J’ai un code', '', 'D’un ami ou d’un groupe') + choix('reglesmatch', 'Comment on gagne un match');
  }
  page('Amis', s + partage + (reel ? '' : choix('exemple', 'Voir un exemple', 'match', 'Des amis inventés, un groupe et un match déjà lancé'))); $('#page').dataset.vue = 'amis';
}
const rangee = (a, droite) => `<button class="ligne ami" data-a="profil" data-v="${esc(a.id)}">${avatar(a)}<span>${esc(a.nom)}<small>${presence(a)[1]}</small></span>${droite}</button>`;
function pageGroupe(l) {
  teinte('pecs'); const w = lundi(jourDe(Date.now())), pts = s => (s || []).reduce((n, q) => n + q.n, 0), tous = [{ moi: 1, nom: db.nom, p: pts(semaines(db)[w]) }, ...l.ids.map(personne).filter(Boolean).map(a => ({ a, p: pts(a.sem[w]) }))].sort((x, y) => y.p - x.p), en = l.enjeu?.txt, li = tous.filter(q => q.a && enLive(q.a)).length;
  const place = q => tous.findIndex(o => o.p === q.p) + 1, sc = q => `<span class="manch"><b>${q.p || '–'}</b><small>${q.p ? `${place(q)}${place(q) === 1 ? 'er' : 'e'}` : 'à venir'}</small></span>`;
  page(esc(l.nom), `<p class="une">${li ? `${li} membre${li > 1 ? 's' : ''} à la salle en ce moment.` : tous[0].p ? tous[0].moi ? 'Tu es en tête cette semaine.' : `${esc(tous[0].a.nom)} est en tête cette semaine.` : 'Nouvelle semaine, tout le monde à zéro.'}</p>` + (etat ? `<p class="doux petit">${etat}</p>` : '') +
    '<h2>Classement de la semaine</h2>' + tous.map(q => q.moi ? `<button class="ligne ami" data-a="profil" data-v="moi">${monAvatar()}<span>Toi<small>Ton profil</small></span>${sc(q)}</button>` : rangee(q.a, sc(q))).join('') + '<p class="doux petit">Tes 3 meilleures notes de la semaine additionnées, sur 300. Touche quelqu’un pour voir son profil et jouer contre lui.</p>' +
    '<h2>Le groupe</h2>' + choix('enjeu', en ? `L’enjeu : ${esc(en.toLowerCase())}` : 'Mettre un enjeu', l.code, 'Pour le dernier de la semaine') + (l.ids.length < PLACES ? choix('inviter', 'Inviter quelqu’un', l.code) : '') + choix('grprenommer', 'Changer le nom', l.code) + choix('quitterlien', 'Quitter le groupe', l.code), 'amtous'); $('#page').dataset.vue = l.code;
}
const regles = () => `<ol class="regles"><li><b>Une séance, une note.</b><span>Sur 100. Plus tu bats tes anciens scores, plus elle monte. Le poids ne compte pas.</span></li><li><b>Ta 1re séance contre sa 1re.</b><span>Meilleure note gagne la manche. Pareil pour la 2e et la 3e.</span></li><li><b>2 manches, et la semaine est à toi.</b><span>Une 4e séance est un joker : elle remplace ta moins bonne note. Lundi, on recommence.</span></li></ol>`;
const texteInvite = l => `${l.type === 'grp' ? `Rejoins « ${l.nom} » sur Revanche` : 'Ajoute-moi sur Revanche'}. Ouvre ${location.origin + location.pathname.replace('index.html', '')} dans Safari, mets-la sur l’écran d’accueil, puis Amis, « J’ai un code » : ${joli(l.code)}`;
function bienvenue() { phase('accueil'); teinte('epaules'); viser(scene('epaules', { h: .5, x: .5, r: .3, y: .5 })); const ios = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
  $('#accueil').innerHTML = `<h1>Revanche</h1>` + (ios ? '<p>Pour l’installer : bouton Partager de Safari, puis « Sur l’écran d’accueil ». Ouvre-la ensuite depuis l’icône : tes données seront là-bas.</p><button class="principal" data-a="quandmeme">Continuer dans Safari</button>' : formulaire); }
const formulaire = '<p>Ton seul adversaire, c’est toi la dernière fois.</p><input class="champ" id="anom" placeholder="Ton prénom" maxlength="20" autocomplete="given-name"><input class="champ" id="asalle" placeholder="Ta salle" maxlength="30"><button class="principal" data-a="entrer">On y va</button><div class="pied"><button class="discret" data-a="importer">J’ai une sauvegarde</button><button class="discret" data-a="exemple">Voir un exemple</button></div>';
async function entrerLien(l) { db.duo ??= { id: 'j' + hasard(16, 'abcdefghijkmnpqrstuvwxyz23456789'), liens: [], amis: [], signes: [], vu: Date.now() }; db.duo.liens.push({ ids: [], nom: '', nomT: 0, enjeu: null, ...l }); garder(); while (enSynchro) await new Promise(r => setTimeout(r, 60)); await synchro(); }
// Quitter : on attend la fin d'une synchro en cours, sinon elle remettrait la carte en ligne.
async function quitterLien(l) { while (enSynchro) await new Promise(r => setTimeout(r, 60)); enSynchro = true; try { for (const q of ['nom', 'enjeu', ...l.ids]) if (l.ids.length === 0 || l.ids.includes(q)) await api(l.code, `/signes/${q}/${db.duo.id}`, null, 'DELETE').catch(() => {}); await api(l.code, '/joueurs/' + db.duo.id, null, 'DELETE'); db.duo.liens = db.duo.liens.filter(o => o !== l); db.duo.amis = db.duo.amis.filter(a => lienDe(a.id)); garder(); } finally { enSynchro = false; } }
const MAXLIENS = 25, trop = () => liens().length >= MAXLIENS && (feuille(`<h2>C’est plein</h2><p>${MAXLIENS} amis et groupes au maximum.</p>`), true);
// Nom du groupe et enjeu : petits mots posés à côté des cartes, le plus récent gagne.
async function ecrireLien(l, quoi, nom) { try { await api(l.code, `/signes/${quoi}/${db.duo.id}`, { quoi, nom: nom.slice(0, 30), t: Date.now() }); return true; } catch { feuille('<h2>Pas de réseau</h2><p>Rien n’a été changé. Réessaie quand ça capte.</p>'); return false; } }
const GD = {
  match() { liste1 = 'amis'; duMatch = false; pageAmis(); if (db.duo) { db.duo.vu = Date.now(); garder(); synchro(); } }, amtous() { liste1 = 'amis'; voirListe(); }, amliste() { duMatch = false; voirListe(); }, amretour() { duMatch && pote() ? ecranDuo() : voirListe(); },
  grp(v) { liste1 = v; voirListe(); }, face(v) { if (!personne(v)) return; db.duo.rival = v; duMatch = true; garder(); ecranDuo(); },
  amnouveau: () => reel ? pasIci() : trop() || feuille('<h2>Ajouter un ami</h2><p>Envoie-lui une invitation. Elle sert une seule fois, pour lui seul.</p><button class="principal" data-a="amcreer">Créer une invitation</button>' + choix('rejoindre', 'Il m’a envoyé un code')),
  async amcreer(v, el) { el.disabled = true; const code = hasard(12, ALPHA); await entrerLien({ code, type: 'ami' }); voirListe(); GD.inviter(code); },
  grpnouveau: () => reel ? pasIci() : trop() || feuille(`<h2>Nouveau groupe</h2><p>Jusqu’à ${PLACES + 1} personnes. Tout le monde voit tout le monde.</p><input class="champ" id="gnom" placeholder="Le nom du groupe" maxlength="30"><button class="principal" data-a="grpcreer">Créer</button>`),
  async grpcreer(v, el) { const nom = $('#gnom').value.trim(); if (!nom) return $('#gnom').focus(); el.disabled = true; const code = hasard(12, ALPHA); await entrerLien({ code, type: 'grp', nom, nomT: Date.now() }); liste1 = code; voirListe(); if (await ecrireLien(lienCode(code), 'nom', nom)) GD.inviter(code); },
  grprenommer: v => reel ? pasIci() : feuille(`<h2>Le nom du groupe</h2><input class="champ" id="gnom" value="${esc(lienCode(v).nom)}" maxlength="30"><button class="principal" data-a="grpnomok" data-v="${v}">Enregistrer</button>`),
  async grpnomok(v) { const nom = $('#gnom').value.trim(), l = lienCode(v); if (nom && await ecrireLien(l, 'nom', nom)) { l.nom = nom; l.nomT = Date.now(); garder(); fermer(); voirListe(); } },
  amretirer: v => reel ? pasIci() : confirmer(`Retirer ${esc(personne(v).nom)} ?`, 'Vous ne vous verrez plus, ni l’un ni l’autre. Les groupes en commun restent.', 'amretirerok', esc(v), 'Retirer'),
  async amretirerok(v) { try { for (const l of liens().filter(l => l.type === 'ami' && l.ids.includes(v))) await quitterLien(l); fermer(); duMatch = false; voirListe(); } catch { $('#feuille p').textContent = 'Il faut du réseau pour ça. Réessaie.'; } },
  quitterlien: v => reel ? pasIci() : lienCode(v).type === 'grp' ? confirmer('Quitter le groupe ?', 'Ta carte y est effacée. Tes séances restent sur ton téléphone.', 'quitterok', v, 'Quitter') : confirmer('Annuler l’invitation ?', 'Le code ne marchera plus.', 'quitterok', v, 'Annuler l’invitation'),
  async quitterok(v) { try { await quitterLien(lienCode(v)); fermer(); liste1 = 'amis'; voirListe(); } catch { $('#feuille p').textContent = 'Il faut du réseau pour ça. Réessaie.'; } },
  quandmeme() { $('#accueil').innerHTML = '<h1>Revanche</h1>' + formulaire; }, entrer() { const n = $('#anom').value.trim(); if (!n) return $('#anom').focus(); db.nom = n; db.salles[0].nom = $('#asalle').value.trim() || 'Ma salle'; garder(); menu(); modelesFeuille(true); },
  rejoindre: () => reel ? pasIci() : trop() || feuille('<h2>Ton code</h2><p>Celui d’un ami ou d’un groupe. Tu peux coller le message entier.</p><input class="champ" id="code" placeholder="ABCD-EFGH-JKLM" autocapitalize="characters" autocomplete="off"><p id="codeko" style="margin-top:10px"></p><button class="principal" data-a="codeok">Rejoindre</button>'),
  async codeok() { const ko = t => { const e = $('#codeko'); if (e) e.textContent = t; }, c = propreCode($('#code').value); if (!c) return ko('Il manque des caractères : 12 en tout.'); const deja = lienCode(c); if (deja) return ko(deja.type === 'ami' && !deja.ids.length ? 'C’est ton propre code. Envoie-le à ton ami.' : 'Tu y es déjà.'); ko('Je cherche…');
    try { const j = Object.keys(await api(c, '/joueurs', null, null, '?shallow=true') || {}).filter(k => k !== db.duo?.id), nom = Object.values(await api(c, '/signes/nom') || {}).sort((a, b) => b.t - a.t)[0];
      if (!j.length && !nom) return ko('Personne derrière ce code. Il a peut-être été annulé.'); if (!nom && j.length > 1) return ko('Cette invitation a déjà servi. Demande-lui-en une nouvelle.'); if (nom && j.length > PLACES) return ko('Ce groupe est complet.');
      if (!nom && mesAmis().some(a => a.id === j[0])) return ko('Vous êtes déjà amis.');
      await entrerLien({ code: c, type: nom ? 'grp' : 'ami', nom: nom ? String(nom.nom).slice(0, 30) : '' }); fermer(); liste1 = nom ? c : 'amis'; voirListe(); } catch { ko('Pas de connexion. Réessaie avec du réseau.'); } },
  inviter: v => { const l = lienCode(v); if (reel || !l) return pasIci(); feuille(`<h2>${l.type === 'grp' ? `Invite dans « ${esc(l.nom)} »` : 'Invite ton ami'}</h2><p>${l.type === 'grp' ? 'Le même code pour tout le groupe. Ceux qui l’ont voient tes séances.' : 'Ce code sert une seule fois. Envoie-le seulement à lui.'}</p><div class="code">${joli(l.code)}</div><button class="principal" data-a="envoyercode" data-v="${l.code}">Envoyer</button>` + (l.type === 'ami' ? choix('quitterlien', 'Annuler l’invitation', l.code) : '')); },
  async envoyercode(v) { const l = lienCode(v); try { if (navigator.share) await navigator.share({ text: texteInvite(l) }); else { await navigator.clipboard.writeText(texteInvite(l)); $('#feuille .principal').textContent = 'Copié'; } } catch {} },
  reglesmatch: () => feuille(`<h2>Comment on gagne</h2>${regles()}<p class="doux">La note : série battue 3 points, égalée ou première fois 2, en dessous 1. Tout battre donne 100. Une semaine où l’un des deux ne s’entraîne pas ne compte pas.</p><button class="principal" data-a="fermer">Compris</button>`),
  profil: v => { fermer(); retourProfil = 'amretour'; teinte('pecs'); profil(v); $('.defile').scrollTop = 0; }, enjeu: v => { const l = lienCode(v) || lienDe(pote()?.id); if (reel || !l) return pasIci(); feuille(`<h2>L’enjeu de la semaine</h2><p>${l.type === 'grp' ? 'Le dernier du groupe…' : 'Le perdant…'}</p>` + ['Paie le kebab', 'Paie le shaker', 'Porte le sac de l’autre', 'Fait 30 burpees en vidéo', 'Subit la musique de l’autre'].map(e => choix('enjeuok', e, l.code + '|' + e)).join('') + `<input class="champ" id="enj" placeholder="Autre chose" maxlength="30"><button class="principal" data-a="enjeuok" data-v="${l.code}|">C’est parti</button>` + (l.enjeu?.txt ? choix('enjeuok', 'Enlever l’enjeu', l.code + '|-') : '')); },
  async enjeuok(v) { const [c, e] = v.split('|'), l = lienCode(c), x = e === '-' ? '' : e || $('#enj').value.trim(); if (!x && e !== '-') return $('#enj').focus(); if (!await ecrireLien(l, 'enjeu', x)) return; l.enjeu = { txt: x, t: Date.now() }; garder(); fermer(); document.body.dataset.phase === 'duo' ? ecranDuo() : voirListe(); },
  seanceami(v) { const [i, j] = v.split('|'), moi = i === 'moi', a = moi ? lireCarte('moi', carte()) : personne(i), s = a?.seances.find(o => o.id === j); if (!s) return feuille('<h2>Séance trop ancienne</h2><p>Seules les 20 dernières sont partagées.</p>'); feuille(`<h2>${esc(s.nom)}, ${s.note} sur 100</h2><p class="doux">${esc(a.nom)}, ${dateLongue(dateDe(s.jour))}, ${esc(s.salle)}</p>` + s.exos.map(e => `<div class="ligne"><span>${esc(e[0])}<small>${esc(e[1])}</small></span><span style="text-align:right">${esc(e[2])}</span></div>`).join('') + (moi ? '' : Object.entries(SIGNES).map(([k, t], n) => `<button class="${n ? 'ligne' : 'principal'}" ${n ? 'style="border:0;justify-content:center"' : ''} data-a="signe" data-v="${esc(i)}|${k}|${esc(s.nom)}">${t}</button>`).join(''))); },
  async signe(v, el) { const [i, quoi, c] = v.split('|'); if (reel) return el.textContent = 'Envoyé (pour de faux)'; try { await api(lienDe(i).code, `/signes/${i}/${db.duo.id}`, { quoi, nom: c, t: Date.now() }); el.textContent = 'Envoyé'; } catch { el.textContent = 'Pas de réseau, réessaie'; } },
};
