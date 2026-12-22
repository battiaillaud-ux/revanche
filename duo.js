// Le mode à plusieurs : une carte par joueur, dans un groupe protégé par un code secret.
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', hasard = (n, a) => [...crypto.getRandomValues(new Uint8Array(n))].map(o => a[o % a.length]).join('');
const joli = c => c.match(/.{4}/g).join('-'), propreCode = t => (t.toUpperCase().match(/[A-HJ-NP-Z2-9]{4}-?[A-HJ-NP-Z2-9]{4}-?[A-HJ-NP-Z2-9]{4}/g) || []).at(-1)?.replace(/-/g, '');
const api = async (chemin, v, methode) => { const r = await fetch(`${SERVEUR}/groupes/${db.duo.code}${chemin}.json`, { signal: AbortSignal.timeout?.(8000), ...(methode ? { method: methode } : v ? { method: 'PUT', body: JSON.stringify(v) } : {}) }); if (!r.ok) throw r.status; return r.json(); };
// Ce qui part en ligne : prénom, rang, 20 dernières séances, progression, jours d'entraînement. Jamais la forme du jour.
function carte() {
  const c = cote(db), w = lundi(jourDe(Date.now())), sem = semaines(db), e = db.encours, tr = travail(db, Date.now() - 7 * JOUR);
  const seances = [...db.seances].sort((a, b) => b.debut - a.debut).slice(0, 20).map(s => { const b = bilanSeance(s); return { id: s.id, nom: nomDe(s), teinte: teinteS(s), jour: jourDe(s.debut), salle: salleNom(s.salle), min: s.importe ? 0 : Math.max(1, Math.round((s.fin - s.debut) / 6e4)), note: note(s), g: b.g, p: b.p, t: b.t, rec: records(db, s).length,
    exos: s.exos.filter(e => e.series.length).map(e => [e.nom, [...new Set(e.series.map(x => (e.type === 'duo' ? x.parts : x.parts.slice(0, 1)).map(p => kgs(p.kg)).join(' + ')))].join(', '), e.series.map(x => decrire(x.parts)).join(', ')]) }; });
  const depuis = plusJours(w, -28), jours = Object.fromEntries(db.seances.filter(s => jourDe(s.debut) >= depuis).map(s => [jourDe(s.debut), teinteS(s)]));
  return { nom: db.nom, cote: c.cote, semaine: w, t: Date.now(), detail: JSON.stringify({ seances, progres: progres(db), jours, total: db.seances.length, depuis: db.seances.length ? Math.min(...db.seances.map(s => s.debut)) : 0, travail: tr, enjeu: db.duo?.enjeu || null,
    sem: Object.fromEntries(Object.entries(sem).sort().slice(-30).map(([k, l]) => [k, l.map(q => [q.n, q.id, q.joker ? 1 : 0])])),
    live: e ? { nom: nomDe(e), teinte: teinteS(e), faits: e.exos.filter(x => x.series.length && exoFini(x)).length, total: e.exos.filter(x => !x.passe).length, exo: e.exos[e.i]?.nom || '', t: Date.now() } : null }) };
}
// Tout ce qui arrive d'un autre téléphone est contrôlé avant affichage.
function lireCarte(id, c) { try { const d = JSON.parse(c.detail), n = v => Number.isFinite(+v) ? +v : 0, t = (v, l = 60) => String(v ?? '').slice(0, l), jr = v => /^\d{4}-\d\d-\d\d$/.test(v), ob = o => Object.entries(o && typeof o === 'object' ? o : {});
  return { id, nom: t(c.nom, 20) || 'Joueur', cote: n(c.cote), t: n(c.t), total: n(d.total), depuis: n(d.depuis), seances: (Array.isArray(d.seances) ? d.seances : []).slice(0, 20).filter(s => jr(s.jour)).map(s => ({ id: t(s.id, 30), nom: t(s.nom, 30) || 'Séance', teinte: couleur(s.teinte), jour: s.jour, salle: t(s.salle, 30), min: n(s.min), note: n(s.note), g: n(s.g), p: n(s.p), t: n(s.t), rec: n(s.rec), exos: (Array.isArray(s.exos) ? s.exos : []).slice(0, 20).map(e => [t(e[0]), t(e[1]), t(e[2], 90)]) })),
    progres: Object.fromEntries(ob(d.progres).slice(0, 60).map(([k, v]) => [k, { nom: t(v.nom), p: n(v.p), kg: n(v.kg), reps: n(v.reps) }])),
    jours: Object.fromEntries(ob(d.jours).slice(0, 40).filter(([k]) => jr(k)).map(([k, v]) => [k, couleur(v)])), travail: Object.fromEntries(MUSCLES.map(m => [m, n(d.travail?.[m])]).filter(q => q[1])),
    sem: Object.fromEntries(ob(d.sem).slice(-30).filter(([k, l]) => jr(k) && Array.isArray(l)).map(([k, l]) => [k, l.slice(0, 3).map(q => ({ n: n(q[0]), id: t(q[1], 30), joker: !!q[2] }))])),
    enjeu: d.enjeu ? { txt: t(d.enjeu.txt, 40), t: n(d.enjeu.t) } : null, live: d.live ? { nom: t(d.live.nom, 30), teinte: couleur(d.live.teinte), faits: n(d.live.faits), total: n(d.live.total), exo: t(d.live.exo, 40), t: n(d.live.t) } : null }; } catch { return null; } }
