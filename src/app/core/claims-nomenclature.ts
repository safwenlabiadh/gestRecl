export type ClaimType = 'produit' | 'service';

export interface NomenclatureItem {
  secteur: string;
  sous: string[];
}

/**
 * produit => Médicaments / Dispositifs
 * service => Soins / Établissements
 */
export const NOMENCLATURE: Record<ClaimType, NomenclatureItem[]> = {
  produit: [
    {
      secteur: '1. Pharmacies & médicaments',
      sous: [
        'Rupture de stock / médicament introuvable',
        'Prix / surcoût / non affiché',
        'Erreur de dispensation (mauvais produit/dose)',
        'Pharmacie de garde / horaires',
        'Médicament suspect / non conforme',
      ],
    },
    {
      secteur: '2. Dispositifs médicaux',
      sous: [
        'Matériel diabète (bandelettes, capteurs, etc.)',
        'Oxygène / appareil respiratoire',
        'Prothèse / orthèse / aide à la mobilité',
        'Consommables / pansements',
        'Autre dispositif médical',
      ],
    },
    {
      secteur: '3. Vaccins & prévention',
      sous: [
        'Vaccin indisponible',
        'Rendez-vous vaccination',
        'Problème carnet / certificat',
        'Chaîne du froid (suspicion)',
      ],
    },
  ],

  service: [
    {
      secteur: '4. Urgences & transport sanitaire',
      sous: [
        'Urgences : attente / triage',
        'Refus / difficulté de prise en charge',
        'Ambulance / transport sanitaire',
        'Manque d’équipement / organisation',
      ],
    },
    {
      secteur: '5. Hôpital public',
      sous: [
        'Consultation / RDV (délai)',
        'Hospitalisation (lit/chambre)',
        'Hygiène / propreté',
        'Comportement / respect',
        'Administratif (dossier, admission, papiers)',
      ],
    },
    {
      secteur: '6. Centre de santé / dispensaire',
      sous: [
        'Horaires / fermeture',
        'Manque de personnel',
        'Vaccination / PMI',
        'Soins infirmiers',
        'Orientation / information',
      ],
    },
    {
      secteur: '7. Clinique privée',
      sous: [
        'Coûts / facturation / dépassement',
        'Transparence des prix',
        'Qualité de prise en charge',
        'RDV / annulation',
      ],
    },
    {
      secteur: '8. Cabinets médicaux (médecin/dentiste)',
      sous: ['RDV / attente', 'Prix / devis', 'Accueil / respect', 'Information au patient'],
    },
    {
      secteur: '9. Laboratoires & imagerie',
      sous: [
        'Laboratoire : délai / résultat',
        'Laboratoire : erreur / qualité',
        'Imagerie (radio/IRM/scanner) : délai',
        'Imagerie : coût / facturation',
      ],
    },
    {
      secteur: '10. CNAM & démarches',
      sous: [
        'CNAM : droits / carte / dossier',
        'CNAM : remboursement',
        'CNAM : prise en charge / accord préalable',
        'Attestation / document administratif',
      ],
    },
    {
      secteur: '11. Santé mentale & rééducation',
      sous: ['Psychiatrie / psychologie', 'Addictologie', 'Kinésithérapie / rééducation', 'Accessibilité (handicap)'],
    },
    {
      secteur: '12. Maternité & pédiatrie',
      sous: ['Suivi grossesse', 'Accouchement / maternité', 'Néonatologie / pédiatrie', 'Vaccins enfants'],
    },
  ],
};

/**
 * Suggestions for datalist based on sous-domaine (must match exactly).
 */
