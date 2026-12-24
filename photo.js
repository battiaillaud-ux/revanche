// La photo de profil : choisie, cadrée au doigt, réduite à 200 px sur le téléphone. L'originale ne part jamais, ni le lieu où elle a été prise.
const PHOTO = 200, PHOTOMAX = 16000, photoOk = v => typeof v === 'string' && v.length <= PHOTOMAX && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : '';
let cadre = null, retourProfil = 'amretour';   // cadre : la photo en cours de réglage { src, w, h, x, y, z }
const fichierPhoto = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
fichierPhoto.onchange = async () => {
  const f = fichierPhoto.files[0]; fichierPhoto.value = ''; if (!f) return; const url = URL.createObjectURL(f);
  try { const im = new Image(); im.src = url; await im.decode(); const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cadre = { src: c, w: c.width, h: c.height, x: c.width / 2, y: c.height / 2, z: 1 }; cadrer(); }
  catch { feuille('<h2>Photo illisible</h2><p>Essaie avec une autre photo.</p><button class="principal" data-a="fermer">Ok</button>'); } finally { URL.revokeObjectURL(url); }
};
function cadrer() {
  feuille('<h2>Cadre ta photo</h2><p class="doux">Glisse pour déplacer, écarte les doigts pour zoomer.</p><canvas id="cadre" width="560" height="560" role="img" aria-label="Aperçu de ta photo"></canvas><input type="range" id="zoom" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><button class="principal" data-a="photook">Enregistrer</button>' + choix('photochoisir', 'Choisir une autre photo'), () => { cadre = null; });
  $('#zoom').oninput = e => { if (cadre) { cadre.z = +e.target.value; dessinCadre(); } }; const c = $('#cadre'), doigts = new Map(), ecart = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  c.onpointerdown = e => { doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { c.setPointerCapture(e.pointerId); } catch {} };
  c.onpointermove = e => { const d = doigts.get(e.pointerId); if (!d || !cadre) return; const av = doigts.size === 2 ? ecart() : 0, k = cotePhoto() / c.clientWidth / doigts.size; cadre.x -= (e.clientX - d.x) * k; cadre.y -= (e.clientY - d.y) * k; d.x = e.clientX; d.y = e.clientY; if (av) { cadre.z = borne(cadre.z * ecart() / av, 1, 4); $('#zoom').value = cadre.z; } dessinCadre(); };
  c.onpointerup = c.onpointercancel = e => doigts.delete(e.pointerId); dessinCadre();
}
const cotePhoto = () => Math.min(cadre.w, cadre.h) / cadre.z;   // le côté du carré gardé, en pixels de la photo
function dessinCadre(c = $('#cadre')) { if (!cadre || !c) return; const s = cotePhoto(); cadre.x = borne(cadre.x, s / 2, cadre.w - s / 2); cadre.y = borne(cadre.y, s / 2, cadre.h - s / 2); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(cadre.src, cadre.x - s / 2, cadre.y - s / 2, s, s, 0, 0, c.width, c.height); }
const monAvatar = (grand = '') => avatar({ id: db.duo?.id || 'moi', nom: db.nom || 'Toi', t: 0, photo: db.photo }, grand);
const poserPhoto = v => { db.photo = v; garder(); publier(); fermer(); if ($('#page').dataset.profil === 'moi') garderDefil(() => profil('moi')); };
const GI = {
  photo: () => reel ? pasIci() : db.photo ? feuille(`<h2>Ta photo</h2><img class="photogrande" src="${photoOk(db.photo)}" alt="Ta photo de profil">` + choix('photochoisir', 'Changer la photo') + choix('supphoto', 'Supprimer la photo')) : fichierPhoto.click(),
  photochoisir: () => fichierPhoto.click(), supphoto: () => poserPhoto(''),
  photook() { if (!cadre) return; const c = document.createElement('canvas'); c.width = c.height = PHOTO; dessinCadre(c); let v = ''; for (const q of [.82, .7, .58, .45, .3, .15]) { v = c.toDataURL('image/jpeg', q); if (v.length <= PHOTOMAX) break; } if (!photoOk(v)) return feuille('<h2>Photo trop lourde</h2><p>Essaie avec une autre photo.</p><button class="principal" data-a="fermer">Ok</button>'); poserPhoto(v); },
  voirphoto(v) { const a = personne(v); if (a?.photo) feuille(`<h2>${esc(a.nom)}</h2><img class="photogrande" src="${a.photo}" alt="Photo de ${esc(a.nom)}">`); },
  monprofil() { fermer(); onglet = 'reglages'; retourProfil = 'reglages'; teinte('pecs'); profil('moi'); },
};
