const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const CLE = 'revanche', NOMS = { pecs: 'Pec-biceps', dos: 'Dos-triceps', epaules: 'Épaules-pec', jambes: 'Jambes', repos: 'Repos' };
// Les séances appartiennent à chacun : nom, couleur, nombre et ordre viennent de ses données.
const liste = () => Object.keys(db.programme), nomS = k => k === 'repos' ? 'Repos' : db.programme[k]?.nom ?? NOMS[k] ?? 'Séance', nomDe = s => s.nom ?? nomS(s.cle), couleur = t => CIEL[t] ? t : 'pecs', teinteDe = k => couleur(db.programme[k]?.teinte ?? k), teinteS = s => couleur(s.teinte ?? teinteDe(s.cle));
const cleTeinte = () => cle === 'repos' ? 'repos' : teinteDe(cle);
const signe = n => (n > 0 ? '+' : n < 0 ? '−' : '') + nb(Math.abs(n)), nb = n => String(Math.round(n * 100) / 100).replace('.', ','), kgs = n => n == null ? '? kg' : nb(n) + ' kg';
const majus = t => t[0].toUpperCase() + t.slice(1), dateLongue = (t, o = { weekday: 'long', day: 'numeric', month: 'long' }) => majus(new Date(t).toLocaleDateString('fr-FR', o));
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
// ---------- mémoire du téléphone : tout est écrit à chaque geste
let db, reel = null;   // reel : tes vraies données, mises de côté pendant l'exemple
function garder() { if (reel) return; try { localStorage.setItem(CLE, JSON.stringify(db)); } catch { feuille('<h2>Mémoire pleine</h2><p>Cette série n’a pas pu être enregistrée. Exporte tes données depuis les réglages.</p>'); } }
try { db = JSON.parse(localStorage.getItem(CLE)); } catch { localStorage.setItem(CLE + '-illisible', localStorage.getItem(CLE)); }
const neuf = !db?.v; db = { ...baseNeuve(), ...(neuf ? {} : db) }; db.duo = migrerDuo(db.duo); reparerSauts(db); if (neuf) garder();
navigator.storage?.persist?.();
const salleNom = id => db.salles.find(s => s.id === id)?.nom ?? 'Salle';
const E = () => db.encours, X = () => E().exos[E().i];
// ---------- feuille du bas
let auFermer = null;
function feuille(html, f) { $('#feuille').innerHTML = html; $('#feuille').scrollTop = 0; auFermer = f || null; document.body.classList.add('ouvert'); }
function fermer() { document.body.classList.remove('ouvert'); document.activeElement?.blur?.(); const f = auFermer; auFermer = null; f?.(); }
const choix = (a, t, v = '', sous = '') => `<button class="ligne" data-a="${a}" data-v="${esc(v)}"><span>${t}${sous ? `<small>${sous}</small>` : ''}</span></button>`;
const phase = p => { document.body.dataset.phase = p; const o = p === 'menu' ? 'finmenu' : p === 'duo' ? 'match' : onglet; $$('#barre button').forEach(b => { const on = b.dataset.a === o; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); }); };
let onglet = 'progres';   // l'onglet allumé quand on est dans une page
const allumer = (o, f) => (...a) => { onglet = o; f(...a); };
const teinte = k => { k = couleur(k); const r = document.documentElement.style; r.setProperty('--p', CIEL[k].p); r.setProperty('--nuit', CIEL[k].c[0]); };
// ---------- menu
let plan, jour = 0, cle;
function rangerOubliee() {
  const s = E(); if (reel || !oubliee(s, Date.now())) return null; const net = seanceNette(s), faite = net.exos.some(e => e.series.length);
  if (faite) { db.seances.push(net); db.pasAujourdhui = null; } db.encours = null; garder(); if (faite) publier(); return faite ? net : null;
}
function planDuMoment() { const s = E(), p = planning(s ? { ...db, seances: [...db.seances, s] } : db, Date.now()); if (s && p[0].fait) p[0].fait = false; return p; }
function menu(garde) {
  clearTimeout(minuteurChoc); veille(false); const rangee = rangerOubliee(); plan = planDuMoment(); if (!garde) { jour = 0; cle = plan[0].cle; }
  const enc = E(); if (enc && jour === 0) cle = enc.cle; phase('menu'); teinte(cleTeinte()); const p = plan[jour], pris = p.cle === cle, L = liste();
  $('#date').textContent = dateLongue(dateDe(p.jour)); $('#salle').textContent = salleNom(db.salle);
  $('.jours').innerHTML = plan.map((d, k) => { const t = dateDe(d.jour); return `<button data-a="jour" data-v="${k}" class="${k === jour ? 'on' : ''}" style="--c:${d.cle === 'repos' ? 'transparent' : CIEL[teinteDe(d.cle)].p}" aria-label="${dateLongue(t)} : ${esc(nomS(d.cle))}">${t.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}<b>${t.getDate()}</b><i></i></button>`; }).join('');
  $('.liste').classList.toggle('dense', L.length > 4); $('.liste').innerHTML = (cle === 'repos' ? ['repos', ...L] : L).map(k => `<button data-a="seance" data-v="${k}" class="${k === cle ? 'on' : ''}"><span class="nom" style="--l:${Math.max(9, nomS(k).length)}">${esc(nomS(k))}</span></button>`).join('');
  let l1, l2 = '', b = 'C’est parti';
  if (enc && jour === 0) { l1 = `${esc(nomDe(enc))} en cours`; l2 = `${enc.exos.reduce((n, e) => n + e.series.length, 0)} séries notées, tout est gardé.`.replace(/^1 séries notées/, '1 série notée'); b = 'Reprendre'; }
  else if (cle === 'repos') { l1 = p.decale ? 'Tout est décalé d’un jour.' : 'Repos prévu.'; l2 = p.decale ? 'Rien n’est perdu.' : 'Le muscle pousse, toi tu glandes.'; b = 'Voir la prochaine séance'; }
  else if (pris && p.fait) { l1 = 'C’est fait pour aujourd’hui.'; l2 = 'Va manger.'; b = 'Voir la prochaine séance'; }
  else if (!exosA(db, cle)?.length) { l1 = 'Séance vide pour l’instant.'; l2 = 'Ajoute tes exercices, puis c’est parti.'; b = 'Choisir les exercices'; }
  else { const ex = exosA(db, cle), c = ex[0] && cible(db, ex[0], 0, db.salle, enRetour(db, Date.now()));
    l1 = `${db.programme[cle].salles?.[db.salle] ? `Version ${esc(salleNom(db.salle))} : ` : ''}${ex.length} exercice${ex.length > 1 ? 's' : ''}, environ ${minutes(ex)} min`; const al = jour === 0 ? alerte(db, cle, Date.now()) : '';
    l2 = al || (enRetour(db, Date.now()) ? 'Content de te revoir. On reprend un peu plus bas.' : c ? `Défi : ${c[0].reps + 1} reps, ${ex[0].nom.toLowerCase()}` : `Première fois ici : tu poses tes marques.`);
    if (jour > 0 && pris) b = 'La faire maintenant'; }
  if (enc && jour > 0) b = `Reprendre ${nomDe(enc)}`;
  const dus = db.seances.length - db.sauvegarde.n; if (!enc && jour === 0 && dus >= 5) l2 += ` <button data-a="exporter" style="text-decoration:underline;min-height:32px">${dus} séances à sauvegarder</button>`;
  const fn = !enc && jour === 0 && filmNeuf(); if (fn) l2 = `<button data-a="film" data-v="${fn}" style="text-decoration:underline;min-height:44px;text-align:left">Ton mois ${duMois(fn)} est prêt. Regarde.</button>`;
  $('#info').firstElementChild.innerHTML = `${l1}<br><span class="doux">${l2}</span>`; $('#go').textContent = b;
  const faite = !enc && jour === 0 && pris && p.fait && derniereSeance(db)?.s; const dc = $('#decaler'); dc.dataset.v = faite ? faite.id : ''; dc.dataset.a = enc ? 'finirmenu' : faite ? 'changerjour' : 'decaler'; dc.textContent = enc ? 'Terminer' : faite ? 'Changer le jour' : 'Décaler'; dc.style.display = enc || faite || (jour === 0 && pris && cle !== 'repos' && !p.fait) ? '' : 'none'; badge();
  $('.liste .on')?.scrollIntoView({ block: 'nearest' }); const te = cleTeinte(); viser(scene(te, { h: H < 700 ? .38 : .41, y: { jambes: .1, pecs: .55, dos: .3, epaules: .8, or: .45, rubis: .2, repos: -.45 }[te] }));
  if (rangee) feuille(`<h2>Séance rangée</h2><p>Tu avais laissé ${esc(nomDe(rangee))} ouverte (${dateLongue(rangee.debut).toLowerCase()}). Elle est dans ton historique, et ton planning avance.</p><button class="principal" data-a="fermer">Ok</button>`);
}
function prochaine() { const k = plan.findIndex((d, i) => i > jour && d.cle !== 'repos' && !d.fait); if (k > 0) { jour = k; cle = plan[k].cle; } menu(true); }
const badge = () => { $('#match').classList.toggle('neuf', !!(signeNeuf() || potesEnSeance().length)); };
function demarrer() { demanderForme(); }
// ---------- séance
let finiSonne = false, minuteurChoc, enChoc = false;
function ouvrirExo(i) { E().i = i; E().brouillon = null; E().repos = null; preparer(); }
function preparer() {
  const s = E(), e = X(); s.brouillon ??= brouillon(db, s); garder(); jeu(); if (e.series.length) return;
  const conf = `${s.salle}/${e.id}`, b = s.brouillon;
  if (db.aConfirmer[conf]) return feuille(`<h2>${esc(e.nom)}</h2><p>Ta note hésite sur ta dernière charge ici. C’était combien ?</p>` + db.aConfirmer[conf].map(k => choix('confirmer', kgs(k), k)).join(''));
  if (b.parts.some(p => p.kg == null)) return demanderCharge();
  if (!e.propose && peutMonter(db, e, s.salle) && !s.retour && s.forme !== 'cuit') feuille(`<h2>Ça déborde</h2><p>${esc(e.nom)} : toutes tes séries sont en haut, propres, avec de la marge. On ajoute ${kgs(e.pas)} ?</p><button class="principal" data-a="monter">Monter à ${kgs(b.parts[0].kg + e.pas)}</button><button class="ligne" data-a="rester" style="border:0;justify-content:center">Rester à ${kgs(b.parts[0].kg)}</button>`, () => { e.propose = true; garder(); });
}
function demanderCharge() {
  const s = E(), e = X(), a = chargeAilleurs(db, e, s.salle), noms = e.type === 'duo' ? e.noms : [''];
  feuille(`<h2>${esc(e.nom)}</h2><p>Première fois à ${esc(salleNom(s.salle))}. Tu pars à combien ?${a && a.salle !== s.salle ? `<br><span class="doux">Repère : ${a.kg.slice(0, noms.length).map(kgs).join(' + ')} à ${esc(salleNom(a.salle))}</span>` : ''}</p>` +
    noms.map((n, k) => champKg('ch' + k, esc(n || 'Charge'), a?.kg[k] ?? 20, e.pas)).join('') + aideKg + `<button class="principal" data-a="depart">C’est réglé</button>`);
}
const pas = (id, v, p, min = 0) => `<div class="pas"><button data-a="pas" data-v="${id}" data-p="${-p}" data-min="${min}" aria-label="Moins">−</button><input id="${id}" inputmode="decimal" value="${nb(v)}"><button data-a="pas" data-v="${id}" data-p="${p}" data-min="${min}" aria-label="Plus">+</button></div>`;
// Une charge : on tape le chiffre qu'on veut, ou on ajuste.
const champKg = (id, nom, v, p) => `<div class="rang"><span>${nom}</span>${pas(id, v, p)}</div><div class="puces sauts">${[-10, -5, -1, 1, 5, 10].map(n => `<button data-a="pas" data-v="${id}" data-p="${n}" data-min="0">${signe(n)}</button>`).join('')}</div>`, aideKg = '<p class="doux petit">Touche le chiffre pour taper la charge que tu veux.</p>';
const lire = id => { const v = parseFloat($('#' + id).value.replace(',', '.')); return isFinite(v) && v >= 0 ? v : null; };
const HZ = () => H < 700 ? .41 : .43, RS = () => Math.min(.285, H * .135 / W);
function texte(t, px, anim) { const s = $('#nb span'); s.textContent = t; $('#nb').style.setProperty('--t', px + 'px'); if (anim) { s.classList.remove('saut', 'claque'); void s.offsetWidth; s.classList.add(anim); } }
const decrire = c => c.every(p => p.reps === c[0].reps) ? c[0].reps : c.map(p => p.reps ?? '–').join('/');
function jeu(anim) {
  const s = E(), e = X(), b = s.brouillon, r = RS() * W, h = HZ() * H; veille(true); teinte(teinteS(s)); document.body.classList.remove('go');
  $('#nom').innerHTML = `${esc(e.nom)}<small>▾</small>`; $('.traits').innerHTML = Array.from({ length: Math.max(e.nb, e.series.length) }, (_, i) => `<i class="${e.series[i] ? 'fait ' + e.series[i].type : i === e.series.length ? 'on' : ''}"></i>`).join('');
  $('#bord').style.bottom = H - h + 'px'; $('#prise').style.cssText = `top:${h - r * 1.6}px;height:${r * 2.3}px`; $('#msg').style.top = h + r * .75 + 'px';
  const k2 = s.exos.findIndex((o, i) => i !== s.i && !exoFini(o) && i > s.i), k3 = k2 < 0 ? s.exos.findIndex((o, i) => i !== s.i && !exoFini(o)) : k2;
  $('#ensuite').textContent = k3 < 0 ? 'Dernier exercice' : 'Ensuite : ' + s.exos[k3].nom;
  if (s.repos) return repos();
  phase('serie'); const nm = db.notes?.[cleNote(s, e)]; $('#num').textContent = `Série ${e.series.length + 1} sur ${Math.max(e.nb, e.series.length + 1)}${estBackoff(e, e.series.length) ? ', back-off' : e.type === 'rp' ? ', rest-pause' : ''}${nm ? `, ${nm}` : ''}`;
  const k = Math.max(0, b.sel), p = b.parts[k], c = b.cible, v = verdict(b.parts, c, true), noms = etiquettes(e, e.series.length), [min] = fourchette(e, e.series.length);
  $('#kg').textContent = kgs(p.kg);
  const duel = c && (b.sel < 0 ? c.some(q => q.reps != null) : c[k].reps != null) && !(p.kg > c[k].kg);
  $('#lib').textContent = duel ? (v.type === 'leger' ? 'Plus léger' : 'À battre') : 'Vise'; $('#cible').textContent = duel ? (b.sel < 0 ? decrire(c) : c[k].reps) : e.type === 'rp' && noms.length > 1 && k ? 2 : min;
  $('#cible').style.fontSize = $('#cible').textContent.length > 2 ? '36px' : ''; $('#ecart').textContent = duel && v.ecart && v.type !== 'leger' ? signe(v.ecart) : '';
  $('.parts').innerHTML = noms.length > 1 ? noms.map((n, i) => `<button data-a="part" data-v="${i}" class="${b.sel < 0 || b.sel === i ? 'on' : ''}" aria-pressed="${b.sel < 0 || b.sel === i}"><span>${esc(n)}</span><b>${b.parts[i].reps}</b></button>`).join('') : '';
  $('.rir').innerHTML = [0, 1, 2, 3].map(n => `<button data-a="rir" data-v="${n}" class="${b.rir === n ? 'on' : ''}" aria-pressed="${b.rir === n}">${n === 3 ? '3+' : n}</button>`).join(''); $('#propre').setAttribute('aria-pressed', b.propre);
  const mi = e.type === 'rp' && noms.length > 1 && b.sel < 2; $('#action').textContent = mi ? `Pause ${pauseDe(e)} s` : 'Valider'; $('#action').dataset.a = mi ? 'minipause' : 'valider'; guide('serie');
  const t = b.sel < 0 ? decrire(b.parts) : p.reps; texte(t, r * (String(t).length > 2 ? .72 : 1.18), anim);
  viser(scene(teinteS(s), { h: HZ(), x: .5, r: RS(), lum: .62, decor: 0, y: .18 + borne(duel ? v.ecart : p.reps - min, -3, 6) * .13 }), .26);
}
function bouger(d) { const b = E()?.brouillon; if (!b || document.body.dataset.phase !== 'serie') return; const av = JSON.stringify(b.parts);
  b.parts.forEach((p, i) => { if (b.sel < 0 || b.sel === i) p.reps = borne(p.reps + d, 0, 60); }); if (av !== JSON.stringify(b.parts)) { garder(); jeu('saut'); } }
