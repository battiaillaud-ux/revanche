// Les règles du jeu. Aucune ligne d'affichage ici.
const JOUR = 864e5;
// Une séance finie à 1h du matin compte pour la veille.
const jourDe = t => { const d = new Date(t - 4 * 36e5); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const dateDe = j => { const [a, m, d] = j.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const plusJours = (j, n) => { const d = dateDe(j); d.setDate(d.getDate() + n); return jourDe(d.getTime()); };
const ecartJours = (a, b) => Math.round((dateDe(b) - dateDe(a)) / JOUR);

// Une séance peut avoir sa version par salle (programme[k].salles[id de la salle]). Sinon, la version commune.
const exosA = (db, k, salle = db.salle) => db.programme[k]?.salles?.[salle] ?? db.programme[k]?.exos;
const tousExos = db => Object.values(db.programme).flatMap(p => [...Object.values(p.salles || {}).flat(), ...p.exos]);
const derniereSeance = db => db.seances.reduce((m, s) => { const j = jourDe(s.debut); return !m || j > m.jour || (j === m.jour && s.debut > (m.t || 0)) ? { cle: s.cle, jour: j, t: s.debut, pos: s.pos, s } : m; }, db.avant);
const cycleDe = db => { const c = (db.cycle || []).filter(k => k === 'repos' || db.programme[k]); return c.some(k => k !== 'repos') ? c : Object.keys(db.programme); };
// Le planning glisse tout seul : une séance pas faite reste la prochaine, un repos passé est consommé.
function planning(db, t, n = 7) {
  const C = cycleDe(db), L = C.length, auj = jourDe(t), der = derniereSeance(db), sortie = [];
  let p = der ? (C[der.pos] === der.cle ? der.pos : C.indexOf(der.cle)) + 1 : 0, j = der ? plusJours(der.jour, 1) : auj;
  if (!der) while (C[p % L] === 'repos') p++;
  if (der?.jour >= auj) { sortie.push({ jour: auj, cle: der.cle, fait: true }); j = plusJours(auj, 1); }
  else while (j < auj) { if (C[p % L] === 'repos') p++; j = plusJours(j, 1); }
  if (!sortie.length && db.pasAujourdhui === auj && C[p % L] !== 'repos') { sortie.push({ jour: auj, cle: 'repos', decale: true }); j = plusJours(j, 1); }
  while (sortie.length < n) { sortie.push({ jour: j, cle: C[p % L], pos: p % L }); p++; j = plusJours(j, 1); }
  return sortie;
}
// Une séance laissée ouverte 6 h est finie : ce qui est noté part dans l'historique, une séance vide disparaît.
const dernierGeste = s => Math.max(s.debut, ...s.exos.flatMap(e => e.series.map(x => x.t || 0)));
const oubliee = (s, t) => !!s && t - dernierGeste(s) > 6 * 36e5;
const seanceNette = s => { const { i, repos, brouillon, termine, ...net } = s; net.fin = dernierGeste(s); net.exos = s.exos.map(({ propose, charges, monte, ...e }) => e); return net; };
// Un saut de charge au-dessus de 10 kg est une charge tapée dans la mauvaise case : on revient à 5.
const SAUT = 10; function reparerSauts(db) { for (const e of [...tousExos(db), ...(db.encours?.exos || [])]) if (!(e.pas > 0 && e.pas <= SAUT)) e.pas = 5; return db; }
const enRetour = (db, t) => { const d = derniereSeance(db); return !!d && ecartJours(d.jour, jourDe(t)) > 7; };
// Séries par gros muscle visé, pour prévenir quand deux séances se marchent dessus.
const GROS = { pecs: 'Pecs déjà faits', dos: 'Dos déjà fait', epaules: 'Épaules déjà faites', quadriceps: 'Cuisses déjà faites', ischios: 'Cuisses déjà faites' };
const visees = exos => { const r = {}; for (const e of exos || []) { const m = e.muscles?.[0], n = e.series ? e.series.length : e.nb; if (m) r[m] = (r[m] || 0) + n; } return r; };
function alerte(db, cle, t) {
  const auj = jourDe(t), der = derniereSeance(db), ici = visees(exosA(db, cle));
  if (der && ecartJours(der.jour, auj) <= 1) { const la = visees(der.s?.exos || exosA(db, der.cle)), m = Object.keys(GROS).find(k => ici[k] >= 4 && la[k] >= 4); if (m) return `${GROS[m]} ${ecartJours(der.jour, auj) ? 'hier' : 'aujourd’hui'}. C’est toi qui vois.`; }
  return '';
}

const etiquettes = (e, i) => e.type === 'uni' ? ['Gauche', 'Droite'] : e.type === 'duo' ? e.noms : e.type === 'rp' && i === 0 ? ['Série', 'Mini 1', 'Mini 2'] : [''];
const fourchette = (e, i) => e.type === 'rp' && i > 0 ? [10, 10] : [e.min, e.max];
// Back-off : les séries après le rest-pause, ou la dernière série si l'exercice le demande.
const estBackoff = (e, i) => i > 0 && (e.type === 'rp' || (!!e.backoff && i === e.nb - 1));
const PAUSE = 15, pauseDe = e => e.pause ?? PAUSE, reposBo = e => e.reposBo ?? e.repos, aBackoff = e => e.nb > 1 && (e.type === 'rp' || !!e.backoff);
const reposApres = e => estBackoff(e, e.series.length) && e.series.length < e.nb ? reposBo(e) : e.repos;
// Change le jour d'une séance en gardant son heure. Jamais dans le futur.
function deplacerSeance(s, jour, t) {
  const d = new Date(s.debut); d.setDate(d.getDate() + ecartJours(jourDe(s.debut), jour)); let dt = d.getTime() - s.debut; dt -= Math.max(0, (s.fin || s.debut) + dt - t);
  s.debut += dt; if (s.fin) s.fin += dt; for (const e of s.exos) for (const x of e.series) if (x.t) x.t += dt;
}
const seancesDe = (db, id, salle) => db.seances.filter(s => s.salle === salle && s.exos.some(e => e.id === id && e.series.length)).sort((a, b) => b.debut - a.debut);

// Score à battre : la même série, dans la même salle, la dernière fois qu'elle était propre.
function cible(db, e, i, salle, retour) {
  let c = null;
  for (const s of seancesDe(db, e.id, salle)) { const x = s.exos.find(o => o.id === e.id && o.series.length).series[i]; if (x?.propre) { c = x.parts; break; } }
  c ??= db.depart[salle]?.[e.id]?.[i];
  if (!c || c.length !== etiquettes(e, i).length) return null;
  return c.map(p => ({ kg: p.kg, reps: p.reps == null ? null : retour ? Math.max(1, Math.floor(p.reps * .9)) : p.reps }));
}
function verdict(parts, c, propre) {
  if (!propre) return { type: 'sale', ecart: 0, kg: 0 };
  if (!c || !c.some(p => p.reps != null)) return { type: 'marque', ecart: 0, kg: 0 };
  let ecart = 0, kg = 0, leger = false;
  parts.forEach((p, k) => { if (c[k].reps == null) return; ecart += p.reps - c[k].reps; if (p.kg < c[k].kg) leger = true; kg = Math.max(kg, p.kg - c[k].kg); });
  const type = leger ? 'leger' : ecart > 0 ? 'battu' : ecart === 0 ? (kg > 0 ? 'battu' : 'tenu') : kg > 0 ? 'marque' : 'dessous';
  return { type, ecart, kg };
}
const POINTS = { battu: 3, tenu: 2, dessous: 1, leger: 1, marque: 1, sale: 0 };
const juger = s => Object.assign(s, verdict(s.parts, s.cible, s.propre));
const bilanExo = e => { const n = t => e.series.filter(s => s.type === t).length, g = n('battu'), p = n('dessous');
  return { g, p, t: n('tenu'), mot: g + p + n('tenu') === 0 ? 'Première marque posée' : g > p ? 'Duel gagné' : g < p ? 'Duel perdu, revanche notée' : 'Duel nul' }; };
function bilanSeance(s) {
  const l = s.exos.flatMap(e => e.series.map(x => ({ ...x, exo: e }))), b = { g: 0, p: 0, t: 0, points: 0, series: l.length, reps: 0, plus: 0 };
  for (const x of l) { if (x.type === 'battu') { b.g++; b.plus += Math.max(0, x.ecart); } if (x.type === 'dessous') b.p++; if (x.type === 'tenu') b.t++; b.points += POINTS[x.type]; b.reps += x.parts.reduce((a, p) => a + p.reps, 0); }
  b.exosGagnes = s.exos.filter(e => { const r = bilanExo(e); return r.g > r.p; }).length;
  b.moment = l.filter(x => x.type === 'battu').sort((u, v) => v.ecart - u.ecart || v.kg - u.kg)[0] || null;
  return b;
}
// Une ligne de marque par mouvement (les deux mouvements d'un enchaînement sont séparés ; en unilatéral, le côté faible compte).
function marques(e, parts) {
  if (e.type === 'duo') return parts.filter(p => p.reps != null).map((p, k) => ({ cle: e.mvt + '/' + e.noms[k], nom: e.noms[k], kg: p.kg, reps: p.reps }));
  if (e.type === 'uni') return [{ cle: e.mvt, nom: e.nom, kg: parts[0].kg, reps: Math.min(...parts.map(p => p.reps)) }];
  return [{ cle: e.mvt, nom: e.nom, kg: parts[0].kg, reps: parts[0].reps }];
}
function records(db, s) {
  const avant = {}; const poser = m => { const a = avant[m.cle] ??= { max: 0, reps: {} }; a.max = Math.max(a.max, m.kg); a.reps[m.kg] = Math.max(a.reps[m.kg] || 0, m.reps); };
  const connus = Object.fromEntries([...tousExos(db), ...s.exos].map(e => [e.id, e]));
  for (const [id, l] of Object.entries(db.depart[s.salle] || {})) if (connus[id]) l.forEach(p => marques(connus[id], p).forEach(poser));
  for (const o of db.seances) if (o.salle === s.salle && o.debut < s.debut) for (const e of o.exos) for (const x of e.series) if (x.propre) marques(e, x.parts).forEach(poser);
  const r = {};
  for (const e of s.exos) for (const x of e.series) if (x.propre) for (const m of marques(e, x.parts)) {
    const a = avant[m.cle]; if (!a) continue;
    const quoi = m.kg > a.max ? 'charge' : a.reps[m.kg] && m.reps > a.reps[m.kg] ? 'reps' : null; if (!quoi) continue;
    if (!r[m.cle] || m.kg > r[m.cle].kg || (m.kg === r[m.cle].kg && m.reps > r[m.cle].reps)) r[m.cle] = { ...m, quoi };
  }
  return Object.values(r);
}
// Monter la charge : toutes les séries en haut de la fourchette, propres, avec 2 reps de marge.
// Une dernière série poussée à l'échec compte si elle dépasse le haut de 2 reps : c'est la même marge.
function peutMonter(db, e, salle) {
  const s = seancesDe(db, e.id, salle)[0]; if (!s || s.retour) return false;
  const l = s.exos.find(o => o.id === e.id && o.series.length).series;
  return l.length >= e.nb && l.every((x, i) => { const [, max] = fourchette(e, i), p = e.type === 'rp' ? x.parts.slice(0, 1) : x.parts; return x.propre && p.every(q => q.reps >= max && q.reps + x.rir >= max + 2); });
}
const dureeSerie = e => ({ normal: 35, uni: 80, duo: 70, rp: 75 })[e.type];
const minutes = exos => Math.round(exos.reduce((t, e) => { const n = e.passe ? 0 : Math.max(0, e.nb - (e.series?.length || 0)); return t + (n ? 60 + n * (dureeSerie(e) + e.repos) : 0); }, 0) / 60);
function raccourcir(exos, max) {
  const reste = e => e.passe ? 0 : e.nb - e.series.length;
  while (minutes(exos) > max) {
    const gros = exos.filter(e => reste(e) > 2).sort((a, b) => reste(b) - reste(a) || exos.indexOf(b) - exos.indexOf(a))[0];
    if (gros) { gros.nb--; continue; }
    const actifs = exos.filter(e => reste(e) > 0); if (actifs.length < 2) break;
    actifs.at(-1).passe = true;
  }
}
function nouvelleSeance(db, cle, t) {
  return { id: 's' + t, cle, nom: db.programme[cle].nom, teinte: db.programme[cle].teinte || cle, pos: cycleDe(db).indexOf(cle), salle: db.salle, debut: t, fin: null, retour: enRetour(db, t), allege: false, i: 0, repos: null, brouillon: null,
    exos: exosA(db, cle).map(e => ({ ...structuredClone(e), passe: false, series: [] })) };
}
const exoFini = e => e.passe || e.series.length >= e.nb;
const suivant = s => { for (let k = 0; k < s.exos.length; k++) { const i = (s.i + k) % s.exos.length; if (!exoFini(s.exos[i])) return i; } return -1; };
// Dernière charge connue ailleurs, pour aider à choisir une charge de départ.
function chargeAilleurs(db, e, salle) {
  const ok = [];
  for (const [sa, l] of Object.entries(db.depart)) for (const o of tousExos(db)) if (o.mvt === e.mvt && l[o.id]) ok.push({ salle: sa, kg: l[o.id][0].map(q => q.kg), t: 0 });
  for (const s of db.seances) for (const o of s.exos) if (o.mvt === e.mvt && o.series.length) ok.push({ salle: s.salle, kg: o.series[0].parts.map(q => q.kg), t: s.debut });
  return ok.sort((a, b) => (b.salle === salle) - (a.salle === salle) || b.t - a.t)[0] || null;
}
function brouillon(db, s) {
  const e = s.exos[s.i], i = e.series.length, c = cible(db, e, i, s.salle, s.retour), prec = e.type === 'rp' ? null : e.series[i - 1], noms = etiquettes(e, i), [min] = fourchette(e, i);
  const parts = noms.map((_, k) => {
    const pp = prec?.parts[k], pc = prec?.cible?.[k];
    let kg = pp && (!c || !pc || pp.kg !== pc.kg) ? pp.kg : c ? c[k].kg : e.charges?.[k] ?? e.charges?.[0] ?? null;
    if (estBackoff(e, i)) kg = c ? c[k].kg : Math.max(e.pas, Math.round((e.series[0].parts[k] ?? e.series[0].parts[0]).kg * .8 / e.pas) * e.pas);   // première fois : 20 % de moins
    if (c && e.monte && (!pp || estBackoff(e, i))) kg = c[k].kg + e.pas;
    const reps = c && c[k].reps != null && c[k].kg === kg ? c[k].reps : pp ? pp.reps : e.type === 'rp' && i === 0 && k ? 2 : min;
    return { kg, reps };
  });
  return { parts, cible: c, rir: i === e.nb - 1 && s.forme !== 'cuit' ? 0 : 2, propre: true, sel: e.type === 'uni' ? -1 : 0 };
}

// ---------- rang et match : chacun est jugé contre son propre passé, jamais sur les kilos
const RANGS = [['Inconnu', 1000], ['Habitué', 1100], ['Costaud', 1300], ['Patron', 1600], ['Baron', 2100], ['Légende', 2800]];
const rangDe = c => { let i = 0; while (RANGS[i + 1] && c >= RANGS[i + 1][1]) i++; return { i, nom: RANGS[i][0], suivant: RANGS[i + 1] || null }; };
const lundi = j => plusJours(j, -((dateDe(j).getDay() + 6) % 7));
// Une seule séance par jour et cinq par semaine comptent : s'entraîner en plus ne rapporte rien.
function comptees(db) {
  const jours = {}, sem = {}, l = [];
  for (const s of [...db.seances].sort((a, b) => a.debut - b.debut)) { const j = jourDe(s.debut), w = lundi(j); if (s.importe || jours[j] || (sem[w] || 0) >= 5) continue; jours[j] = 1; sem[w] = (sem[w] || 0) + 1; l.push(s); }
  return l;
}
function cote(db) {
  let c = RANGS[0][1]; const delta = {};
  for (const s of comptees(db)) {
    const b = bilanSeance(s), n = b.g + b.p + b.t; let d = 5;                       // venir compte déjà
    if (n >= 4) d += Math.round(((b.g + b.t / 2) / n - .5) * 40);
    d = Math.max(s.retour || s.forme === 'cuit' ? 5 : -8, Math.min(25, d)); const sol = RANGS[rangDe(c).i][1], v = Math.max(sol, c + d); delta[s.id] = v - c; c = v;   // un rang gagné ne se perd pas
  }
  return { cote: c, delta };
}
const PTS_MATCH = { battu: 3, tenu: 2, marque: 2, dessous: 1, leger: 1, sale: 0 };
const note = s => { const l = s.exos.flatMap(e => e.series); return l.length ? Math.round(100 * l.reduce((t, x) => t + PTS_MATCH[x.type], 0) / (3 * Math.max(6, l.length))) : 0; };
// Un match = une semaine, trois manches. Manche 1 : ta 1re séance contre sa 1re. Une 4e séance sert de joker.
const MANCHES = 3;
function semaines(db) { const r = {}; for (const s of comptees(db)) (r[lundi(jourDe(s.debut))] ??= []).push({ n: note(s), id: s.id }); for (const w in r) { const l = r[w].slice(0, MANCHES), j = r[w][MANCHES]; if (j) { const k = l.reduce((m, x, i) => x.n < l[m].n ? i : m, 0); if (j.n > l[k].n) l[k] = { ...j, joker: true }; } r[w] = l; } return r; }
function duelSemaine(a = [], b = [], finie) {
  const m = Array.from({ length: MANCHES }, (_, i) => { const x = a[i]?.n, y = b[i]?.n; return { x, y, qui: x == null && y == null ? null : x == null ? (finie ? 'b' : null) : y == null ? (finie ? 'a' : null) : x > y ? 'a' : y > x ? 'b' : 'nul' }; });
  const ga = m.filter(q => q.qui === 'a').length, gb = m.filter(q => q.qui === 'b').length, t = l => l.reduce((s, q) => s + q.n, 0), plein = finie || m.every(q => q.qui);
  return { m, a: ga, b: gb, gagnant: ga > MANCHES / 2 ? 'a' : gb > MANCHES / 2 ? 'b' : !plein ? null : ga !== gb ? (ga > gb ? 'a' : 'b') : t(a) === t(b) ? 'nul' : t(a) > t(b) ? 'a' : 'b' };
}
// Palmarès : seulement les semaines finies où les deux se sont entraînés. Des vacances ne font perdre personne.
const palmares = (sa, sb, w) => Object.keys(sa).filter(k => k < w && sb[k]).sort().map(k => ({ w: k, ...duelSemaine(sa[k], sb[k], true) }));
// Progression par mouvement, dans une même salle, depuis le point de départ (force estimée, formule d'Epley).
function progres(db) {
  const f = m => m.kg * (1 + m.reps / 30), suivi = {}, connus = Object.fromEntries([...tousExos(db), ...db.seances.flatMap(s => s.exos)].map(e => [e.id, e]));
  const poser = (salle, l, vrai) => { const top = {}; l.forEach(m => { if (m.kg > 0 && (!top[m.cle] || f(m) > f(top[m.cle]))) top[m.cle] = m; }); for (const m of Object.values(top)) { const k = m.cle + '|' + salle; (suivi[k] ??= { cle: m.cle, nom: m.nom, l: [], vrais: 0 }).l.push(m); if (vrai) suivi[k].vrais++; } };
  for (const [salle, exos] of Object.entries(db.depart)) poser(salle, Object.entries(exos).flatMap(([id, l]) => connus[id] ? l.flatMap(p => marques(connus[id], p)) : []), false);
  for (const s of [...db.seances].sort((a, b) => a.debut - b.debut)) poser(s.salle, s.exos.flatMap(e => e.series.filter(x => x.propre).flatMap(x => marques(e, x.parts))), true);
  const r = {};
  for (const v of Object.values(suivi)) { if (!v.vrais || v.l.length < 2) continue; const a = v.l[0], z = v.l.at(-1), p = Math.round((f(z) / f(a) - 1) * 100); if (!r[v.cle] || v.l.length > r[v.cle].n) r[v.cle] = { nom: v.nom, p, kg: z.kg, reps: z.reps, n: v.l.length }; }
  return r;
}

// ---------- forme du jour
// Cuit : une série de moins par exercice (jamais moins de 2), et 2 reps gardées en réserve partout.
function alleger(s) { s.allege = true; for (const e of s.exos) if (e.nb > 2) e.nb--; }
const FORMES = { cuit: 'Cuit', normal: 'Normal', feu: 'En forme' };
// Ce que la forme change vraiment dans tes notes. Rien tant qu'il n'y a pas 3 séances de chaque côté.
function effetForme(db) { const g = k => db.seances.filter(s => s.forme === k).map(note), moy = l => Math.round(l.reduce((a, b) => a + b, 0) / l.length), c = g('cuit'), a = [...g('normal'), ...g('feu')]; return c.length >= 3 && a.length >= 3 ? { cuit: moy(c), autre: moy(a) } : null; }

// ---------- progression : seules les séries propres, chaque salle à part
const force = m => m.kg * (1 + m.reps / 30);
function courbes(db, salle) {
  const r = {}, connus = Object.fromEntries([...tousExos(db), ...db.seances.flatMap(s => s.exos)].map(e => [e.id, e]));
  const meilleures = l => { const top = {}; for (const m of l) if (m.kg > 0 && m.reps > 0 && (!top[m.cle] || force(m) > force(top[m.cle]))) top[m.cle] = m; return Object.values(top); };
  for (const s of [...db.seances].filter(s => s.salle === salle).sort((a, b) => a.debut - b.debut)) for (const m of meilleures(s.exos.flatMap(e => e.series.filter(x => x.propre).flatMap(x => marques(e, x.parts))))) { const v = r[m.cle] ??= { cle: m.cle, nom: m.nom, pts: [], depart: null }; v.nom = m.nom; v.pts.push({ t: s.debut, f: force(m), kg: m.kg, reps: m.reps }); }
  for (const m of meilleures(Object.entries(db.depart[salle] || {}).flatMap(([id, l]) => connus[id] ? l.flatMap(p => marques(connus[id], p)) : []))) if (r[m.cle]) r[m.cle].depart = { f: force(m), kg: m.kg, reps: m.reps };
  // v : le niveau du moment, moyenne des 4 dernières séances, pour qu'un jour sans ne fasse pas tout plonger.
  for (const c of Object.values(r)) c.pts.forEach((q, i) => { const l = c.pts.slice(Math.max(0, i - 3), i + 1); q.v = l.reduce((s, o) => s + o.f, 0) / l.length; });
  return Object.values(r);
}
// Évolution sur la période : le même calcul que la grande courbe, pour que les deux chiffres soient toujours d'accord.
function evolution(v, depuis) {
  const p = v.pts.filter(q => q.t >= depuis); if (p.length < 3) return null;
  const base = v.pts.filter(q => q.t < depuis).at(-1) || p[0];
  return { p: Math.round((p.at(-1).v / base.v - 1) * 100), n: p.length };
}
function tendance(db, salle, depuis) { const l = courbes(db, salle).map(v => ({ ...v, ev: evolution(v, depuis) })).filter(v => v.ev); if (!l.length) return null; const t = l.map(v => v.ev.p).sort((a, b) => a - b), k = t.length >> 1; return { p: Math.round(t.length % 2 ? t[k] : (t[k - 1] + t[k]) / 2), n: l.length, l: l.sort((a, b) => b.ev.p - a.ev.p) }; }
// Meilleures reps à chaque charge.
function tableau(db, salle, cle) { const r = {}; for (const s of db.seances) if (s.salle === salle) for (const e of s.exos) for (const x of e.series) if (x.propre) for (const m of marques(e, x.parts)) if (m.cle === cle && m.reps > 0 && (!r[m.kg] || m.reps > r[m.kg].reps)) r[m.kg] = { kg: m.kg, reps: m.reps, t: s.debut }; return Object.values(r).sort((a, b) => b.kg - a.kg); }
// Séries par muscle depuis une date : 1 pour le muscle visé, une demie pour ceux qui aident.
function travail(db, depuis) { const r = {}; for (const s of [...db.seances, ...(db.encours ? [db.encours] : [])]) if (s.debut >= depuis) for (const e of s.exos) (e.muscles || []).forEach((m, k) => { const v = e.series.length * (k && e.type !== 'duo' ? .5 : 1); if (v) r[m] = (r[m] || 0) + v; }); return r; }

// L'indice de force, calculé comme un indice boursier : chaque exercice est une valeur, seule sa variation compte.
// Un nouvel exercice ou une nouvelle salle entre dans l'indice sans le faire bouger.
function indice(db) {
  const der = {}; let v = 100; const r = [];
  for (const s of [...db.seances].sort((a, b) => a.debut - b.debut)) {
    const top = {}; for (const e of s.exos) for (const x of e.series) if (x.propre) for (const m of marques(e, x.parts)) if (m.kg > 0 && m.reps > 0) { const k = m.cle + '|' + s.salle; top[k] = Math.max(top[k] || 0, force(m)); }
    let somme = 0; for (const k in top) { if (der[k]) somme += Math.log(top[k] / der[k]); der[k] = top[k]; }
    if (Object.keys(top).length) { v *= Math.exp(somme / Object.keys(der).length); r.push({ t: s.debut, v, s }); }
  }
  return r;
}