export const OPERATOR_SUGGESTIONS: Record<string, string[]> = {
  'Urgences : attente / triage': ['Service des urgences', 'Hôpital public', 'Clinique', 'SAMU / ambulance'],
  'Ambulance / transport sanitaire': ['SAMU / ambulance', 'Transport sanitaire privé', 'Hôpital / urgences'],
  'Rupture de stock / médicament introuvable': ['Pharmacie', 'Pharmacie de garde', 'Grossiste (si connu)'],
  'Erreur de dispensation (mauvais produit/dose)': ['Pharmacie', 'Pharmacien responsable'],
  'Prix / surcoût / non affiché': ['Pharmacie', 'Parapharmacie'],
  'CNAM : droits / carte / dossier': ['CNAM (agence)', 'Bureau CNAM', 'Service social (si applicable)'],
  'CNAM : remboursement': ['CNAM (agence)', 'Bureau remboursement'],
  'CNAM : prise en charge / accord préalable': ['CNAM (agence)', 'Service prise en charge'],
  'Laboratoire : délai / résultat': ['Laboratoire privé', 'Laboratoire hôpital'],
  'Imagerie (radio/IRM/scanner) : délai': ['Centre imagerie', 'Hôpital', 'Clinique'],
};

export function referenceMetaFor(sous: string): { label: string; placeholder: string } {
  const s = (sous || '').toLowerCase();
  if (s.includes('cnam') || s.includes('remboursement') || s.includes('prise en charge')) {
    return {
      label: 'Référence (N° assuré / dossier) (optionnel)',
      placeholder: 'Ex : N° assuré, N° dossier, référence CNAM…',
    };
  }
  if (s.includes('pharmacie') || s.includes('médicament') || s.includes('stock')) {
    return {
      label: 'Référence (ordonnance / ticket) (optionnel)',
      placeholder: 'Ex : N° ordonnance, ticket, référence produit…',
    };
  }
  if (s.includes('laboratoire') || s.includes('imagerie') || s.includes('irm') || s.includes('scanner')) {
    return {
      label: 'Référence (examen / dossier) (optionnel)',
      placeholder: 'Ex : N° examen, N° dossier, référence analyse…',
    };
  }
  if (s.includes('urgences') || s.includes('ambulance') || s.includes('transport')) {
    return {
      label: 'Référence (passage / dossier) (optionnel)',
      placeholder: 'Ex : N° dossier, date/heure, référence passage…',
    };
  }
  return { label: 'Référence (optionnel)', placeholder: 'Ex : N° dossier / ordonnance / ticket…' };
}

export interface CaseTemplateNature {
  id: string;
  label: string;
}
export interface ExtraField {
  id: string;
  label: string;
  type: 'text' | 'select' | 'date' | 'time';
  placeholder?: string;
  options?: string[];
}
export interface CaseTemplateDetails {
  operateurLabel?: string;
  operateurPlaceholder?: string;
  reference?: { label: string; placeholder: string };
  amountHint?: string;
  extraFields?: ExtraField[];
}
export interface CaseTemplate {
  natures: CaseTemplateNature[];
  details?: CaseTemplateDetails;
}