function changerKg(v, relatif) { const b = E().brouillon, e = X(); b.parts.forEach((p, i) => { if (e.type !== 'duo' || i === b.sel) p.kg = Math.max(0, relatif ? Math.round((p.kg + v * e.pas) * 100) / 100 : v); }); garder(); jeu(); }
const PHRASES = { battu: ['Toi d’avant demande la revanche.', 'Il ne l’a pas vu venir.', 'Ancien score : au vestiaire.', 'Ça, c’est fait.'], tenu: ['Même score. Il est coriace.', 'Aucun des deux ne lâche.'], dessous: ['Série notée. On récupère.', 'C’est noté. La suivante t’attend.'],
  sale: ['Noté, sans point : reps pas toutes propres.'], leger: ['Plus léger, donc hors duel. C’est noté.'], marque: ['Marque posée. À battre la prochaine fois.'] };
function valider() {
  const s = E(), e = X(), b = s.brouillon; if (b.parts.some(p => p.kg == null)) return demanderCharge();
  const x = juger({ parts: b.parts, cible: b.cible, rir: b.rir, propre: b.propre, t: Date.now() }); e.series.push(x); s.brouillon = null;
  const n = suivant(s), exoI = s.i; s.repos = n < 0 ? null : { debut: x.t, fin: x.t + reposApres(e) * 1000, total: reposApres(e) * 1000, exo: exoI }; if (n >= 0) s.i = n; else s.termine = true; garder(); if (n !== exoI) publier();
  // la série est enregistrée : l'animation n'est que du décor
  const l = s.forme === 'cuit' && x.type === 'tenu' ? ['Tenu en étant cuit. Costaud.'] : PHRASES[x.type]; enChoc = true; finiSonne = false; phase('choc'); $('#msg').textContent = l[(e.series.length - 1 + exoI) % l.length]; $('.traits').innerHTML = Array.from({ length: Math.max(e.nb, e.series.length) }, (_, i) => `<i class="${e.series[i] ? 'fait ' + e.series[i].type : ''}"></i>`).join('');
  const R = RS() * W;
  if (x.type === 'battu') { const t = x.ecart > 0 ? signe(x.ecart) : signe(x.kg) + ' kg'; texte(t, Math.min(W * .62, 250) * (t.length > 3 ? .5 : t.length > 2 ? .75 : 1), 'claque'); viser({ ...but, inonde: 1 }, .17); braises(W / 2, HZ() * H, 34 + 14 * Math.min(5, x.ecart), couleur(teinteS(s))); }
  else if (x.type === 'tenu') { texte('Tenu', R * .82, 'claque'); viser({ ...but, lum: .9 }); }
  else { const t = decrire(x.parts); texte(t, R * (String(t).length > 2 ? .72 : 1.1)); viser({ ...but, lum: .5 }); }
  minuteurChoc = setTimeout(finChoc, calme ? 600 : x.type === 'battu' ? 1100 : 750);
}
function finChoc() { clearTimeout(minuteurChoc); if (!enChoc) return; enChoc = false; if (E().termine) return cloturer(); jeu(); }
function repos() {
  $('#chronotel').hidden = !db.chronoTel;
  const mini = E().repos.mini; $('#repos30').textContent = mini ? '+5 s' : '+30 s'; if (mini) { phase('repos'); $('#num').textContent = `Mini ${mini} ensuite`; $('#msg').innerHTML = '<span class="doux">Souffle. Même charge, tu repars.</span>'; $('#action').textContent = 'J’y vais'; $('#action').dataset.a = 'yvais'; $('#nb span').textContent = ''; return tic(); }
  const s = E(), a = s.exos[s.repos.exo], n = X(), fini = s.repos.exo !== s.i, bi = fini && bilanExo(a), c = cible(db, n, n.series.length, s.salle, s.retour); phase('repos');
  $('#num').textContent = fini ? 'Nouvel exercice' : estBackoff(n, n.series.length) ? 'Back-off ensuite : plus léger' : `Série ${n.series.length} sur ${n.nb} faite`;
  $('#msg').innerHTML = (bi ? `${bi.mot}${bi.g + bi.p + bi.t ? `, ${bi.g} à ${bi.p}` : ''}<br>` : '') + `<span class="doux">${c && c.some(p => p.reps != null) ? `${bi ? '' : 'Ensuite : '}${decrire(c)} à battre` : bi ? '' : 'Série suivante juste après'}</span>`;
  $('#action').textContent = 'J’y vais'; $('#action').dataset.a = 'yvais'; $('#nb span').textContent = ''; tic(); guide('repos');
}
function tic() {
  const s = E(); if (!s?.repos || document.body.dataset.phase !== 'repos') return;
  const r = s.repos.fin - Date.now(), sec = Math.ceil(r / 1000), part = borne(r / s.repos.total, 0, 1), t = r > 0 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : 'GO', px = RS() * W * (r > 0 ? .95 : 1.18);
  if ($('#nb span').textContent !== t) texte(t, px, r > 0 ? '' : 'claque');
  viser(scene(teinteS(s), { h: HZ(), x: .5, r: RS() * (r > 0 ? 1 : 1.2), decor: 0, lum: r > 0 ? .35 + part * .4 : 1, y: r > 0 ? -.35 + part * 1.1 : .55 }), r > 0 ? .12 : .3);
  if (r <= 0 && !finiSonne) { finiSonne = true; if (r > -3000) sonner(); }
}
setInterval(tic, 250);
// ---------- son et écran allumé (dans la limite de ce qu'iOS accepte)
let audio, verrou;
function reveilAudio() { if (!db.son) return; try { audio ??= new (window.AudioContext || webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch {} }
function sonner() { if (!db.son || audio?.state !== 'running') return; [0, .18, .36].forEach((d, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d; o.frequency.value = i === 2 ? 1175 : 784; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .17); }); }
async function veille(oui) { try { if (oui && !verrou && navigator.wakeLock && !document.hidden) { verrou = true; verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => verrou = null); } else if (!oui && verrou?.release) { verrou.release(); verrou = null; } } catch { verrou = null; } }
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (!reel && oubliee(E(), Date.now())) { fermer(); menu(); } const p = document.body.dataset.phase; if (['serie', 'repos', 'choc'].includes(p)) veille(true); if (p === 'menu') { menu(); publier(); } if (p !== 'menu') synchro(); tic(); });
// ---------- minuteur d'Apple, lancé par un raccourci nommé « Revanche » qui reçoit des secondes
const lienChrono = sec => `shortcuts://run-shortcut?name=Revanche&input=text&text=${sec}`;
function aideChrono() { feuille(`<h2>Chrono iPhone</h2><p class="doux">Le minuteur d’Apple reste visible et sonne même sur Snap ou écran verrouillé. À préparer une seule fois :</p><ol class="etapes"><li>Ouvre l’appli Raccourcis d’Apple et touche +.</li><li>Nomme le raccourci exactement <b>Revanche</b>.</li><li>Cherche « nombres » et ajoute l’action qui obtient les nombres de l’entrée. Comme source, choisis <b>Entrée de raccourci</b>.</li><li>Cherche « minuteur » et ajoute l’action qui en démarre un. Comme durée, mets la variable <b>Nombres</b>, en <b>secondes</b>.</li><li>Reviens ici et teste.</li></ol><button class="principal" data-a="teltest">Tester 10 secondes</button>`); }
// ---------- options pendant la séance
function options() {
  const s = E(), e = X();
  feuille(`<h2>${esc(e.nom)}</h2>` + choix('recup', 'Temps de récup', '', txtRecup(e)) + choix('notemachine', 'Réglage de la machine', '', esc(db.notes?.[cleNote(s, e)] || 'Siège, cran, prise : retrouvé la prochaine fois')) + (e.series.length || exoFini(e) ? '' : choix('chauffe', 'Échauffement', '', 'Les séries légères avant de pousser')) + (exoFini(e) ? '' : choix('remplacer', 'Machine prise', '', 'Remplacer ' + esc(e.nom.toLowerCase())) + choix('passer', 'Passer cet exercice')) + (s.allege ? '' : choix('court', 'J’ai 30 minutes', '', `Il reste environ ${minutes(s.exos)} min`)) +
    `<h2 style="margin-top:22px">${esc(nomDe(s))}</h2>` + s.exos.map((o, i) => `<button class="ligne" data-a="aller" data-v="${i}" style="${o.passe ? 'opacity:.5' : ''}"><span>${esc(o.nom)}<small>${o.passe ? 'Passé' : `${o.series.length} sur ${o.nb}`}</small></span></button>` + puces(o, i, 'enc')).join('') +
    choix('ajouterserie', 'Ajouter une série', '', esc(e.nom)) + choix('retourmenu', 'Retour au menu', '', 'La séance reste en cours') + choix('terminer', s.exos.some(o => o.series.length) ? 'Terminer la séance maintenant' : 'Annuler la séance'));
}
const mmss = n => n < 60 ? `${n} s` : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
const technique = e => e.type === 'rp' ? 'rp' : e.backoff ? 'bo' : '';
const txtRecup = e => [e.type === 'rp' && `rest-pause ${mmss(pauseDe(e))}`, aBackoff(e) && `back-off ${mmss(reposBo(e))}`, `repos ${mmss(e.repos)}`].filter(Boolean).join(', ');
// Les récups d'un exercice : mêmes réglages dans le programme et pendant la séance.
const rangsRecup = (e, tech = technique(e)) => (tech === 'rp' ? `<div class="rang"><span>Pause du rest-pause (s)</span>${pas('ppause', pauseDe(e), 5, 5)}</div>` : '') + (tech ? `<div class="rang"><span>Avant le back-off (s)</span>${pas('pbo', reposBo(e), 15, 0)}</div>` : '') + `<div class="rang"><span>${tech ? 'Autres repos (s)' : 'Repos (secondes)'}</span>${pas('prepos', e.repos, 15, 0)}</div>`;
function lireRecup() { const r = {}; for (const [id, k, m] of [['ppause', 'pause', 5], ['pbo', 'reposBo', 0], ['prepos', 'repos', 0]]) if ($('#' + id)) { const v = lire(id); if (v == null) return null; r[k] = Math.max(m, Math.round(v)); } return r; }
const cleNote = (s, e) => `${s.salle}/${e.mvt}`;
const puces = (o, i, ou) => o.series.length ? `<div class="puces">${o.series.map((x, j) => `<button class="${x.type}" data-a="editer" data-v="${ou}|${i}|${j}" aria-label="Corriger la série ${j + 1}">${decrire(x.parts)}${x.propre ? '' : ' *'}</button>`).join('')}</div>` : '';
// ---------- corriger une série (en cours ou dans l'historique)
let edit;
function editer(ou, i, j) {
  const s = ou === 'enc' ? E() : db.seances.find(q => q.id === ou), e = s.exos[+i], x = e.series[+j]; edit = { ou, s, e, j: +j, rir: x.rir, propre: x.propre }; const noms = etiquettes(e, +j);
  feuille(`<h2>${esc(e.nom)}, série ${+j + 1}</h2>` + x.parts.map((p, k) => `<div class="rang"><span>${noms[k] || 'Reps'}</span>${pas('er' + k, p.reps, 1)}</div>`).join('') +
    (e.type === 'duo' ? x.parts : x.parts.slice(0, 1)).map((p, k) => champKg('ek' + k, e.type === 'duo' ? 'Charge ' + esc(noms[k].toLowerCase()) : 'Charge', p.kg, e.pas)).join('') +
    `<div class="rang"><span>En réserve</span><div class="rir">${[0, 1, 2, 3].map(n => `<button data-a="erir" data-v="${n}" class="${n === x.rir ? 'on' : ''}">${n === 3 ? '3+' : n}</button>`).join('')}</div></div><div class="rang"><span>Reps propres</span><button class="inter" data-a="epropre" aria-pressed="${x.propre}" aria-label="Reps propres"></button></div>
    <button class="principal" data-a="eok">Enregistrer</button><button class="ligne" data-a="esup" style="border:0;justify-content:center">Supprimer cette série</button>`);
}
function finEdit() {
  const { ou, s, e } = edit;
  if (ou === 'enc') { e.series.forEach((x, i) => { x.cible = cible(db, e, i, s.salle, s.retour); juger(x); }); if (s.exos.indexOf(e) === s.i && !s.repos) s.brouillon = null;
    s.termine = false; if (s.repos && !exoFini(e) && s.repos.exo === s.exos.indexOf(e)) { s.i = s.repos.exo; s.brouillon = null; } garder(); fermer(); preparerDoux(); }
  else { garder(); publier(); fermer(); detail(ou); }
}
const preparerDoux = () => { E().brouillon ??= brouillon(db, E()); garder(); jeu(); };
// ---------- fin de séance
function cloturer() {
  const s = E(); if (!s.exos.some(e => e.series.length)) { db.encours = null; garder(); return menu(); }
  const net = seanceNette(s);
  db.seances.push(net); db.encours = null; db.pasAujourdhui = null; garder(); publier(); victoire(net);
}
function faits(s) { const b = bilanSeance(s), r = records(db, s), l = [];
  if (b.moment) l.push(['Meilleur moment', `${b.moment.exo.nom}, ${b.moment.ecart > 0 ? signe(b.moment.ecart) + ' reps' : signe(b.moment.kg) + ' kg'}`.replace('+1 reps', '+1 rep')]);
  r.slice(0, 3).forEach(m => l.push([m.quoi === 'charge' ? 'Record de charge' : 'Record de reps', `${m.nom}, ${m.reps} reps à ${kgs(m.kg)}`])); const mq = mancheDe(s.id); if (mq) l.unshift(mq); l.push(['Exercices gagnés', `${b.exosGagnes} sur ${s.exos.filter(e => e.series.length).length}`]); const co = cote(db), d = co.delta[s.id]; if (d !== undefined && s.id === comptees(db).at(-1).id) l.push([`Rang ${rangDe(co.cote).nom}`, `${co.cote}${d ? ` (${signe(d)})` : ''}`]); if (s.forme === 'cuit' || s.forme === 'feu') l.push(['Forme', FORMES[s.forme]]); if (!s.importe) l.push(['Durée', `${Math.max(1, Math.round((s.fin - s.debut) / 6e4))} min, ${b.series} série${b.series > 1 ? 's' : ''}`]); return { b, l }; }
