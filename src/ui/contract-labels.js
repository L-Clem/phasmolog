import { tr } from '../domain/messages.js';

const labels = {
  mode:'App.difficulte', sex:'App.sexe_de_l_entite', moon:'ProfileDialog.lune_de_sang',
  startSan:'controller.sante_mentale_initiale',
  meds:'controller.sante_mentale_recuperee',
  drain:'controller.taux_de_perte_de_sante_mentale',
  run:'controller.sprint',
  player:'controller.vitesse_du_joueur',
  light:'controller.lampes_de_poche',
  keep:'controller.perte_des_objets_et_des_consommables',
  chosen:'ProfileDialog.entite',
  factor:'App.vitesse_de_l_entite',
  roam:'controller.frequence_de_deplacement',
  room:'controller.changement_de_piece_preferee',
  inter:'controller.niveau_d_activite',
  event:'controller.frequence_des_evenements',
  friendly:'contracts.entite_amicale',
  grace:'controller.periode_de_grace_s',
  duration:'controller.duree_des_chasses_s',
  extend:'controller.mourir_augmente_la_duree_des_chasses',
  limit:'App.preuves_apportees',
  uvChance:'controller.probabilite_des_empreintes',
  uvTime:'controller.duree_des_empreintes_s',
  setup:'controller.temps_de_preparation_s',
  weather:'controller.meteo',
  doors:'controller.portes_ouvertes_en_debut_de_partie',
  hiding:'controller.caches',
  monitor:'controller.moniteur_de_sante_mentale',
  activity:'controller.moniteur_d_activite',
  breaker:'controller.disjoncteur_au_debut_du_contrat',
  fusemap:'controller.disjoncteur_visible_sur_la_carte',
  curse:'controller.objets_maudits',
};
const modes = {
  Amateur:'amateur', Intermédiaire:'intermediaire', Professionnel:'professionnel',
  Cauchemar:'cauchemar', Démence:'demence', Personnalisée:'personnalisee',
};

export function fieldName(k) {
  return Object.hasOwn(labels,k) ? tr(labels[k]) : tr('controller.objet_maudit') + k.slice(4);
}

export function gameText(k,v) {
  if (k === 'mode') return tr('App.' + modes[v]);
  if (k === 'moon') return tr(v ? 'events.yes' : 'events.no');
  if (k === 'sex') return tr(v === 'm' ? 'App.masculin' : v === 'f' ? 'App.feminin' : 'App.inconnu');
  if (!v) return tr('contracts.non_renseigne');
  if (k === 'chosen' && v !== 'Aléatoire') return tr('ghost.' + v);
  if (k === 'keep') return v === 'Oui' ? 'Off' : 'On';
  if (k === 'factor') return v + ' %';
  if (k === 'extend' && v === 'Aucune') return 'Off';
  if (v === 'Oui') return 'On';
  if (v === 'Non') return 'Off';
  return /^\d/.test(v) ? v : tr('option.' + v);
}