export const CASE_TEMPLATES: Record<string, CaseTemplate> = {
  'Rupture de stock / médicament introuvable': {
    natures: [
      { id: 'rupture', label: 'Rupture de stock' },
      { id: 'substitution', label: 'Refus/absence de substitution (générique)' },
      { id: 'garde', label: 'Pharmacie de garde indisponible' },
      { id: 'prix', label: 'Prix anormal / surcoût' },
      { id: 'orientation', label: 'Manque d’information / orientation' },
    ],
    details: {
      operateurLabel: 'Pharmacie / point de vente (si connu)',
      operateurPlaceholder: 'Ex : Pharmacie X, Pharmacie de garde Y…',
      reference: {
        label: 'Référence (ordonnance / code médicament) (optionnel)',
        placeholder: 'Ex : ordonnance, code, photo boîte…',
      },
      amountHint: 'Montant payé (si applicable).',
      extraFields: [
        { id: 'medName', label: 'Nom du médicament (optionnel)', type: 'text', placeholder: 'Ex : Doliprane 1000…' },
        { id: 'strength', label: 'Dosage / forme (optionnel)', type: 'text', placeholder: 'Ex : 500mg, sirop…' },
        {
          id: 'availability',
          label: 'Disponibilité constatée (optionnel)',
          type: 'select',
          options: ['— Choisir —', 'Introuvable', 'Disponible mais limité', 'Disponible ailleurs seulement'],
        },
      ],
    },
  },

  'Erreur de dispensation (mauvais produit/dose)': {
    natures: [
      { id: 'erreur_produit', label: 'Mauvais produit remis' },
      { id: 'erreur_dose', label: 'Mauvais dosage' },
      { id: 'notice', label: 'Notice / explications insuffisantes' },
      { id: 'risque', label: 'Risque pour le patient' },
    ],
    details: {
      operateurLabel: 'Pharmacie (si connue)',
      reference: { label: 'Référence (ticket / ordonnance) (optionnel)', placeholder: 'Ex : ticket, photo ordonnance…' },
      extraFields: [
        { id: 'medName', label: 'Médicament concerné (optionnel)', type: 'text', placeholder: 'Nom du médicament' },
        {
          id: 'incidentOutcome',
          label: 'Conséquence (optionnel)',
          type: 'select',
          options: ['— Choisir —', 'Aucune', 'Effet indésirable', 'Consultation nécessaire', 'Autre'],
        },
      ],
    },
  },

  'Urgences : attente / triage': {
    natures: [
      { id: 'attente', label: 'Attente excessive' },
      { id: 'triage', label: 'Problème de triage / priorisation' },
      { id: 'refus', label: 'Refus / renvoi' },
      { id: 'hygiene', label: 'Hygiène / propreté' },
      { id: 'comportement', label: 'Comportement / respect' },
      { id: 'securite', label: 'Risque sécurité (patient/violence)' },
    ],
    details: {
      operateurLabel: 'Hôpital / service d’urgences (si connu)',
      reference: { label: 'Référence (passage / dossier) (optionnel)', placeholder: 'Ex : date/heure, N° dossier…' },
      extraFields: [
        { id: 'arrivalTime', label: 'Heure d’arrivée (optionnel)', type: 'time' },
        {
          id: 'severity',
          label: 'Gravité perçue (optionnel)',
          type: 'select',
          options: ['— Choisir —', 'Non urgent', 'Urgent', 'Très urgent', 'Je ne sais pas'],
        },
        {
          id: 'ageGroup',
          label: 'Tranche d’âge (optionnel)',
          type: 'select',
          options: ['— Choisir —', 'Enfant', 'Adulte', 'Personne âgée'],
        },
      ],
    },
  },

  'Ambulance / transport sanitaire': {
    natures: [
      { id: 'delai', label: 'Retard important' },
      { id: 'indispo', label: 'Aucune ambulance disponible' },
      { id: 'cout', label: 'Coût / paiement demandé' },
      { id: 'qualite', label: 'Qualité / sécurité du transport' },
      { id: 'communication', label: 'Mauvaise communication / orientation' },
    ],
    details: {
      operateurLabel: 'Service (SAMU / transport) (si connu)',
      reference: { label: 'Référence (appel / dossier) (optionnel)', placeholder: 'Ex : heure appel, lieu, N°…' },
      extraFields: [
        { id: 'callTime', label: 'Heure de l’appel (optionnel)', type: 'time' },
        { id: 'pickup', label: 'Lieu de prise en charge (optionnel)', type: 'text', placeholder: 'Quartier, repère…' },
        { id: 'destination', label: 'Destination (optionnel)', type: 'text', placeholder: 'Hôpital X, clinique Y…' },
      ],
    },
  },

  'Hygiène / propreté': {
    natures: [
      { id: 'toilettes', label: 'Toilettes insalubres' },
      { id: 'chambre', label: 'Chambre / lit sale' },
      { id: 'dechets', label: 'Déchets / matériel non éliminé' },
      { id: 'infection', label: 'Risque infection' },
    ],
    details: {
      operateurLabel: 'Établissement / service (si connu)',
      extraFields: [
        { id: 'serviceName', label: 'Service / étage (optionnel)', type: 'text', placeholder: 'Ex : pédiatrie…' },
        {
          id: 'area',
          label: 'Zone concernée (optionnel)',
          type: 'select',
          options: ['— Choisir —', 'Salle d’attente', 'Chambre', 'Bloc', 'Couloir', 'Toilettes', 'Autre'],
        },
      ],
    },
  },

  'Laboratoire : erreur / qualité': {
    natures: [
      { id: 'resultat', label: 'Résultat incorrect / douteux' },
      { id: 'identite', label: 'Erreur d’identité / étiquetage' },
      { id: 'delai', label: 'Délai anormal' },
      { id: 'facturation', label: 'Facturation / prix' },
      { id: 'accueil', label: 'Accueil / organisation' },
    ],
    details: {
      operateurLabel: 'Laboratoire (si connu)',
      reference: { label: 'Référence (N° analyse) (optionnel)', placeholder: 'Ex : N° analyse, code, date…' },
      extraFields: [
        { id: 'testType', label: 'Type d’analyse (optionnel)', type: 'text', placeholder: 'Ex : NFS, PCR…' },
        { id: 'sampleDate', label: 'Date prélèvement (optionnel)', type: 'date' },
      ],
    },
  },

  'Imagerie (radio/IRM/scanner) : délai': {
    natures: [
      { id: 'rdv', label: 'RDV trop loin' },
      { id: 'annulation', label: 'Annulation / report' },
      { id: 'urgence', label: 'Urgence non prise en compte' },
      { id: 'cout', label: 'Coût / facturation' },
    ],
    details: {
      operateurLabel: 'Centre d’imagerie / hôpital (si connu)',
      reference: { label: 'Référence (N° RDV / dossier) (optionnel)', placeholder: 'Ex : N° RDV, date prévue…' },
      extraFields: [
        { id: 'exam', label: 'Examen (optionnel)', type: 'select', options: ['— Choisir —', 'Radio', 'IRM', 'Scanner', 'Écho', 'Autre'] },
        { id: 'requestedBy', label: 'Prescrit par (optionnel)', type: 'text', placeholder: 'Ex : Dr X, service Y…' },
      ],
    },
  },

  'CNAM : remboursement': {
    natures: [
      { id: 'retard', label: 'Retard de remboursement' },
      { id: 'refus', label: 'Refus / dossier rejeté' },
      { id: 'info', label: 'Manque d’information' },
      { id: 'paperasse', label: 'Document manquant / complexité' },
    ],
    details: {
      operateurLabel: 'Agence CNAM (si connue)',
      reference: { label: 'Référence (N° assuré / dossier) (optionnel)', placeholder: 'Ex : N° assuré, N° dossier…' },
      extraFields: [
        { id: 'submissionDate', label: 'Date dépôt dossier (optionnel)', type: 'date' },
        { id: 'agency', label: 'Agence / ville (optionnel)', type: 'text', placeholder: 'Ex : CNAM Tunis…' },
      ],
    },
  },

  __default__: {
    natures: [
      { id: 'attente_rdv', label: 'Attente / RDV' },
      { id: 'hygiene', label: 'Hygiène / infection' },
      { id: 'accueil', label: 'Accueil / comportement' },
      { id: 'qualite_soins', label: 'Qualité / sécurité' },
      { id: 'cout_facturation', label: 'Coûts / facturation' },
      { id: 'confidentialite', label: 'Confidentialité' },
      { id: 'accessibilite', label: 'Accessibilité' },
    ],
    details: {},
  },
};

export function getCaseTemplateForSousDomaine(sousDomaine: string): CaseTemplate {
  return CASE_TEMPLATES[sousDomaine] || CASE_TEMPLATES['__default__']!;
}