const titreFin = b => b.g + b.p + b.t === 0 ? 'Marques posées' : b.g > b.p ? 'Victoire' : b.g === b.p ? 'Match nul' : 'Séance faite', scoreFin = b => b.g + b.p + b.t === 0 ? String(b.series) : `${b.g} – ${b.p}`;
const legendeFin = b => b.g + b.p + b.t === 0 ? 'séries de référence' : `toi contre toi d’avant${b.t ? `, ${b.t} tenue${b.t > 1 ? 's' : ''}` : ''}`;
let derniere;
function victoire(s) { derniere = s; veille(false); teinte(teinteS(s)); phase('fin'); const { b, l } = faits(s);
  $('#fin').innerHTML = `<h1>${titreFin(b)}</h1><div class="sous">${esc(nomDe(s))}, ${esc(salleNom(s.salle))}</div><div class="score gros claque">${scoreFin(b)}</div><div class="legende">${legendeFin(b)}</div><ul>${l.map(([a, c]) => `<li><span class="doux">${a}</span><b>${esc(c)}</b></li>`).join('')}</ul><button class="principal" data-a="partager">Envoyer à un pote</button><button class="discret" data-a="finmenu">Fini</button>`;
  viser(scene(teinteS(s), { h: .5, x: .5, r: .36, y: .55, lum: 1 }), .14); if (b.g > b.p && Date.now() - s.fin < 36e5) setTimeout(() => { if (document.body.dataset.phase === 'fin') artifice(Math.min(7, 3 + records(db, s).length), teinteS(s)); }, 450); }
