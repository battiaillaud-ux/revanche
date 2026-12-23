// L'exemple : Sacha, un an et demi de muscu, et Léo son rival. Tout est inventé, rien n'est enregistré.
const pasIci = () => feuille('<h2>Pas dans l’exemple</h2><p>Quitte l’exemple pour le faire avec tes vraies données.</p><button class="principal" data-a="quitterexemple">Quitter l’exemple</button>' + choix('fermer', 'Rester'));
const DEPARTS = { 'pec-deck': 30, 'couche-machine': 45, 'incline-smith': 40, 'curl-incline': 8, 'curl-pupitre': 6, 'curl-ez': 15, 'tirage-vertical': 45, 'tirage-unilateral': 20, 'tirage-horizontal': 40, 'pull-over': 20, oiseau: 6, 'barre-au-front': 14, 'extension-poulie': 15, 'developpe-halteres': 14, elevations: 6, 'belt-squat': 50, 'presse-unilaterale': 40, 'leg-extension-curl': 35, adducteurs: 40, 'mollets-assis': 30 };
function inventer(nom, graine, jours, gain, assiduite) {
  let g = graine; const al = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, b = baseNeuve(), auj = Date.now(), derniers = {}, etat = {};
  Object.assign(b, { nom, salles: [{ id: 'salle1', nom: 'Basic Gym' }, { id: 'vac', nom: 'Salle des vacances' }], sauvegarde: { t: auj, n: 1e6 } }); b.programme.pecs.exos[2].type = 'normal'; b.programme.pecs.exos[2].nb = 3;
  let p = 0, fatigue = 0;
  for (let n = jours; n >= 1; n--) {
    const t0 = auj - n * JOUR, d = new Date(t0), vac = (d.getMonth() === 7 && d.getDate() < 20) || (d.getMonth() === 11 && d.getDate() > 24), cl = b.cycle[p % 6];
    if (cl === 'repos') { p++; continue; } if (al() > (vac ? .3 : assiduite)) continue; p++;
    d.setHours(17 + Math.floor(al() * 3), Math.floor(al() * 60)); const debut = d.getTime(), av = (jours - n), cuit = al() < .16, coup = cuit ? -.055 : (al() - .5) * .03; let h = debut;
    const s = { id: 's' + debut, cle: cl, nom: b.programme[cl].nom, teinte: cl, pos: (p - 1) % 6, salle: 'salle1', debut, retour: false, allege: cuit, forme: cuit ? 'cuit' : al() < .3 ? 'feu' : 'normal', exos: [] };
    for (const m of b.programme[cl].exos) { const e = { ...structuredClone(m), passe: false, series: [] }, u = etat[e.mvt] ??= { v: .85 + al() * .3 }, base = DEPARTS[e.mvt] || 20, noms = etiquettes(e, 0);
      const force0 = f => base * (1 + (e.min + 2) / 30) * f * (1 + gain * u.v * (1 - Math.exp(-av / 210)) + coup + (al() - .5) * .02);
      const kg = u.kg ??= noms.map((_, k) => Math.max(e.pas, Math.round(base * (k ? .8 : 1) / e.pas) * e.pas)); if (cuit && e.nb > 2) e.nb--;
      let haut = true; for (let i = 0; i < e.nb; i++) { const parts = noms.map((_, k) => ({ kg: kg[k], reps: Math.max(3, Math.min(e.max + 5, Math.round(30 * (force0(k ? .8 : 1) / kg[k] - 1) - i * .7))) })), c = derniers[e.id]?.[i] || null; h += (e.repos + 50) * 1000; if (parts.some(q => q.reps < e.max + 2)) haut = false;
        const x = juger({ parts, cible: c, rir: i === e.nb - 1 ? 0 : 2, propre: al() > .015, t: h }); e.series.push(x); if (x.propre) (derniers[e.id] ??= [])[i] = structuredClone(parts); }
      if (haut) u.kg = kg.map(k => Math.round((k + e.pas) * 100) / 100); s.exos.push(e); }
    s.fin = h; b.seances.push(s);
  }
  return b;
}
function ouvrirExemple(ou) {
  if (!reel) { const vraies = db, moi = inventer('Sacha', 4242, 540, .5, .74), lui = inventer('Léo', 777, 330, .62, .7), ines = inventer('Inès', 1313, 200, .55, .8), tom = inventer('Tom', 99, 120, .4, .55), fausse = (d, id, t) => { db = d; d.encours = null; return { ...lireCarte(id, carte()), t }; };
    lui.encours = null; reel = vraies; db = lui; const c = JSON.parse(JSON.stringify(carte())), det = JSON.parse(c.detail); det.live = { nom: 'Dos-triceps', teinte: 'dos', faits: 3, total: 7, exo: 'Tirage horizontal', t: Date.now() }; c.detail = JSON.stringify(det); const ami = lireCarte('jexemple1', c), a2 = fausse(ines, 'jexemple2', Date.now()), a3 = fausse(tom, 'jexemple3', Date.now() - 5 * 36e5);
    db = moi; db.duo = { id: 'jexemple0', rival: 'jexemple1', liens: [{ code: 'EXEMPLEA', type: 'ami', ids: ['jexemple1'], enjeu: { txt: 'Paie le kebab', t: Date.now() } }, { code: 'EXEMPLEB', type: 'ami', ids: ['jexemple2'] }, { code: 'EXEMPLEG', type: 'grp', nom: 'Les lève-tôt', ids: ['jexemple1', 'jexemple2', 'jexemple3'], enjeu: { txt: 'Paie le shaker', t: Date.now() } }], amis: [ami, a2, a3], vu: Date.now(), t: Date.now(), signes: [{ de: 'jexemple1', quoi: 'revanche', nom: 'Jambes', t: Date.now() - 36e5 }] }; document.body.classList.add('exemple'); salleP = null; per = 2; etat = ''; }
  fermer(); menu(); ou === 'match' ? GD.match() : progresPage();
}
function quitterExemple() { if (reel) { db = reel; reel = null; document.body.classList.remove('exemple'); salleP = null; per = 0; } fermer(); menu(); if (!db.nom) bienvenue(); }
const GE = { exemple: v => ouvrirExemple(v), quitterexemple: () => quitterExemple() };