let enSynchro = false, etat = '';
async function synchro() {
  if (reel || !db.duo || !SERVEUR || enSynchro) return; enSynchro = true;
  try { await api('/joueurs/' + db.duo.id, carte()); const g = await api('');
    db.duo.amis = Object.entries(g?.joueurs || {}).filter(([k]) => k !== db.duo.id).map(([k, c]) => lireCarte(k, c)).filter(Boolean).slice(0, 8);
    db.duo.signes = Object.entries(g?.signes?.[db.duo.id] || {}).filter(([k, s]) => SIGNES[s.quoi]).map(([k, s]) => ({ de: k, quoi: s.quoi, nom: String(s.nom ?? '').slice(0, 30), t: +s.t || 0 }));
    db.duo.t = Date.now(); etat = ''; garder();
  } catch { etat = navigator.onLine === false ? 'Pas de réseau.' : 'Synchro impossible pour l’instant.'; }
  enSynchro = false; const p = document.body.dataset.phase; if (p === 'duo') ecranDuo(); if (p === 'menu') badge(); if (p === 'page' && $('#page').dataset.profil) profil($('#page').dataset.profil);
}
const publier = () => { if (db.duo) synchro(); };
const SIGNES = { respect: 'Respect', revanche: 'Je te reprends ça' }, signeNeuf = () => db.duo?.signes?.some(s => s.t > (db.duo.vu || 0));
const enLive = a => a.live && Date.now() - a.live.t < 40 * 6e4 ? a.live : null, potesEnSeance = () => (db.duo?.amis || []).filter(enLive);
const enjeuDe = d => [d.enjeu, ...(d.amis || []).map(a => a.enjeu)].filter(Boolean).sort((a, b) => b.t - a.t)[0]?.txt || '';
const ORDI = ['1re', '2e', '3e']; let rival = 0;
const pote = () => db.duo?.amis?.[Math.min(rival, (db.duo.amis.length || 1) - 1)];
// Tout le match en un objet : manches, phrase du moment, qui doit jouer.
function etatMatch(a) {
  const w = lundi(jourDe(Date.now())), sa = semaines(db), moi = sa[w] || [], lui = a?.sem[w] || [], d = duelSemaine(moi, lui, false), pal = a ? palmares(sa, a.sem, w) : [], n = a && esc(a.nom), i = moi.length;
  let phr, sous;
  if (!a) [phr, sous] = ['Ton pote n’est pas encore là.', 'Envoie-lui le code, le match démarre dès qu’il arrive.'];
  else if (d.gagnant === 'a') [phr, sous] = ['Tu as gagné la semaine.', enjeuDe(db.duo) ? `${n} te doit : ${esc(enjeuDe(db.duo).toLowerCase())}.` : 'Savoure. Lundi, on remet ça.'];
  else if (d.gagnant === 'b') [phr, sous] = [`${n} prend la semaine.`, enjeuDe(db.duo) ? `Tu lui dois : ${esc(enjeuDe(db.duo).toLowerCase())}. Revanche lundi.` : 'Revanche lundi.'];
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
  const d = db.duo; teinte('pecs'); if (!d) return seul(); phase('duo');
  const a = pote(), { moi, lui, d: m, pal, phr, sous, i, w } = etatMatch(a), h = H < 700 ? .35 : .38, r = .2, haut = v => .42 + v * .4;
  viser(scene('pecs', { h, x: .25, y: haut(m.a), r, decor: 0, lum: .85, x2: .75, y2: a ? haut(m.b) : -.6, r2: r }), .12);
  const y = v => h * H - haut(v) * r * W, fin = 7 - ((dateDe(jourDe(Date.now())).getDay() + 6) % 7), gs = pal.filter(q => q.gagnant === 'a').length, gl = pal.filter(q => q.gagnant === 'b').length, en = enjeuDe(d), li = a && enLive(a);
  let s = `<header><h1>Le match</h1></header><div class="camp" style="top:${y(m.a)}px"><div class="gros">${m.a}</div></div>${a ? `<div class="camp d" style="top:${y(m.b)}px"><div class="gros">${m.b}</div></div>` : ''}
    <div class="noms" style="top:${h * H + 8}px"><button data-a="profil" data-v="moi">${esc(db.nom)}</button><button data-a="${a ? 'profil' : 'inviter'}" data-v="${a ? esc(a.id) : ''}">${a ? esc(a.nom) : 'Inviter'}</button></div><div class="panneau" style="top:${h * H + 52}px">
    <div class="phrase"><b>${phr}</b><span>${sous}</span></div>`;
  if (d.amis?.length > 1) s += onglets('rival', d.amis.map((o, k) => [o.nom, k]), d.amis.indexOf(a));
  if (li) s += `<button class="live" data-a="profil" data-v="${esc(a.id)}"><i></i><span>${esc(a.nom)} s’entraîne en ce moment<small>${esc(li.nom)}, ${li.faits ? `${li.faits} exercice${li.faits > 1 ? 's' : ''} sur ${li.total}` : 'ça commence'}</small></span></button>`;
  s += `<div class="manches">${m.m.map((q, k) => { const c = (v, l, cote, b) => `<button class="${cote} ${q.qui === b ? 'gagne' : q.qui && q.qui !== 'nul' ? 'perdu' : ''} ${v == null ? 'vide' : ''}" ${v == null ? 'disabled' : `data-a="${b === 'a' ? 'detail' : 'seanceami'}" data-v="${esc(b === 'a' ? l[k].id : a.id + '|' + l[k].id)}"`}>${v ?? '–'}${l[k]?.joker ? '<small>joker</small>' : ''}</button>`; return `<div class="manche ${k === i && !m.gagnant ? 'prochaine' : ''}">${c(q.x, moi, 'g', 'a')}<span>Manche ${k + 1}<small>${q.qui === 'a' ? 'Pour toi' : q.qui === 'b' ? `Pour ${esc(a.nom)}` : q.qui === 'nul' ? 'Partagée' : k === i ? 'À toi' : `${ORDI[k]} séance`}</small></span>${c(q.y, lui, 'd', 'b')}</div>`; }).join('')}</div>`;
  s += (i < MANCHES && !m.gagnant && !E() ? `<button class="principal" data-a="finmenu">Jouer la manche ${i + 1}</button>` : '') + `<p class="doux petit centre">${etat || (fin === 1 ? 'Dernier jour. Nouveau match demain.' : `Encore ${fin} jours dans ce match.`)}</p>`;
  s += choix('enjeu', en ? `L’enjeu : ${esc(en.toLowerCase())}` : 'Mettre un enjeu', '', en ? 'Pour le perdant de la semaine' : 'Le perdant paie quoi ?');
  for (const g of d.signes || []) { const o = d.amis.find(q => q.id === g.de); if (o && Date.now() - g.t < 7 * JOUR) s += `<div class="ligne"><span>${esc(o.nom)} : « ${SIGNES[g.quoi]} »${g.nom ? `<small>Pour ta séance ${esc(g.nom.toLowerCase())}</small>` : ''}</span></div>`; }
  if (a) s += choix('profil', `Le profil de ${esc(a.nom)}`, esc(a.id), `${rangDe(a.cote).nom}, ${a.total} séance${a.total > 1 ? 's' : ''}`);
  if (pal.length) s += `<h2>Semaines gagnées</h2><div class="palm"><span class="gros">${gs}</span><div>${pal.slice(-12).map(q => `<i class="${q.gagnant}"></i>`).join('')}</div><span class="gros">${gl}</span></div>`;
  s += '<h2>Le groupe</h2>' + choix('reglesmatch', 'Comment on gagne') + choix('profil', 'Ton profil', 'moi', 'Exactement ce que tes potes voient') + choix('inviter', 'Inviter un pote') + choix('quitterduo', 'Quitter le groupe'); const y1 = $('.panneau')?.scrollTop || 0; $('#duo').innerHTML = s + '</div>'; $('.panneau').scrollTop = y1;
}
setInterval(() => { if (document.body.dataset.phase === 'duo' && !document.hidden) synchro(); }, 3e4);
// ---------- profil : le tien ou celui d'un pote, même page
function profil(id) {
  const a = id === 'moi' ? lireCarte('moi', carte()) : db.duo?.amis?.find(o => o.id === id); if (!a) return ecranDuo(); const moi = id === 'moi', r = rangDe(a.cote), li = enLive(a), w = lundi(jourDe(Date.now())), auj = jourDe(Date.now()), pm = moi ? {} : progres(db);
  const cases = Array.from({ length: 35 }, (_, i) => plusJours(w, i - 28)), cette = cases.slice(28).filter(j => a.jours[j]).length, forts = Object.entries(a.progres).sort((x, y) => (pm[y[0]] ? 1 : 0) - (pm[x[0]] ? 1 : 0) || y[1].p - x[1].p).slice(0, 8);
  page(esc(a.nom), `<div class="tuiles"><div><b>${r.nom}</b><small>${a.cote} points</small></div><div><b>${a.total}</b><small>séance${a.total > 1 ? 's' : ''}</small></div><div><b>${cette}</b><small>cette semaine</small></div></div>` +
    (li ? `<div class="live"><i></i><span>En séance maintenant<small>${esc(li.nom)}, ${li.faits} sur ${li.total}${li.exo ? `, sur ${esc(li.exo.toLowerCase())}` : ''}</small></span></div>` : a.seances[0] ? `<p class="doux">Dernière séance : ${esc(a.seances[0].nom.toLowerCase())}, ${a.seances[0].jour === auj ? 'aujourd’hui' : ecartJours(a.seances[0].jour, auj) === 1 ? 'hier' : `il y a ${ecartJours(a.seances[0].jour, auj)} jours`}.</p>` : '<p class="doux">Pas encore de séance.</p>') +
    `<h2>5 dernières semaines</h2><div class="cal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(j => `<small>${j}</small>`).join('')}${cases.map(j => `<i class="${j > auj ? 'futur' : ''} ${j === auj ? 'auj' : ''}" ${a.jours[j] ? `style="background:${CIEL[a.jours[j]].p}"` : ''}></i>`).join('')}</div>` +
    `<h2>Son corps, 7 derniers jours</h2>`.replace('Son', moi ? 'Ton' : 'Son') + `<div class="corps"><canvas id="corps" role="img" aria-label="Muscles travaillés"></canvas>${legendeCorps(a.travail)}</div>` +
    '<h2>Séances</h2>' + (a.seances.length ? a.seances.map(q => `<button class="ligne" data-a="seanceami" data-v="${esc(a.id)}|${esc(q.id)}" style="--c:${CIEL[q.teinte].p}"><span><i class="point" style="background:${CIEL[q.teinte].p}"></i>${esc(q.nom)}<small>${dateLongue(dateDe(q.jour), { weekday: 'short', day: 'numeric', month: 'long' })}${q.min ? `, ${q.min} min` : ''}${q.rec ? `, ${q.rec} record${q.rec > 1 ? 's' : ''}` : ''}</small></span><span class="gros">${q.note}</span></button>`).join('') : '<p class="doux">Aucune pour l’instant.</p>') +
    (forts.length ? `<h2>${moi ? 'Tes progrès' : 'Face à face'}</h2><p class="doux petit" style="margin-bottom:8px">Progression depuis le départ, chacun sur ses machines.</p>` + forts.map(([k, v]) => { const f = q => q ? `<b>${signe(q.p)} %</b><small>${q.reps} reps, ${kgs(q.kg)}</small>` : '<small>pas fait</small>'; return moi ? `<div class="ligne"><span>${esc(v.nom)}<small>${v.reps} reps, ${kgs(v.kg)}</small></span><b>${signe(v.p)} %</b></div>` : `<div class="face"><div>${f(pm[k])}</div><div class="doux">${esc(v.nom)}</div><div>${f(v)}</div></div>`; }).join('') : ''), db.duo ? 'match' : 'reglages');
  $('#page').dataset.profil = id; corpsTr = a.travail; vise1 = -1; sculpter();
}
function seul() { page('Le match', `<p class="une">Toi contre un pote. 3 manches par semaine.</p>${regles()}<p class="doux" style="margin:14px 0">Il verra ton prénom, ton rang, tes 20 dernières séances avec le nom de la salle, tes progrès, et quand tu es en séance. Pas ta forme du jour.</p>` + (SERVEUR ? '<button class="principal" data-a="creerduo">Créer un match</button>' + choix('rejoindre', 'J’ai un code') : '<p>Le mode à deux n’est pas encore en ligne.</p>') + choix('profil', 'Ton profil', 'moi', 'Exactement ce que tes potes verront') + (reel ? '' : choix('exemple', 'Voir un exemple', 'match', 'Un match inventé, déjà lancé'))); }
const regles = () => `<ol class="regles"><li><b>Une séance, une note.</b><span>Sur 100. Plus tu bats tes anciens scores, plus elle monte. Le poids ne compte pas.</span></li><li><b>Ta 1re séance contre sa 1re.</b><span>Meilleure note gagne la manche. Pareil pour la 2e et la 3e.</span></li><li><b>2 manches, et la semaine est à toi.</b><span>Une 4e séance est un joker : elle remplace ta moins bonne note. Lundi, on recommence.</span></li></ol>`;
const texteInvite = () => `Je te défie sur Revanche. Ouvre ${location.origin + location.pathname.replace('index.html', '')} dans Safari, ajoute-la à l’écran d’accueil, puis Match, « J’ai un code » : ${joli(db.duo.code)}`;
function bienvenue() { phase('accueil'); teinte('epaules'); viser(scene('epaules', { h: .5, x: .5, r: .3, y: .5 })); const ios = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
  $('#accueil').innerHTML = `<h1>Revanche</h1>` + (ios ? '<p>Pour l’installer : bouton Partager de Safari, puis « Sur l’écran d’accueil ». Ouvre-la ensuite depuis l’icône : tes données seront là-bas.</p><button class="principal" data-a="quandmeme">Continuer dans Safari</button>' : formulaire); }