async function partager() { const s = derniere, c = document.createElement('canvas'), x = c.getContext('2d'), { b, l } = faits(s); c.width = 1080; c.height = 1920; await document.fonts?.ready;
  peindre(x, 1080, 1920, scene(teinteS(s), { h: .5, x: .5, r: .34, y: .5 })); x.fillStyle = '#fff'; const F = 'AvenirNextCondensed-Bold, "Avenir Next Condensed", sans-serif', M = 'AvenirNext-Medium, "Avenir Next", sans-serif';
  x.textAlign = 'left'; x.font = '104px ' + F; x.fillText(titreFin(b), 70, 180); x.font = '500 46px ' + M; x.fillText(`${nomDe(s)}, ${salleNom(s.salle)}`, 70, 250); x.fillText(dateLongue(s.debut), 70, 312);
  x.textAlign = 'center'; x.font = '360px ' + F; x.fillText(scoreFin(b), 540, 900); x.font = '500 48px ' + M; x.fillText(legendeFin(b), 540, 1060); let y = 1250; x.font = '500 42px ' + M;
  for (const [a, t] of l) { x.globalAlpha = .75; x.textAlign = 'left'; x.fillText(a, 70, y, 400); x.globalAlpha = 1; x.textAlign = 'right'; x.fillText(t, 1010, y, 560); y += 100; }
  c.toBlob(f => envoyer(new File([f], 'revanche.png', { type: 'image/png' })), 'image/png'); }
