// Programme de base d'un nouveau joueur. Aucun score personnel ici : ce fichier est public.
const exo = (id, nom, mvt, muscles, nb, min, max, repos, pas, plus = {}) => ({ id, nom, mvt, muscles, nb, min, max, repos, pas, type: 'normal', ...plus });
const PROGRAMME = {
  pecs: { nom: 'Pec-biceps', exos: [
    exo('pb-pecdeck', 'Pec deck', 'pec-deck', ['pecs'], 3, 15, 20, 90, 5),
    exo('pb-couche', 'Couché machine', 'couche-machine', ['pecs', 'triceps', 'epaules'], 3, 10, 10, 120, 5),
    exo('pb-incline', 'Incliné Smith', 'incline-smith', ['pecs', 'epaules'], 2, 6, 8, 120, 5, { type: 'rp' }),
    exo('pb-curlincline', 'Curl incliné', 'curl-incline', ['biceps'], 4, 8, 8, 90, 2),
    exo('pb-pupitre', 'Curl pupitre', 'curl-pupitre', ['biceps'], 4, 10, 10, 60, 2, { type: 'uni' }),
    exo('pb-curlez', 'Curl EZ pronation', 'curl-ez', ['biceps', 'avant-bras'], 2, 12, 12, 60, 2.5) ] },
  dos: { nom: 'Dos-triceps', exos: [
    exo('dt-tirage', 'Tirage vertical', 'tirage-vertical', ['dos', 'biceps'], 2, 8, 8, 120, 5),
    exo('dt-tirageuni', 'Tirage unilatéral', 'tirage-unilateral', ['dos', 'biceps'], 4, 10, 10, 120, 5, { type: 'uni' }),
    exo('dt-horizontal', 'Tirage horizontal', 'tirage-horizontal', ['dos', 'biceps'], 4, 10, 10, 120, 5),
    exo('dt-pullover', 'Pull-over corde', 'pull-over', ['dos'], 2, 12, 12, 60, 5),
    exo('dt-oiseau', 'Oiseau haltères', 'oiseau', ['epaules', 'dos'], 4, 12, 12, 90, 2),
    exo('dt-front', 'Barre au front', 'barre-au-front', ['triceps'], 4, 8, 8, 90, 2),
    exo('dt-corde', 'Extension corde', 'extension-poulie', ['triceps'], 4, 10, 10, 90, 5) ] },
  epaules: { nom: 'Épaules-pec', exos: [
    exo('ep-militaire', 'Développé haltères', 'developpe-halteres', ['epaules', 'triceps'], 4, 8, 8, 120, 2),
    exo('ep-elevations', 'Élévations', 'elevations', ['epaules'], 4, 12, 12, 90, 1, { type: 'duo', noms: ['Latérales', 'Frontales'] }),
    exo('ep-couche', 'Couché machine', 'couche-machine', ['pecs', 'triceps', 'epaules'], 4, 10, 10, 120, 5),
    exo('ep-pecdeck', 'Pec deck', 'pec-deck', ['pecs'], 4, 12, 12, 90, 5) ] },
  jambes: { nom: 'Jambes', exos: [
    exo('ja-belt', 'Belt squat', 'belt-squat', ['quadriceps', 'fessiers'], 3, 8, 8, 120, 5),
    exo('ja-presse', 'Presse unilatérale', 'presse-unilaterale', ['quadriceps', 'fessiers'], 3, 10, 10, 120, 5, { type: 'uni' }),
    exo('ja-legs', 'Extension + curl', 'leg-extension-curl', ['quadriceps', 'ischios'], 3, 12, 12, 120, 5, { type: 'duo', noms: ['Extension', 'Curl'] }),
    exo('ja-adducteurs', 'Adducteurs', 'adducteurs', ['adducteurs'], 3, 12, 12, 90, 5),
    exo('ja-mollets', 'Mollets assis', 'mollets-assis', ['mollets'], 3, 15, 15, 90, 5) ] },
};
const ALTERNATIVES = {
  'pec-deck': ['Écarté poulies', 'Écarté haltères'], 'couche-machine': ['Couché haltères', 'Presse convergente', 'Couché barre'], 'incline-smith': ['Incliné haltères', 'Incliné machine'],
  'curl-incline': ['Curl haltères', 'Curl poulie'], 'curl-pupitre': ['Curl concentré', 'Curl poulie'], 'curl-ez': ['Curl marteau', 'Curl inversé poulie'],
  'tirage-vertical': ['Tractions', 'Tirage prise neutre'], 'tirage-unilateral': ['Rowing haltère', 'Tirage poulie un bras'], 'tirage-horizontal': ['Rowing machine', 'Rowing barre'],
  'pull-over': ['Pull-over haltère', 'Pull-over machine'], 'oiseau': ['Pec deck inversé', 'Face pull'], 'barre-au-front': ['Barre au front EZ', 'Extension nuque'], 'extension-poulie': ['Dips machine', 'Extension barre'],
  'developpe-halteres': ['Développé machine', 'Développé Smith'], 'elevations': ['Latérales poulie', 'Latérales machine'],
  'belt-squat': ['Hack squat', 'Presse', 'Squat'], 'presse-unilaterale': ['Fente bulgare', 'Presse'], 'leg-extension-curl': ['Leg extension', 'Leg curl'], 'adducteurs': ['Adducteurs poulie'], 'mollets-assis': ['Mollets debout', 'Mollets presse'],
};
// Bibliothèque : nom, muscles (le premier est le muscle visé), reps, repos, saut de charge.
const BIBLIO = Object.fromEntries([
  ['couche-barre', 'Développé couché', ['pecs', 'triceps', 'epaules'], 6, 10, 150, 2.5], ['couche-halteres', 'Couché haltères', ['pecs', 'triceps', 'epaules'], 8, 12, 120, 2], ['couche-machine', 'Couché machine', ['pecs', 'triceps', 'epaules'], 8, 12, 120, 5], ['incline-halteres', 'Incliné haltères', ['pecs', 'epaules'], 8, 12, 120, 2], ['pec-deck', 'Pec deck', ['pecs'], 12, 15, 90, 5], ['ecarte-poulies', 'Écarté poulies', ['pecs'], 12, 15, 90, 2.5], ['dips', 'Dips', ['pecs', 'triceps'], 6, 12, 120, 2.5],
  ['tractions', 'Tractions', ['dos', 'biceps'], 5, 10, 150, 2.5], ['tirage-vertical', 'Tirage vertical', ['dos', 'biceps'], 8, 12, 120, 5], ['tirage-horizontal', 'Tirage horizontal', ['dos', 'biceps'], 8, 12, 120, 5], ['rowing-haltere', 'Rowing haltère', ['dos', 'biceps'], 8, 12, 90, 2, 'uni'], ['pull-over', 'Pull-over corde', ['dos'], 12, 15, 90, 5], ['souleve-de-terre', 'Soulevé de terre', ['dos', 'fessiers', 'ischios'], 4, 6, 180, 5],
  ['developpe-halteres', 'Développé haltères', ['epaules', 'triceps'], 8, 12, 120, 2], ['developpe-militaire', 'Développé militaire', ['epaules', 'triceps'], 6, 10, 150, 2.5], ['elevations-laterales', 'Élévations latérales', ['epaules'], 12, 15, 75, 1], ['oiseau', 'Oiseau haltères', ['epaules', 'dos'], 12, 15, 75, 1],
  ['curl-halteres', 'Curl haltères', ['biceps', 'avant-bras'], 8, 12, 75, 1], ['curl-incline', 'Curl incliné', ['biceps'], 8, 12, 75, 1], ['curl-marteau', 'Curl marteau', ['biceps', 'avant-bras'], 10, 12, 75, 1], ['curl-poignet', 'Curl poignet', ['avant-bras'], 15, 20, 60, 1], ['extension-poulie', 'Extension corde', ['triceps'], 10, 15, 75, 2.5], ['barre-au-front', 'Barre au front', ['triceps'], 8, 12, 90, 2.5],
  ['squat', 'Squat', ['quadriceps', 'fessiers'], 6, 10, 180, 5], ['presse', 'Presse', ['quadriceps', 'fessiers'], 8, 12, 150, 10], ['belt-squat', 'Belt squat', ['quadriceps', 'fessiers'], 8, 12, 150, 5], ['fente-bulgare', 'Fente bulgare', ['quadriceps', 'fessiers'], 8, 12, 120, 2, 'uni'], ['leg-extension', 'Leg extension', ['quadriceps'], 12, 15, 90, 5], ['leg-curl', 'Leg curl', ['ischios'], 10, 15, 90, 5], ['souleve-roumain', 'Soulevé roumain', ['ischios', 'fessiers', 'dos'], 8, 10, 120, 5], ['hip-thrust', 'Hip thrust', ['fessiers', 'ischios'], 8, 12, 120, 5], ['adducteurs', 'Adducteurs', ['adducteurs'], 12, 15, 75, 5], ['mollets-assis', 'Mollets assis', ['mollets'], 12, 15, 75, 5], ['mollets-debout', 'Mollets debout', ['mollets'], 10, 15, 75, 5],
].map(([m, nom, mus, min, max, repos, pas, type]) => [m, { nom, mvt: m, muscles: mus, min, max, repos, pas, type: type || 'normal' }]));
const depuisBiblio = (cle, m, nb = 3) => ({ id: `${cle}-${m}`, nb, ...structuredClone(BIBLIO[m]) });
const seanceDe = (cle, nom, teinte, l) => [cle, { nom, teinte, exos: l.split(' ').map(x => { const [m, n] = x.split(':'); return depuisBiblio(cle, m, +n || 3); }) }];
const MODELES = {
  full: { nom: 'Corps entier', sous: '2 à 3 séances par semaine. Idéal pour débuter.', cycle: ['fa', 'repos', 'fb', 'repos'], programme: () => Object.fromEntries([seanceDe('fa', 'Corps entier A', 'pecs', 'squat couche-halteres tirage-horizontal elevations-laterales curl-halteres'), seanceDe('fb', 'Corps entier B', 'dos', 'souleve-roumain developpe-halteres tirage-vertical presse extension-poulie')]) },
  hautbas: { nom: 'Haut, bas', sous: '4 séances par semaine.', cycle: ['ha', 'ba', 'repos', 'hb', 'bb', 'repos'], programme: () => Object.fromEntries([seanceDe('ha', 'Haut A', 'pecs', 'couche-barre tirage-horizontal developpe-halteres curl-incline extension-poulie'), seanceDe('ba', 'Bas A', 'jambes', 'squat leg-curl leg-extension mollets-debout'), seanceDe('hb', 'Haut B', 'or', 'incline-halteres tractions elevations-laterales pec-deck curl-marteau barre-au-front'), seanceDe('bb', 'Bas B', 'dos', 'souleve-roumain presse hip-thrust mollets-assis')]) },
  ppl: { nom: 'Pousser, tirer, jambes', sous: '3 à 6 séances par semaine.', cycle: ['pousser', 'tirer', 'legs', 'repos'], programme: () => Object.fromEntries([seanceDe('pousser', 'Pousser', 'pecs', 'couche-barre incline-halteres elevations-laterales pec-deck extension-poulie'), seanceDe('tirer', 'Tirer', 'dos', 'tirage-vertical tirage-horizontal oiseau curl-incline curl-marteau'), seanceDe('legs', 'Jambes', 'jambes', 'squat presse leg-curl leg-extension mollets-assis')]) },
  split: { nom: 'Par muscle', sous: '4 séances : pecs, dos, épaules, jambes.', cycle: CYCLE0(), programme: () => structuredClone(PROGRAMME) },
  vide: { nom: 'Je crée le mien', sous: 'Tu choisis tout, exercice par exercice.', cycle: ['s1', 'repos'], programme: () => ({ s1: { nom: 'Séance 1', teinte: 'pecs', exos: [] } }) },
};
function CYCLE0() { return ['pecs', 'dos', 'repos', 'epaules', 'jambes', 'repos']; }
const baseNeuve = () => ({ v: 1, nom: '', lieu: 'plage', salle: 'salle1', salles: [{ id: 'salle1', nom: 'Ma salle' }],
  programme: structuredClone(PROGRAMME), cycle: CYCLE0(), notes: {}, vus: {}, depart: {}, aConfirmer: {}, avant: null,
  son: true, pasAujourdhui: null, seances: [], encours: null, sauvegarde: { t: null, n: 0 }, duo: null });