const formulaire = '<p>Ton seul adversaire, c’est toi la dernière fois.</p><input class="champ" id="anom" placeholder="Ton prénom" maxlength="20" autocomplete="given-name"><input class="champ" id="asalle" placeholder="Ta salle" maxlength="30"><button class="principal" data-a="entrer">On y va</button><div class="pied"><button class="discret" data-a="importer">J’ai une sauvegarde</button><button class="discret" data-a="exemple">Voir un exemple</button></div>';
const entrerGroupe = async code => { db.duo = { code, id: db.duo?.id || 'j' + hasard(16, 'abcdefghijkmnpqrstuvwxyz23456789'), amis: [], signes: [], vu: Date.now() }; garder(); fermer(); ecranDuo(); await synchro(); };
const GD = {
  match() { ecranDuo(); if (db.duo) { db.duo.vu = Date.now(); garder(); synchro(); } }, rival(v) { rival = +v; ecranDuo(); },
  quandmeme() { $('#accueil').innerHTML = '<h1>Revanche</h1>' + formulaire; }, entrer() { const n = $('#anom').value.trim(); if (!n) return $('#anom').focus(); db.nom = n; db.salles[0].nom = $('#asalle').value.trim() || 'Ma salle'; garder(); menu(); modelesFeuille(true); },
  async creerduo() { if (reel) return pasIci(); await entrerGroupe(hasard(12, ALPHA)); GD.inviter(); }, rejoindre: () => reel ? pasIci() : feuille('<h2>Ton code</h2><input class="champ" id="code" placeholder="ABCD-EFGH-JKLM" autocapitalize="characters" autocomplete="off"><p id="codeko" style="margin-top:10px"></p><button class="principal" data-a="codeok">Rejoindre</button>'),
  async codeok() { const c = propreCode($('#code').value); if (!c) return $('#codeko').textContent = 'Il manque des caractères : 12 en tout.'; $('#codeko').textContent = 'Je cherche…'; const av = db.duo; db.duo = { code: c };
    try { const g = await api(''); db.duo = av; if (!g?.joueurs) return $('#codeko').textContent = 'Aucun match avec ce code.'; await entrerGroupe(c); } catch { db.duo = av; $('#codeko').textContent = 'Pas de connexion. Réessaie avec du réseau.'; } },
  inviter: () => reel ? pasIci() : feuille(`<h2>Invite ton pote</h2><p>Le code donne accès au match : envoie-le seulement à lui.</p><div class="code">${joli(db.duo.code)}</div><button class="principal" data-a="envoyercode">Envoyer</button>`),
  async envoyercode() { try { if (navigator.share) await navigator.share({ text: texteInvite() }); else { await navigator.clipboard.writeText(texteInvite()); $('#feuille .principal').textContent = 'Copié'; } } catch {} },
  reglesmatch: () => feuille(`<h2>Comment on gagne</h2>${regles()}<p class="doux">La note : série battue 3 points, égalée ou première fois 2, en dessous 1. Tout battre donne 100. Une semaine où l’un des deux ne s’entraîne pas ne compte pas.</p><button class="principal" data-a="fermer">Compris</button>`),
  profil: v => { fermer(); teinte('pecs'); profil(v); $('.defile').scrollTop = 0; }, enjeu: () => feuille('<h2>L’enjeu de la semaine</h2><p>Le perdant…</p>' + ['Paie le kebab', 'Paie le shaker', 'Porte le sac de l’autre', 'Fait 30 burpees en vidéo', 'Choisit rien : l’autre met sa musique'].map(e => choix('enjeuok', e, e)).join('') + '<input class="champ" id="enj" placeholder="Autre chose" maxlength="40"><button class="principal" data-a="enjeuok" data-v="">C’est parti</button>'),
  enjeuok(v) { const x = v || $('#enj').value.trim(); if (!x) return $('#enj').focus(); db.duo.enjeu = { txt: x, t: Date.now() }; garder(); publier(); fermer(); ecranDuo(); },
  seanceami(v) { const [i, j] = v.split('|'), moi = i === 'moi', a = moi ? lireCarte('moi', carte()) : db.duo.amis.find(o => o.id === i), s = a?.seances.find(o => o.id === j); if (!s) return feuille('<h2>Séance trop ancienne</h2><p>Seules les 20 dernières sont partagées.</p>'); feuille(`<h2>${esc(s.nom)}, ${s.note} sur 100</h2><p class="doux">${esc(a.nom)}, ${dateLongue(dateDe(s.jour))}, ${esc(s.salle)}</p>` + s.exos.map(e => `<div class="ligne"><span>${esc(e[0])}<small>${esc(e[1])}</small></span><span style="text-align:right">${esc(e[2])}</span></div>`).join('') + (moi ? '' : Object.entries(SIGNES).map(([k, t], n) => `<button class="${n ? 'ligne' : 'principal'}" ${n ? 'style="border:0;justify-content:center"' : ''} data-a="signe" data-v="${esc(i)}|${k}|${esc(s.nom)}">${t}</button>`).join(''))); },
  async signe(v, el) { const [i, quoi, c] = v.split('|'); if (reel) return el.textContent = 'Envoyé (pour de faux)'; try { await api(`/signes/${i}/${db.duo.id}`, { quoi, nom: c, t: Date.now() }); el.textContent = 'Envoyé'; } catch { el.textContent = 'Pas de réseau, réessaie'; } },
  quitterduo: () => reel ? pasIci() : confirmer('Quitter le groupe ?', 'Ta carte est effacée en ligne. Tes séances restent sur ton téléphone.', 'quitterok', '', 'Quitter'),
  async quitterok() { try { await api('/joueurs/' + db.duo.id, null, 'DELETE'); db.duo = null; garder(); fermer(); menu(); } catch { $('#feuille p').textContent = 'Il faut du réseau pour effacer ta carte. Réessaie.'; } },
};