async function envoyer(f) { if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); return true; }
// ---------- pages
const page = (t, html, retour = 'finmenu') => { const meme = document.body.dataset.phase === 'page' && $('#page').dataset.t === t; phase('page'); $('#page').dataset.t = t; $('#page').classList.toggle('neuf', !meme); delete $('#page').dataset.profil; delete $('#page').dataset.vue; $('#page').innerHTML = `<header>${retour === 'finmenu' ? '' : `<button class="retour" data-a="${retour}" aria-label="Retour"><svg width="12" height="20" viewBox="0 0 11 18" aria-hidden="true"><path d="M9 2 2 9l7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`}<h1>${t}</h1></header><div class="defile">${html}</div>`; };
function historique() { teinte(cleTeinte()); const l = [...db.seances].sort((a, b) => b.debut - a.debut);
  page('Historique', l.length ? `<p class="doux">${l.length} séance${l.length > 1 ? 's' : ''} notée${l.length > 1 ? 's' : ''}</p>` + l.map(s => { const b = bilanSeance(s); return `<button class="ligne" data-a="detail" data-v="${s.id}" style="--c:${CIEL[teinteS(s)].p}"><span>${esc(nomDe(s))}<small>${dateLongue(s.debut, { weekday: 'short', day: 'numeric', month: 'long', ...(Date.now() - s.debut > 300 * JOUR ? { year: 'numeric' } : {}) })}, ${esc(salleNom(s.salle))}</small></span><span class="gros">${b.g + b.p + b.t ? scoreFin(b) : b.series + ' séries'}</span></button>`; }).join('') : '<p>Rien pour l’instant. Ta première séance apparaîtra ici.</p>' + (!Object.keys(db.depart).length ? '' : `<p class="doux" style="margin-top:12px">Tes anciens scores servent déjà de points de départ. Ils n’ont pas de date, donc ils ne comptent pas comme séances.</p>`), 'progres'); }
function detail(id) { const s = db.seances.find(q => q.id === id); if (!s) return historique(); teinte(teinteS(s)); const { l } = faits(s);
  page(esc(nomDe(s)), `<p class="doux">${dateLongue(s.debut)}, ${esc(salleNom(s.salle))}</p>` + l.map(([a, c]) => `<div class="ligne"><span class="doux">${a}</span><span style="text-align:right">${esc(c)}</span></div>`).join('') + '<h2>Séries</h2><p class="doux">Touche une série pour la corriger.</p>' +
    s.exos.map((e, i) => e.series.length ? `<div class="ligne"><span>${esc(e.nom)}<small>${[...new Set(e.series.map(x => (e.type === 'duo' ? x.parts : x.parts.slice(0, 1)).map(p => kgs(p.kg)).join(' + ')))].join(', ')}</small></span></div>${puces(e, i, s.id)}` : '').join('') + '<h2>La séance</h2>' + choix('changerjour', 'Changer le jour', id, dateLongue(dateDe(jourDe(s.debut)))) + choix('supprimerseance', 'Supprimer cette séance', id), 'historique'); }
function reglages() { salleProg = null; teinte(cleTeinte()); const v = db.sauvegarde;
  page('Réglages', '<h2 style="margin-top:8px">Programme</h2>' + choix('cycle', 'Mes séances et leur ordre', '', liste().map(k => esc(nomS(k))).join(', ')) + choix('notesreglages', 'Coller mes notes', '', 'Copie tes séances, l’appli les range') + choix('modeles', 'Partir d’un autre programme') + '<h2>Salles</h2>' + db.salles.map(s => choix('renommer', esc(s.nom), s.id)).join('') + choix('nouvellesalle', 'Ajouter une salle') +
    `<div class="rang"><span>Son à la fin du repos</span><button class="inter" data-a="son" aria-pressed="${db.son}" aria-label="Son"></button></div><div class="rang"><span>Bouton Chrono iPhone</span><button class="inter" data-a="telbascule" aria-pressed="${!!db.chronoTel}" aria-label="Bouton Chrono iPhone"></button></div>` + (db.chronoTel ? choix('telaide', 'Préparer et tester le chrono iPhone', '', 'Un raccourci à créer une seule fois') : '') + `<h2>Mes données</h2>` + choix('exporter', 'Exporter une sauvegarde', '', v.t ? 'Dernière : ' + dateLongue(v.t, { day: 'numeric', month: 'long' }) : 'Jamais fait') + choix('importer', 'Réimporter une sauvegarde') + '<h2>Toi</h2>' + choix('revoir', 'Revoir les explications') + choix('prenom', esc(db.nom || 'Ton prénom'), '', 'Changer de prénom') + (reel ? '' : choix('exemple', 'Voir un exemple rempli', '', 'Un an et demi de séances inventées, sans toucher aux tiennes'))); }
// ---------- une version de la séance par salle
let salleProg = null, aRemplacer = null;   // la salle qu'on regarde dans le programme ; l'exercice à remplacer
const vueS = () => db.salles.some(s => s.id === salleProg) ? salleProg : db.salle, exosVue = k => exosA(db, k, vueS()), aVersion = (k, sa = vueS()) => !!db.programme[k]?.salles?.[sa];
const ongletsSalles = (k = '') => db.salles.length < 2 ? '' : `<div class="puces" style="padding-top:10px">${db.salles.map(s => `<button data-a="salleprog" data-v="${s.id}|${esc(k)}" class="${s.id === vueS() ? 'on' : ''}" aria-pressed="${s.id === vueS()}">${esc(s.nom)}</button>`).join('')}</div>`;
function cyclePage() { const C = db.cycle; page('Mes séances', ongletsSalles() + '<h2 style="margin-top:8px">Séances</h2>' + liste().map(k => `<button class="ligne" data-a="programme" data-v="${esc(k)}"><span><i class="point" style="background:${CIEL[teinteDe(k)].p}"></i>${esc(nomS(k))}<small>${aVersion(k) ? `Version ${esc(salleNom(vueS()))}, ` : ''}${exosVue(k).length} exercice${exosVue(k).length > 1 ? 's' : ''}, environ ${minutes(exosVue(k))} min</small></span></button>`).join('') + choix('nouvelleseance', 'Ajouter une séance') +
  '<h2>Ordre</h2><p class="doux">Ça tourne en boucle. Si tu rates un jour, tout glisse.</p>' + C.map((k, i) => `<div class="ligne"><span>Jour ${i + 1}<small>${esc(nomS(k))}</small></span><span class="pas"><button data-a="jourmonter" data-v="${i}" aria-label="Monter" ${i ? '' : 'disabled'}>↑</button><button data-a="jourchanger" data-v="${i}" aria-label="Changer" class="mot">Changer</button></span></div>`).join('') + (C.length < 14 ? choix('jourajouter', 'Ajouter un jour') : ''), 'reglages'); }
function programme(k) { const p = db.programme[k]; if (!p) return cyclePage(); const l = exosVue(k), ici = esc(salleNom(vueS())), a = aVersion(k); page(esc(p.nom), ongletsSalles(k) + (db.salles.length < 2 ? '' : `<p class="doux">${a ? `Séance propre à ${ici}. Tes autres salles ne changent pas.` : `Séance commune. Ce que tu changes vaut pour toutes les salles sans version à part.`}</p>` + (a ? choix('versionfin', 'Revenir à la séance commune', k) : choix('version', `Faire une séance différente à ${ici}`, k))) + choix('identite', 'Nom et couleur', k) + '<h2>Exercices</h2>' + (l.length ? '' : '<p class="doux">Aucun pour l’instant.</p>') + l.map((e, i) => choix('exo', esc(e.nom), `${k}|${i}`, `${e.nb} x ${e.min === e.max ? e.min : e.min + '-' + e.max}, ${txtRecup(e)}`)).join('') + choix('nouvelexo', 'Ajouter un exercice', k) + (liste().length > 1 ? choix('supseance', 'Supprimer cette séance', k, 'Ton historique reste') : ''), 'cycle'); }
let pe;
function exoFeuille(k, i) { const e = exosVue(k)[i]; pe = { k, i, muscles: [...e.muscles] }; feuille(`<h2>${esc(e.nom)}</h2><input class="champ" id="pnom" value="${esc(e.nom)}" aria-label="Nom" maxlength="40">` + [['pnb', 'Séries', e.nb, 1, 1], ['pmin', 'Reps minimum', e.min, 1, 1], ['pmax', 'Reps maximum', e.max, 1, 1], ['ppas', 'Kilos ajoutés quand tu progresses', e.pas, .5, .5]].map(([id, t, v, p, m]) => `<div class="rang"><span>${t}</span>${pas(id, v, p, m)}</div>`).join('') +
  (e.type === 'duo' ? '' : `<p class="doux" style="margin:10px 0 6px">Technique</p><div class="puces" id="ptech">${[['', 'Classique'], ['bo', 'Back-off à la fin'], ['rp', 'Rest-pause + back-off']].map(([v, t]) => `<button data-a="ptech" data-v="${v}" class="${technique(e) === v ? 'on' : ''}" aria-pressed="${technique(e) === v}">${t}</button>`).join('')}</div>`) + `<div id="precup">${rangsRecup(e)}</div>` +
  (e.type !== 'duo' ? `<div class="rang"${e.type === 'rp' ? ' style="display:none"' : ''}><span>Un côté à la fois</span><button class="inter" id="puni" data-a="bascule" aria-pressed="${e.type === 'uni'}" aria-label="Un côté à la fois"></button></div>` : '') + `<p class="doux" style="margin:10px 0 6px">Muscles. Le premier touché est le principal.</p><div class="puces" id="pmus">${pucesMuscles()}</div><button class="principal" data-a="pok">Enregistrer</button>` + choix('premplacer', 'Remplacer par un autre exercice') + (i ? choix('pmonter', 'Remonter dans la séance') : '') + choix('psup', 'Retirer du programme', '', 'Ton historique reste')); }
const pucesMuscles = () => MUSCLES.map(m => `<button data-a="pmuscle" data-v="${m}" class="${pe.muscles[0] === m ? 'on' : pe.muscles.includes(m) ? 'aide' : ''}" aria-pressed="${pe.muscles.includes(m)}">${NOM_MUSCLE[m]}</button>`).join('');
function modelesFeuille(debut) { feuille(`<h2>${debut ? 'Ton programme' : 'Changer de programme'}</h2><p>${debut ? 'Un point de départ. Tout se modifie après : séances, exercices, ordre.' : 'Il remplace tes séances actuelles. Ton historique reste.'}</p>` + (debut ? '<button class="principal" data-a="notesdebut" style="margin-bottom:6px">J’ai déjà mes séances en notes</button><p class="doux petit" style="text-align:center;margin:0 0 10px">Tu colles, je range. Sinon, choisis :</p>' : choix('notes', 'Coller mes notes', '', 'Tes séances écrites ailleurs, rangées toutes seules')) + Object.entries(MODELES).map(([k, m]) => choix('modele', m.nom, k, m.sous)).join('')); }
function chauffe() { const p = E().brouillon.parts[Math.max(0, E().brouillon.sel)], e = X(); if (p.kg == null) return demanderCharge(); const a = f => Math.max(0, Math.round(p.kg * f / e.pas) * e.pas); feuille(`<h2>Échauffement</h2><p>${esc(e.nom)}, avant ${kgs(p.kg)}. Ces séries ne comptent pas.</p>` + [[.4, 12], [.6, 8], [.8, 3]].map(([f, n]) => `<div class="ligne"><span>${kgs(a(f))}</span><b>${n} reps</b></div>`).join('') + '<button class="principal" data-a="fermer">Ça roule</button>'); }
const slug = t => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const gardable = () => exosA(db, E().cle, E().salle)?.some(o => o.id === X().id);
// Garde le remplacement dans le programme : pour cette salle seulement s'il y en a plusieurs.
function garderRemplacement(s, id, n) { const p = db.programme[s.cle]; if (db.salles.length > 1) (p.salles ??= {})[s.salle] ??= structuredClone(p.exos); const l = exosA(db, s.cle, s.salle), i = l.findIndex(o => o.id === id); if (i < 0) return; const { series, passe, monte, propose, charges, remplace, ...net } = structuredClone(n); net.nb = l[i].type === 'rp' ? 3 : l[i].nb; if (!l.some((o, j) => j !== i && o.id === net.id)) l[i] = net; }
function remplacer(nom) { const s = E(), e = X(), garde = $('#rgarde')?.getAttribute('aria-pressed') === 'true', uni = $('#runi')?.getAttribute('aria-pressed') === 'true', m = slug(nom), n = { ...structuredClone(e), id: `${e.id}~${m}${uni ? '-uni' : ''}`, nom, mvt: m, type: uni ? 'uni' : 'normal', nb: Math.max(1, (e.type === 'rp' ? 3 : e.nb) - e.series.length), remplace: e.nom, series: [], passe: false, monte: false, propose: false, charges: null }; delete n.noms;
  n.backoff = false; if (e.type === 'rp') { n.min = 8; n.max = 10; } if (garde) garderRemplacement(s, e.id, n); if (e.series.length) { e.nb = e.series.length; s.exos.splice(s.i + 1, 0, n); s.i++; } else s.exos[s.i] = n; fermer(); ouvrirExo(s.i); }
async function exporter() { const f = new File([JSON.stringify({ appli: 'revanche', t: Date.now(), db }, null, 1)], `revanche-${jourDe(Date.now())}.json`, { type: 'application/json' }); if (await envoyer(f)) { db.sauvegarde = { t: Date.now(), n: db.seances.length }; garder(); if (document.body.dataset.phase === 'page') reglages(); else menu(true); } }
let importe;
const fichier = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
fichier.onchange = async () => { try { const d = JSON.parse(await fichier.files[0].text()); if (d.appli !== 'revanche' || !Array.isArray(d.db?.seances) || !d.db.programme || !d.db.salles) throw 0; importe = d.db; feuille(`<h2>Remplacer tes données ?</h2><p>La sauvegarde du ${dateLongue(d.t, { day: 'numeric', month: 'long' })} contient ${importe.seances.length} séance(s). Tu en as ${db.seances.length} sur ce téléphone.</p><button class="principal" data-a="importok">Remplacer</button>` + choix('fermer', 'Annuler')); } catch { feuille('<h2>Fichier non reconnu</h2><p>Choisis un fichier « revanche » exporté depuis l’appli.</p>'); } fichier.value = ''; };
const confirmer = (titre, txt, a, v, bouton) => feuille(`<h2>${titre}</h2><p>${txt}</p><button class="principal" data-a="${a}" data-v="${v}">${bouton}</button>` + choix('fermer', 'Annuler'));
// ---------- tous les gestes
const G = {
  fermer, jour: v => { jour = +v; cle = plan[jour].cle; menu(true); }, seance: v => { if (E() && v !== E().cle) return G.finirmenu(); cle = v; menu(true); }, historique, reglages, detail, programme, exporter: () => reel ? pasIci() : exporter(), partager, options,
  go() { if (E()) { fermer(); return reprendre(); } if (cle !== 'repos' && db.programme[cle] && !exosA(db, cle).length) { salleProg = db.salle; programme(cle); return G.nouvelexo(cle); } if (cle === 'repos' || (plan[jour].fait && plan[jour].cle === cle)) return prochaine(); demarrer(); },
  decaler() { db.pasAujourdhui = jourDe(Date.now()); garder(); menu(); },
  salle: () => E() ? feuille('<h2>Séance en cours</h2><p>Termine-la avant de changer de salle.</p>') : feuille('<h2>Tu es où ?</h2>' + db.salles.map(s => choix('choisirsalle', esc(s.nom), s.id, s.id === db.salle ? 'Salle actuelle' : db.depart[s.id] || db.seances.some(q => q.salle === s.id) ? 'Scores connus' : 'Pas encore de scores')).join('') + choix('nouvellesalle', 'Ajouter une salle') + (db.salles.length > 1 ? choix('adapter', `Changer mes exercices à ${esc(salleNom(db.salle))}`, '', 'Une séance différente, juste dans cette salle') : '')),
  choisirsalle(v) { db.salle = v; garder(); fermer(); menu(true); },
  nouvellesalle: () => feuille('<h2>Nouvelle salle</h2><input class="champ" id="snom" placeholder="Son nom" maxlength="30"><button class="principal" data-a="salleok">Ajouter</button>'),
  salleok() { const menuici = document.body.dataset.phase === 'menu', n = $('#snom').value.trim(); if (!n) return $('#snom').focus(); const id = 'l' + Date.now(); db.salles.push({ id, nom: n }); if (document.body.dataset.phase === 'menu') db.salle = id; garder(); fermer(); if (!menuici) return reglages(); menu(true); feuille(`<h2>Mêmes machines à ${esc(n)} ?</h2><p>Tu peux garder tes séances, ou en faire des différentes juste pour cette salle.</p><button class="principal" data-a="fermer">Garder les mêmes</button>` + choix('adapter', 'Changer les exercices ici')); },
  renommer: v => feuille(`<h2>Renommer</h2><input class="champ" id="snom" value="${esc(salleNom(v))}" maxlength="30"><button class="principal" data-a="renommerok" data-v="${v}">Enregistrer</button>`),
  renommerok(v) { const n = $('#snom').value.trim(); if (n) db.salles.find(s => s.id === v).nom = n; garder(); fermer(); reglages(); },
  reps: v => bouger(+v), rir(v) { E().brouillon.rir = +v; garder(); jeu(); }, propre() { E().brouillon.propre = !E().brouillon.propre; garder(); jeu(); },
  part(v) { const b = E().brouillon; b.sel = X().type === 'uni' && b.sel === +v ? -1 : +v; garder(); jeu(); },
  kg: v => E().brouillon.parts.some(p => p.kg == null) ? demanderCharge() : changerKg(+v, true),
  kgsaisie: () => { const b = E().brouillon, p = b.parts[Math.max(0, b.sel)]; if (p.kg == null) return demanderCharge(); feuille(`<h2>Charge</h2>${champKg('kgv', esc(X().nom), p.kg, X().pas)}${aideKg}<button class="principal" data-a="kgok">C’est réglé</button>`); },
  kgok() { const v = lire('kgv'); if (v == null) return; fermer(); changerKg(v); },
  pas(v, el) { const c = lire(v) ?? 0; $('#' + v).value = nb(Math.max(+el.dataset.min, c + +el.dataset.p)); },
  depart() { const e = X(), l = (e.type === 'duo' ? [0, 1] : [0]).map(k => lire('ch' + k)); if (l.some(v => v == null)) return; e.charges = l; E().brouillon = brouillon(db, E()); fermer(); garder(); jeu(); },
  confirmer(v) { const s = E(), e = X(); db.depart[s.salle][e.id].forEach(p => p.forEach(q => q.kg = +v)); delete db.aConfirmer[`${s.salle}/${e.id}`]; s.brouillon = null; fermer(); preparer(); },
  monter() { const e = X(); e.monte = true; E().brouillon = null; fermer(); preparer(); }, rester: fermer,
  valider, passerchoc: finChoc, yvais() { E().repos = null; preparer(); }, minipause() { const s = E(), b = s.brouillon, t = Date.now(), d = pauseDe(X()) * 1000; if (b.parts.some(p => p.kg == null)) return demanderCharge(); b.sel++; s.repos = { debut: t, fin: t + d, total: d, exo: s.i, mini: b.sel }; finiSonne = false; garder(); jeu(); },
  plus30() { const r = E().repos; r.fin = Math.max(r.fin, Date.now()) + (r.mini ? 5e3 : 3e4); r.total = Math.max(r.total, r.fin - Date.now()); finiSonne = false; garder(); tic(); },
  corriger() { const s = E(), i = s.repos.exo; if (s.repos.mini) { s.brouillon.sel = s.repos.mini - 1; s.repos = null; garder(); return jeu(); } editer('enc', i, s.exos[i].series.length - 1); }, editer: v => editer(...v.split('|')),
  erir(v, el) { edit.rir = +v; $$('#feuille .rir button').forEach(b => b.classList.toggle('on', b === el)); }, epropre(v, el) { edit.propre = !edit.propre; el.setAttribute('aria-pressed', edit.propre); },
  eok() { const x = edit.e.series[edit.j], duo = edit.e.type === 'duo'; const n = x.parts.map((p, k) => ({ reps: lire('er' + k), kg: lire('ek' + (duo ? k : 0)) })); if (n.some(p => p.reps == null || p.kg == null)) return; Object.assign(x, { parts: n.map(p => ({ kg: p.kg, reps: Math.round(p.reps) })), rir: edit.rir, propre: edit.propre }); juger(x); finEdit(); },
  esup() { edit.e.series.splice(edit.j, 1); if (edit.ou !== 'enc' && !edit.s.exos.some(e => e.series.length)) db.seances = db.seances.filter(s => s !== edit.s); finEdit(); },
  remplacer: () => feuille(`<h2>À la place</h2>` + (ALTERNATIVES[X().mvt] || []).map(n => choix('remplok', n, n)).join('') + `<div class="rang"><span>Un côté à la fois</span><button class="inter" id="runi" data-a="bascule" aria-pressed="false" aria-label="Un côté à la fois"></button></div>${gardable() ? `<div class="rang"><span>${db.salles.length > 1 ? `Toujours à ${esc(salleNom(E().salle))}` : 'Garder pour la suite'}</span><button class="inter" id="rgarde" data-a="bascule" aria-pressed="false" aria-label="Garder ce remplacement"></button></div>` : ''}<input class="champ" id="rnom" placeholder="Autre exercice" maxlength="40"><button class="principal" data-a="remplautre">Remplacer</button>`),
  bascule: (v, el) => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'), remplok: v => remplacer(v), remplautre() { const n = $('#rnom').value.trim(); n ? remplacer(n) : $('#rnom').focus(); },
  passer() { const s = E(); X().passe = true; fermer(); const n = suivant(s); if (n < 0) return cloturer(); ouvrirExo(n); },
  aller(v) { const o = E().exos[+v]; if (o.passe) { o.passe = false; if (o.series.length >= o.nb) o.nb++; } fermer(); if (!exoFini(o)) ouvrirExo(+v); },
  ajouterserie() { const s = E(); s.exos[s.i].nb = Math.max(s.exos[s.i].nb, s.exos[s.i].series.length) + 1; fermer(); s.brouillon = null; preparerDoux(); },
  court() { const s = E(); if (minutes(s.exos) <= 30) return feuille(`<h2>Ça tient déjà</h2><p>Il reste environ ${minutes(s.exos)} min. Rien à couper.</p><button class="principal" data-a="fermer">Ça roule</button>`); raccourcir(s.exos, 30); s.allege = true; const p = s.exos.filter(e => e.passe).map(e => e.nom.toLowerCase()); garder(); if (X().passe) s.i = suivant(s); s.brouillon = null; preparerDoux(); feuille(`<h2>Version courte</h2><p>Il reste environ ${minutes(s.exos)} min.${p.length ? ` Passé : ${esc(p.join(', '))}.` : ' Quelques séries en moins, tous les exercices restent.'}</p><button class="principal" data-a="fermer">Ça roule</button>`); },
  retourmenu() { fermer(); menu(); }, terminer() { fermer(); cloturer(); }, finmenu: () => menu(),
  changerjour(v) { const s = db.seances.find(q => q.id === v); if (!s) return; const auj = jourDe(Date.now()), la = jourDe(s.debut);
    feuille(`<h2>C’était quel jour ?</h2><p>${esc(nomDe(s))}, notée ${dateLongue(dateDe(la)).toLowerCase()}.</p>` + [['Aujourd’hui', 0], ['Hier', 1], ['Avant-hier', 2]].map(([t, n]) => { const j = plusJours(auj, -n), autre = db.seances.find(q => q !== s && jourDe(q.debut) === j); return j === la ? '' : choix('jourseance', t, `${v}|${j}`, dateLongue(dateDe(j)) + (autre ? `, tu as déjà ${esc(nomDe(autre).toLowerCase())}` : '')); }).join('') + `<p class="doux" style="margin-top:14px">Un autre jour</p><input class="champ" type="date" id="jsean" value="${la}" max="${auj}" aria-label="Date"><button class="principal" data-a="jourseance" data-v="${v}|">Enregistrer</button>`); },
  jourseance(v) { const [id, j] = v.split('|'), s = db.seances.find(q => q.id === id), jr = j || $('#jsean').value; if (!s || !/^\d{4}-\d\d-\d\d$/.test(jr) || jr > jourDe(Date.now())) return $('#jsean').focus(); if (jr !== jourDe(s.debut)) { deplacerSeance(s, jr, Date.now()); garder(); publier(); } fermer(); document.body.dataset.phase === 'menu' ? menu() : detail(id); },
  recup() { const e = X(); feuille(`<h2>Temps de récup</h2><p>${esc(e.nom)}. Gardé pour les prochaines séances.</p>${rangsRecup(e)}<button class="principal" data-a="recupok">Enregistrer</button>`); },
  recupok() { const r = lireRecup(); if (!r) return; const e = X(), p = exosA(db, E().cle, E().salle)?.find(o => o.id === e.id); Object.assign(e, r); if (p) Object.assign(p, r); garder(); fermer(); jeu(); },
  ptech(v, el) { $$('#ptech button').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', b === el); }); const e = exosVue(pe.k)[pe.i]; $('#precup').innerHTML = rangsRecup(e, v); if (v && lire('pnb') < 2) $('#pnb').value = 2; const u = $('#puni')?.parentElement; if (u) u.style.display = v === 'rp' ? 'none' : ''; },
  supprimerseance: v => confirmer('Supprimer la séance ?', 'Elle disparaît de l’historique et des scores à battre.', 'supok', v, 'Supprimer'), supok(v) { db.seances = db.seances.filter(s => s.id !== v); db.sauvegarde.n = Math.min(db.sauvegarde.n, db.seances.length); garder(); publier(); fermer(); historique(); },
  chronotel() { const p = E()?.repos, sec = p ? Math.ceil((p.fin - Date.now()) / 1000) : 0; if (sec > 0) location.href = lienChrono(sec); }, teltest() { location.href = lienChrono(10); }, telaide: aideChrono,
  telbascule() { db.chronoTel = !db.chronoTel; garder(); garderDefil(reglages); if (db.chronoTel) aideChrono(); },
  son() { db.son = !db.son; garder(); garderDefil(reglages); },
  exo: v => { const [k, i] = v.split('|'); exoFeuille(k, +i); },
  salleprog(v) { const [sa, k] = [v.slice(0, v.indexOf('|')), v.slice(v.indexOf('|') + 1)]; salleProg = sa; garderDefil(() => k ? programme(k) : cyclePage()); },
  version: k => feuille(`<h2>${esc(nomS(k))} à ${esc(salleNom(vueS()))}</h2><p>Elle garde sa place dans ton planning. Seuls les exercices changent, dans cette salle.</p>` + choix('versionok', 'Partir de la séance commune', `copie|${k}`, 'Tu remplaces juste les machines qui manquent') + choix('versionok', 'Partir de zéro', `vide|${k}`, 'Tu choisis tous les exercices')),
  versionok(v) { const i = v.indexOf('|'), k = v.slice(i + 1), p = db.programme[k]; (p.salles ??= {})[vueS()] = v.startsWith('copie') ? structuredClone(p.exos) : []; garder(); fermer(); programme(k); if (v.startsWith('vide')) G.nouvelexo(k); },
  versionfin: k => confirmer('Revenir à la séance commune ?', `La version de ${esc(salleNom(vueS()))} est effacée. Ton historique reste.`, 'versionfinok', esc(k), 'Revenir'), versionfinok(k) { delete db.programme[k].salles[vueS()]; garder(); fermer(); programme(k); },
  adapter() { fermer(); salleProg = db.salle; onglet = 'reglages'; cle !== 'repos' && db.programme[cle] ? programme(cle) : cyclePage(); },
  premplacer() { G.nouvelexo(pe.k, null, pe.i); },
  nouvelexo: (k, el, i = null) => (aRemplacer = i, 0) || feuille(`<h2>${i == null ? 'Ajouter' : 'Remplacer ' + esc(exosVue(k)[i].nom.toLowerCase())}</h2>` + choix('exolibre', 'Créer le mien', k, 'Un nom, des séries, des muscles') + MUSCLES.map(m => { const l = Object.values(BIBLIO).filter(b => b.muscles[0] === m); return l.length ? `<h2 class="petit-titre">${NOM_MUSCLE[m]}</h2><div class="puces">${l.map(b => `<button data-a="exobiblio" data-v="${esc(k)}|${b.mvt}">${b.nom}</button>`).join('')}</div>` : ''; }).join('')),
  exolibre(k) { const id = 'x' + Date.now(); const l = exosVue(k), i = aRemplacer ?? l.length; l[i] = exo(id, 'Nouvel exercice', id, [], l[i]?.nb ?? 3, 8, 12, 90, 5); garder(); programme(k); exoFeuille(k, i); },
  exobiblio(v) { const [k, m] = v.split('|'), e = depuisBiblio(k, m), l = exosVue(k), i = aRemplacer; if (i != null) e.nb = l[i].nb; while (l.some((o, j) => j !== i && o.id === e.id)) e.id += '-b'; if (i == null) l.push(e); else l[i] = e; garder(); fermer(); i == null ? (programme(k), $('.defile').scrollTop = 1e4) : garderDefil(() => programme(k)); },
  pmuscle(v) { const l = pe.muscles; pe.muscles = l.includes(v) ? l.filter(m => m !== v) : [...l, v]; $('#pmus').innerHTML = pucesMuscles(); },
  cycle: () => cyclePage(), nouvelleseance() { const k = 's' + Date.now(), pris = liste().map(teinteDe); db.programme[k] = { nom: `Séance ${liste().length + 1}`, teinte: Object.keys(CIEL).find(c => c !== 'repos' && !pris.includes(c)) || 'pecs', exos: [] }; db.cycle.push(k); garder(); programme(k); G.identite(k); },
  identite(k) { const p = db.programme[k]; feuille(`<h2>Nom et couleur</h2><input class="champ" id="inom" value="${esc(p.nom)}" maxlength="24" aria-label="Nom"><div class="ciels">${Object.keys(CIEL).filter(c => c !== 'repos').map(c => `<button data-a="iteinte" data-v="${c}" aria-label="Couleur ${c}" class="${teinteDe(k) === c ? 'on' : ''}" style="background:linear-gradient(${CIEL[c].c[1]},${CIEL[c].c[2]} 60%,${CIEL[c].s[0]})"></button>`).join('')}</div><button class="principal" data-a="identiteok" data-v="${esc(k)}">Enregistrer</button>`); },
  iteinte(v, el) { $$('.ciels button').forEach(b => b.classList.toggle('on', b === el)); }, identiteok(k) { const p = db.programme[k]; p.nom = $('#inom').value.trim() || p.nom; p.teinte = $('.ciels .on')?.dataset.v || p.teinte; garder(); fermer(); programme(k); },
  supseance: k => confirmer('Supprimer la séance ?', `${esc(nomS(k))} sort de ton programme et de l’ordre. Tes scores et ton historique restent.`, 'supseanceok', esc(k), 'Supprimer'), supseanceok(k) { delete db.programme[k]; db.cycle = db.cycle.filter(c => c !== k); if (!db.cycle.some(c => c !== 'repos')) db.cycle = [...liste(), 'repos']; cle = liste()[0]; garder(); fermer(); cyclePage(); },
  jourmonter(v) { const c = db.cycle, i = +v; [c[i - 1], c[i]] = [c[i], c[i - 1]]; garder(); garderDefil(cyclePage); },
  jourchanger: v => feuille(`<h2>Jour ${+v + 1}</h2>` + [...liste(), 'repos'].map(k => choix('jourok', esc(nomS(k)), `${v}|${k}`)).join('') + (db.cycle.length > 1 ? choix('jourok', 'Enlever ce jour', `${v}|`) : '')), jourajouter() { G.jourchanger(db.cycle.length); },
  jourok(v) { const i = +v.split('|')[0], k = v.slice(v.indexOf('|') + 1), c = [...db.cycle]; k ? c[i] = k : c.splice(i, 1); if (!c.some(x => x !== 'repos')) return feuille('<h2>Il faut au moins une séance</h2><p>Un cycle de repos, c’est tentant, mais non.</p>'); db.cycle = c; garder(); fermer(); garderDefil(cyclePage); },
  modeles: () => modelesFeuille(), modele(v) { const m = MODELES[v]; db.programme = m.programme(); db.cycle = [...m.cycle]; cle = liste()[0]; garder(); fermer(); if (v === 'vide') { programme('s1'); G.nouvelexo('s1'); } else document.body.dataset.phase === 'page' ? cyclePage() : (menu(), guide('menu')); },
  notemachine() { const k = cleNote(E(), X()); feuille(`<h2>Réglage de la machine</h2><p>${esc(X().nom)}, ${esc(salleNom(E().salle))}. Affiché à chaque série.</p><input class="champ" id="nmach" value="${esc(db.notes?.[k] || '')}" placeholder="Siège 4, dossier 2" maxlength="24"><button class="principal" data-a="notemok">Enregistrer</button>`); }, notemok() { (db.notes ??= {})[cleNote(E(), X())] = $('#nmach').value.trim(); garder(); fermer(); jeu(); }, chauffe: () => chauffe(),
  finirmenu: () => feuille(`<h2>Terminer la séance ?</h2><p>${E().exos.reduce((n, e) => n + e.series.length, 0) ? 'Ce que tu as noté est gardé dans ton historique.' : 'Rien n’est noté, elle sera juste annulée.'}</p><button class="principal" data-a="terminer">Terminer</button>` + choix('go', 'Reprendre la séance')),
  prenom: () => feuille(`<h2>Ton prénom</h2><input class="champ" id="pren" value="${esc(db.nom)}" maxlength="20"><button class="principal" data-a="prenomok">Enregistrer</button>`), prenomok() { db.nom = $('#pren').value.trim() || db.nom; garder(); publier(); fermer(); reglages(); },
  pok() { const e = exosVue(pe.k)[pe.i], v = Object.fromEntries(['pnb', 'pmin', 'pmax', 'ppas'].map(i => [i, lire(i)])), rc = lireRecup(); if (!rc || Object.values(v).some(x => x == null)) return; const tech = $('#ptech .on')?.dataset.v; e.nom = $('#pnom').value.trim() || e.nom; if (/^x\d+$/.test(e.mvt)) e.mvt = slug(e.nom); Object.assign(e, { nb: Math.max(1, Math.round(v.pnb)), min: Math.round(v.pmin), max: Math.max(Math.round(v.pmin), Math.round(v.pmax)), ...rc, pas: Math.min(SAUT, v.ppas) || 1, muscles: pe.muscles }); const u = $('#puni'); if (u) e.type = tech === 'rp' ? 'rp' : u.getAttribute('aria-pressed') === 'true' ? 'uni' : 'normal'; if (tech !== undefined) e.backoff = tech === 'bo'; garder(); fermer(); programme(pe.k); },
  pmonter() { const l = exosVue(pe.k);[l[pe.i - 1], l[pe.i]] = [l[pe.i], l[pe.i - 1]]; garder(); fermer(); programme(pe.k); }, psup() { exosVue(pe.k).splice(pe.i, 1); garder(); fermer(); programme(pe.k); },
  importer: () => reel ? pasIci() : fichier.click(), importok() { localStorage.setItem(CLE + '-avant-import', JSON.stringify(db)); db = { ...baseNeuve(), ...importe, duo: migrerDuo(importe.duo || db.duo) }; reparerSauts(db); garder(); publier(); fermer(); menu(); }, ...GD, ...GP, ...GE, ...GA, ...GF, ...GN, notesreglages() { notesDebut = false; GN.notes(); }, reglages: allumer('reglages', reglages), progres: allumer('progres', GP.progres), match: allumer('match', GD.match), exemple: v => { onglet = v === 'match' ? 'match' : 'progres'; GE.exemple(v); },
};
const garderDefil = f => { const y = $('.defile')?.scrollTop; f(); $('.defile').scrollTop = y; };
document.addEventListener('focusin', e => { if (e.target.matches('.pas input')) setTimeout(() => e.target.select?.(), 0); });
document.addEventListener('click', e => { reveilAudio(); const b = e.target.closest('[data-a]'); if (b) G[b.dataset.a](b.dataset.v, b); });
function reprendre() { if (E().termine) return cloturer(); finiSonne = E().repos ? E().repos.fin < Date.now() : false; E().repos ? jeu() : preparer(); }
let y0 = null; const pr = $('#prise');
pr.addEventListener('pointerdown', e => { y0 = e.clientY; pr.setPointerCapture(e.pointerId); }); pr.addEventListener('pointermove', e => { if (y0 === null) return; const n = Math.trunc((y0 - e.clientY) / 20); if (n) { bouger(n); y0 -= n * 20; } });
['pointerup', 'pointercancel'].forEach(t => pr.addEventListener(t, () => y0 = null));
addEventListener('resize', () => { taille(); cacherGuide(); const p = document.body.dataset.phase; if (p === 'menu') menu(true); if (p === 'duo') ecranDuo(); if (p === 'page') sculpter(); if ((p === 'serie' || p === 'repos') && E()) jeu(); });
taille(); menu(); if (!db.nom) bienvenue(); if (E() && Date.now() - Math.max(E().debut, ...E().exos.flatMap(e => e.series.map(x => x.t))) < 3 * 36e5) reprendre();
publier();   // dès l'ouverture : on sait tout de suite si un pote s'entraîne
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
