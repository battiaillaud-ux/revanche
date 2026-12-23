// Les explications : montrées une seule fois, au bon moment, sur le vrai bouton.
const ETAPES = {
  menu: [['#go', 'Ta séance du jour est déjà choisie. Touche ici pour commencer.'], ['.liste', 'Envie d’une autre ? Choisis-la dans la liste.'], ['#barre', 'Le reste est toujours là, en bas : tes amis, tes progrès, tes réglages.']],
  serie: [['.pm', 'Combien de reps tu as faites ? Plus, moins, ou glisse ton doigt sur le soleil.'], ['.rir', 'Combien tu aurais encore pu en faire. 0 : tu étais au bout.'], ['#action', 'Valide. C’est noté, et ton repos démarre tout seul.']],
  repos: [['.titre', 'Machine prise, échauffement, réglage du siège : touche le nom de l’exercice.'], ['.duo', 'Trompé de chiffre ? Corrige ici.']],
  progres: [['#ecranCours', 'Glisse ton doigt sur la courbe : tu vois où tu en étais, jour par jour.']],
};
let gd = null;
function guide(k) { if (gd || reel || db.vus?.[k] || document.body.classList.contains('ouvert') || (k !== 'progres' && db.seances.length > 3 && !db.vusForce)) return; const ou = document.body.dataset.phase; setTimeout(() => { if (gd || document.body.dataset.phase !== ou || document.body.classList.contains('ouvert') || !$(ETAPES[k][0][0])?.offsetParent) return; gd = { k, i: 0 }; montrer(); }, 350); }
function montrer() { const [cible, txt] = ETAPES[gd.k][gd.i], el = $(cible); if (!el?.offsetParent && cible !== '#barre') return cacherGuide(); const r = el.getBoundingClientRect(), n = ETAPES[gd.k].length, m = 8, h = $('#halo'), b = $('#bulle'), haut = r.top > H * .45;
  h.style.cssText = `left:${Math.max(6, r.left - m)}px;top:${r.top - m}px;width:${Math.min(W - 12, r.width + 2 * m)}px;height:${r.height + 2 * m}px`; b.innerHTML = `<p>${txt}</p><div><button data-a="guidefin">${n > 1 && gd.i < n - 1 ? 'Passer' : ''}</button><button class="suite" data-a="guidesuite">${gd.i < n - 1 ? 'Suivant' : 'Compris'}</button></div>`; b.style.cssText = haut ? `bottom:${H - r.top + 22}px` : `top:${r.bottom + 22}px`; document.body.classList.add('guide'); }
function cacherGuide() { gd = null; document.body.classList.remove('guide'); }
const GA = { guidesuite() { if (!gd) return; if (++gd.i < ETAPES[gd.k].length) montrer(); else GA.guidefin(); }, guidefin() { if (gd) { (db.vus ??= {})[gd.k] = 1; garder(); } cacherGuide(); }, revoir() { db.vus = {}; db.vusForce = 1; garder(); menu(); guide('menu'); } };
