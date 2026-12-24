// Le calendrier : le mois en couleurs, la dernière séance, et toute la liste. Aucune donnée en plus, tout vient de db.seances.
let calMois = null, calVue = 'mois', calRetour = 'progres', detailRetour = 'historique';   // calMois : 'AAAA-MM', ou null pour le mois en cours
const moisPlus = (m, n) => { const [a, k] = m.split('-').map(Number), d = new Date(a, k - 1 + n, 1, 12); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const ilYa = j => { const n = ecartJours(j, jourDe(Date.now())); return n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : n === 2 ? 'avant-hier' : n < 30 ? `il y a ${n} jours` : `le ${dateDe(j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(n > 300 ? { year: 'numeric' } : {}) })}`; };
const ligneSeance = s => { const b = bilanSeance(s); return `<button class="ligne" data-a="detail" data-v="${esc(s.id)}" style="--c:${CIEL[teinteS(s)].p}"><span>${esc(nomDe(s))}<small>${dateLongue(dateDe(jourDe(s.debut)), { weekday: 'short', day: 'numeric', month: 'long', ...(Date.now() - s.debut > 300 * JOUR ? { year: 'numeric' } : {}) })}, ${esc(salleNom(s.salle))}</small></span><span class="gros">${b.g + b.p + b.t ? scoreFin(b) : `${b.series} série${b.series > 1 ? 's' : ''}`}</span></button>`; };
const combien = n => `${n} séance${n > 1 ? 's' : ''}`;
// Au menu : la dernière séance et le calendrier, à un geste.
function raccourcis() { const s = derniereSeance(db)?.s; return (s ? `<button data-a="derniereseance"><i style="background:${CIEL[teinteS(s)].p}"></i><span>Dernière : ${esc(nomDe(s))}, ${ilYa(jourDe(s.debut))}</span></button>` : '<b></b>') + '<button data-a="calendrier" data-v="menu"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M3.5 10h17M8 2.8v4M16 2.8v4"/></svg>Calendrier</button>'; }
function grille(m) {
  const auj = jourDe(Date.now()), par = {}, prevu = {}, [a, k] = m.split('-').map(Number), nj = new Date(a, k, 0).getDate(), vides = (new Date(a, k - 1, 1).getDay() + 6) % 7;
  for (const s of db.seances) (par[jourDe(s.debut)] ??= []).push(s);
  if (m >= auj.slice(0, 7)) for (const p of planDuMoment(ecartJours(auj, `${m}-${nj}`) + 1)) if (p.cle !== 'repos' && !p.fait) prevu[p.jour] = p.cle;
  return `<div class="mois">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(j => `<small>${j}</small>`).join('')}${'<i></i>'.repeat(vides)}${Array.from({ length: nj }, (_, i) => {
    const j = `${m}-${String(i + 1).padStart(2, '0')}`, l = par[j], p = !l && prevu[j], c = l ? teinteS(l.at(-1)) : p && teinteDe(p), quoi = l ? l.map(nomDe).join(' et ') : p ? `${nomS(p)}, prévu` : j > auj ? 'Repos prévu' : 'Rien';
    return `<button data-a="jourcal" data-v="${j}" class="${l ? 'fait' : p ? 'prevu' : ''}${j === auj ? ' auj' : ''}"${c ? ` style="--c:${CIEL[c].p}"` : ''}${l || p ? '' : ' disabled'} aria-label="${dateLongue(dateDe(j))} : ${esc(quoi)}">${i + 1}${l?.length > 1 ? `<b>${l.length}</b>` : ''}</button>`; }).join('')}</div>`;
}
function historique() {
  teinte(cleTeinte()); const l = [...db.seances].sort((a, b) => b.debut - a.debut), auj = jourDe(Date.now()).slice(0, 7), m = calMois ?? auj, der = derniereSeance(db)?.s;
  const min = l.length ? jourDe(l.at(-1).debut).slice(0, 7) : auj, max = moisPlus(auj, 1), dm = l.filter(s => jourDe(s.debut).startsWith(m)), titre = dateLongue(dateDe(m + '-01'), { month: 'long', year: 'numeric' });
  const vide = '<p>Rien pour l’instant. Ta première séance apparaîtra ici.</p>' + (!Object.keys(db.depart).length ? '' : '<p class="doux" style="margin-top:12px">Tes anciens scores servent déjà de points de départ. Ils n’ont pas de date, donc ils ne comptent pas comme séances.</p>');
  const fleche = (n, t, bloque) => `<button data-a="moiscal" data-v="${n}" aria-label="${t}"${bloque ? ' disabled' : ''}><svg width="12" height="20" viewBox="0 0 11 18" aria-hidden="true"><path d="${n < 0 ? 'M9 2 2 9l7 7' : 'M2 2l7 7-7 7'}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  page('Calendrier', (der ? `<h2 class="premier">Dernière séance</h2>${ligneSeance(der)}` : '') + onglets('vuecal', [['Mois', 'mois'], ['Toutes mes séances', 'liste']], calVue) + (calVue === 'liste' ? (l.length ? `<p class="doux petit">${combien(l.length)} depuis le début</p>${l.map(ligneSeance).join('')}` : vide) :
    `<div class="nommois">${fleche(-1, 'Mois précédent', m <= min)}<h2>${titre}</h2>${fleche(1, 'Mois suivant', m >= max)}</div>${grille(m)}<p class="doux petit">${m >= auj ? 'Plein : fait. Contour : prévu, ça glisse si tu rates un jour.' : 'Touche un jour pour revoir ta séance.'}</p>` +
    (m > auj ? '' : `<h2>${dm.length ? combien(dm.length) : 'Aucune séance'} ce mois-là</h2>`.replace('ce mois-là', m === auj ? 'ce mois-ci' : 'ce mois-là') + (dm.length ? `<p class="doux petit">${combien(l.length)} depuis le début</p>` : '')) + dm.map(ligneSeance).join('') + (l.length ? '' : vide)), calRetour);
}
const GC = {
  historique: () => historique(), calendrier(v) { calMois = null; calVue = 'mois'; calRetour = v === 'menu' ? 'finmenucal' : 'progres'; onglet = v === 'menu' ? 'finmenu' : 'progres'; historique(); },
  finmenucal: () => menu(true), moiscal(v) { calMois = moisPlus(calMois ?? jourDe(Date.now()).slice(0, 7), +v); garderDefil(historique); }, vuecal(v) { calVue = v; garderDefil(historique); },
  derniereseance() { const s = derniereSeance(db)?.s; if (!s) return; detailRetour = 'finmenucal'; onglet = 'finmenu'; detail(s.id); },
  detail(v) { fermer(); detailRetour = 'historique'; detail(v); },
  jourcal(j) { const l = db.seances.filter(s => jourDe(s.debut) === j), quand = dateLongue(dateDe(j)); if (l.length === 1) return GC.detail(l[0].id); if (l.length) return feuille(`<h2>${quand}</h2>` + l.map(ligneSeance).join(''));
    const p = planDuMoment(ecartJours(jourDe(Date.now()), j) + 1).find(q => q.jour === j); if (p) feuille(`<h2>${esc(nomS(p.cle))}</h2><p>Prévu ${quand.toLowerCase()}. Si tu rates un jour, tout glisse.</p><button class="principal" data-a="fermer">Ok</button>`); },
};
