// src/app/core/services/i18n.service.ts
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal, computed } from '@angular/core';

export type Lang = 'fr' | 'en' | 'ar';

type Dict = Record<string, string>;
type Dictionaries = Record<Lang, Dict>;

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly doc = inject(DOCUMENT);

  private readonly KEY = 'sante_lang_v1';

  // ✅ Dictionaries
  private readonly DICT: Dictionaries = {
    fr: {
      // APP
      app_title: 'SANTÉ TN',
      all_tickets: 'Tous les tickets',
      new_ticket: 'Nouveau ticket',
      language: 'Langue',
      footer_label: 'Signalements',
      fr: 'Français',
      en: 'English',
      ar: 'العربية',

      // COMMON
      choose: '— Choisir —',
      clear: 'Effacer',
      refresh: 'Rafraîchir',
      loading: 'Chargement...',
      save: 'Enregistrer',
      cancel: 'Annuler',
      delete: 'Supprimer',
      edit: 'Modifier',
      back: 'Retour',
      confirm: 'Confirmer',
      error: 'Erreur',
      success: 'Succès',
      warning: 'Attention',
      info: 'Information',
      yes: 'Oui',
      no: 'Non',
      search: 'Rechercher',
      filter: 'Filtrer',
      actions: 'Actions',
      status: 'Statut',
      date: 'Date',
      time: 'Heure',
      details: 'Détails',
      close: 'Fermer',
      show: 'Afficher',
      hide: 'Masquer',
      copy: 'Copier',
      copied: 'Copié !',
      download: 'Télécharger',
      upload: 'Uploader',
      preview: 'Aperçu',
      next: 'Suivant',
      previous: 'Précédent',
      finish: 'Terminer',
      submit: 'Soumettre',
      reset: 'Réinitialiser',
      required: 'Requis',
      optional: 'Optionnel',

      // HOME PAGE
      'home.hero.title_ar': 'لإدارة التظلمات الصحية',
      'home.hero.title_fr': 'pour la gestion des réclamations',
      'home.hero.title_en': 'for Health Complaints Management',
      'home.hero.description': 'Votre plateforme de confiance pour soumettre et suivre les réclamations de santé en Tunisie. Nous visons la transparence et la rapidité dans le traitement de toutes les demandes et plaintes de santé.',
      'home.hero.start_free': 'Commencer gratuitement',
      'home.hero.login': 'Se connecter',
      'home.hero.card_hospital': 'Hôpital Universitaire',
      'home.hero.card_status': 'Réclamation traitée avec succès',
      
      // Stats
      'stats.processed': 'Réclamations traitées',
      'stats.satisfaction': 'Taux de satisfaction',
      'stats.response_time': 'Délai moyen',
      'stats.institutions': 'Établissements',
      
      // About
      'home.about.tag': 'À propos',
      'home.about.title': 'Pourquoi Tadamoun ?',
      'home.about.subtitle': 'Nous croyons que chaque citoyen a droit à des services de santé de qualité et à une voix audible',
      'home.about.mission.title': 'Notre mission',
      'home.about.mission.desc': 'Faciliter la soumission et le suivi des réclamations de santé et garantir leur traitement avec transparence et rapidité',
      'home.about.vision.title': 'Notre vision',
      'home.about.vision.desc': 'Créer un canal de communication efficace entre les citoyens et les établissements de santé en Tunisie',
      'home.about.values.title': 'Nos valeurs',
      'home.about.values.desc': 'Transparence, confidentialité, rapidité et crédibilité dans le traitement de toutes les réclamations',
      
      // Features
      'home.features.tag': 'Fonctionnalités',
      'home.features.title': 'Que vous offrons-nous ?',
      'home.features.subtitle': 'Des services intégrés pour gérer vos réclamations facilement',
      'features.submit.title': 'Soumission',
      'features.submit.desc': 'Soumettez vos réclamations en ligne facilement et en toute sécurité sans vous déplacer',
      'features.track.title': 'Suivi en temps réel',
      'features.track.desc': 'Suivez l\'état de votre réclamation étape par étape, de la soumission à la résolution',
      'features.fast.title': 'Traitement rapide',
      'features.fast.desc': 'Système intelligent pour classer et orienter les réclamations vers l\'autorité compétente',
      'features.secure.title': 'Confidentialité totale',
      'features.secure.desc': 'Toutes vos données sont cryptées et protégées selon les normes de sécurité les plus élevées',
      
      // How it works
      'home.how_it_works.tag': 'Fonctionnement',
      'home.how_it_works.title': 'Comment ça marche ?',
      'home.how_it_works.subtitle': 'Quatre étapes simples pour résoudre votre réclamation',
      'steps.create.title': 'Créer un compte',
      'steps.create.desc': 'Inscrivez-vous gratuitement avec votre adresse email',
      'steps.submit.title': 'Soumettre la réclamation',
      'steps.submit.desc': 'Remplissez le formulaire avec les détails précis de votre problème',
      'steps.track.title': 'Suivre le traitement',
      'steps.track.desc': 'Recevez des notifications et suivez l\'état de votre réclamation',
      'steps.resolve.title': 'Obtenir la solution',
      'steps.resolve.desc': 'Recevez la réponse de l\'autorité compétente et évaluez votre expérience',
      
      // Testimonials
      'home.testimonials.tag': 'Témoignages',
      'home.testimonials.title': 'Que disent-ils de nous ?',
      'home.testimonials.subtitle': 'Expériences réelles des utilisateurs de la plateforme',
      'testimonials.ahmed.name': 'Ahmed El Maliki',
      'testimonials.ahmed.role': 'Citoyen',
      'testimonials.ahmed.content': 'Plateforme excellente qui m\'a aidé à résoudre mon problème avec l\'hôpital en moins de 24 heures',
      'testimonials.fatma.name': 'Fatma El Souidi',
      'testimonials.fatma.role': 'Infirmière',
      'testimonials.fatma.content': 'Elle a facilité pour nous, en tant qu\'établissements de santé, le suivi et le traitement des réclamations des patients efficacement',
      'testimonials.mohamed.name': 'Mohamed El Abbassi',
      'testimonials.mohamed.role': 'Directeur d\'hôpital',
      'testimonials.mohamed.content': 'Système intégré pour améliorer la qualité des services de santé et la satisfaction des patients',
      
      // CTA
      'home.cta.title': 'Rejoignez des milliers de bénéficiaires',
      'home.cta.subtitle': 'Commencez dès aujourd\'hui votre parcours de résolution de vos réclamations de santé en toute simplicité et confiance',
      'home.cta.button': 'Créez votre compte gratuitement',

      // CLAIMS / LIST
      claims_title: 'Tous les tickets',
      claims_subtitle: 'Recherchez par numéro de suivi, catégorie, région, prestataire…',
      search_label: 'Recherche',
      search_placeholder: 'Ex : SANTE-20260129-0007, Hygiène, Tunis…',
      tickets: 'Tickets',
      no_tickets: 'Aucun ticket',
      no_tickets_text: 'Créez-en un via API POST (ou via l\'assistant plus tard).',
      select_ticket: 'Sélectionnez un ticket',
      select_ticket_text: 'Cliquez à gauche pour voir les détails.',
      sub_category: 'Sous-catégorie',
      provider: 'Prestataire',
      region: 'Région',
      incident_date: 'Date incident',
      description: 'Description',
      nature: 'Nature',
      attachments_meta: 'Pièces jointes',
      extra_details: 'Détails supplémentaires',
      ticket_number: 'Numéro de ticket',
      created_at: 'Créé le',
      updated_at: 'Mis à jour le',
      status_new: 'Nouveau',
      status_processing: 'En cours',
      status_resolved: 'Résolu',
      status_closed: 'Fermé',
      status_rejected: 'Rejeté',

      // NEW CLAIM
      new_title: 'Nouveau signalement',
      new_subtitle:
        'Formulaire guidé en 5 étapes. Les champs optionnels peuvent rester vides, mais plus vous détaillez, plus le signalement est utile.',
      save_draft: 'Enregistrer brouillon',
      delete_draft: 'Supprimer brouillon',
      step_of: 'Étape {cur} / {total}',

      step1_tab: '1. Contexte',
      step2_tab: '2. Problème',
      step3_tab: '3. Preuves',
      step4_tab: '4. Détails',
      step5_tab: '5. Vérifier',

      step1_title: 'Étape 1 — Contexte (Qui ? Où ? Quand ?)',
      identity_note_title: 'Important :',
      identity_note_text:
        'ces informations servent à limiter les faux signalements. Elles doivent être protégées (accès restreint).',

      full_name: 'Nom & prénom',
      full_name_ph: 'Ex : Mohamed H.',
      full_name_err: 'Nom & prénom requis (min 3 caractères).',

      cin: 'CIN',
      cin_ph: '8 chiffres',
      cin_err: 'CIN requis (8 chiffres).',

      role_help: 'Cela aide à comprendre si vous l\'avez vécu directement ou observé.',
      role_victim: 'Victime',
      role_witness: 'Témoin',
      role_relative: 'Proche',
      role_professional: 'Pro',
      role_other: 'Autre',

      frequency: 'Fréquence',
      freq_once: 'Une seule fois',
      freq_repeated: 'Répété',
      freq_ongoing: 'Toujours / en cours',
      freq_unknown: 'Je ne sais pas',

      type_products: '💊 Médicaments / Produits',
      type_services: '🏥 Soins / Services',

      domain: 'Domaine',
      domain_err: 'Choisissez un domaine.',
      sub_domain: 'Sous-domaine',
      sub_domain_err: 'Choisissez un sous-domaine.',

      provider_required: 'Prestataire / structure',
      provider_ph: 'Ex : Pharmacie X, Hôpital Y, Clinique…',
      provider_err: 'Prestataire requis.',

      date_required: 'Date de l’incident',
      date_err: 'Date requise.',
      date_hint: 'Si date inconnue : mettez une date approximative.',
      time_optional: 'Heure (optionnel)',
      time_hint: 'Utile pour les incidents en pharmacie / urgence.',

      region_optional: 'Ville / Région (optionnel)',
      region_ph: 'Choisir ou taper…',

      object_label_prod: 'Produit / médicament concerné (optionnel)',
      object_label_serv: 'Service / acte concerné (optionnel)',
      object_ph_prod: 'Ex : Antibiotique, Doliprane 1g…',
      object_ph_serv: 'Ex : consultation, urgence, analyse…',
      object_hint_prod: 'Si possible : nom commercial + dosage.',
      object_hint_serv: 'Si possible : service (urgence, radio, labo…).',

      address_optional: 'Adresse (optionnel)',
      address_ph: 'Ville, rue…',

      product_details_optional: 'Détails produit (optionnel)',
      product_details_ph: 'Ex : 1g, sirop, 2 boîtes, lot si connu…',
      product_details_hint: 'Dosage, forme, quantité, lot…',

      service_dept_optional: 'Service / département (optionnel)',
      service_dept_ph: 'Ex : Urgences, Accueil, Radiologie, Laboratoire…',
      service_dept_hint: 'Aide à identifier la zone concernée.',

      desc_ph:
        'Décrivez: ce que vous avez demandé, ce qui a été répondu, ce que vous avez observé…',
      desc_minmax: 'Min 15 caractères • Max 800',
      desc_err: 'Description requise (min 15 caractères).',
      desc_tip:
        'Astuce : restez factuel (quoi, quand, où, qui). Évitez les informations médicales privées.',

      step2_title: 'Étape 2 — Problème (nature, gravité)',
      issue_category: 'Catégorie du problème (recommandé)',
      issue_hint: 'Ex : “Produit manquant”, “Attente excessive”, “Prix abusif”…',
      severity: 'Niveau de gravité',
      sev_low: 'Faible',
      sev_normal: 'Normal',
      sev_high: 'Élevé',
      sev_critical: 'Critique',
      urgent_label: 'Urgent (danger / risque immédiat)',
      other_optional: 'Autre (optionnel)',
      other_ph: 'Ex : discrimination, manque d’information…',
      unsure_note: 'Si vous n’êtes pas sûr, vous pouvez laisser vide.',

      step3_title: 'Étape 3 — Preuves (optionnel)',
      evidence_type: 'Type de preuves (optionnel)',
      evidence_hint: 'Vous pouvez cocher même si vous n’ajoutez pas de fichier.',
      files_meta_only: 'Fichiers',
      files_hint: 'Jusqu’à 10 fichiers (image, vidéo, audio, document).',
      remove: 'Retirer',
      no_file: 'Aucun fichier ajouté.',
      witness_optional: 'Témoin (optionnel)',
      witness_ph: 'Nom/Contact témoin (si accepté)…',
      witness_hint: 'Ne mettez pas d’infos sensibles sans consentement.',
      amount_optional: 'Montant (TND) (optionnel)',
      amount_ph: 'Ex : 25.000',
      privacy_note: 'Masquez les infos sensibles si possible (nom, adresse, etc.).',

      step4_title: 'Étape 4 — Détails (certains requis)',
      where_happened: 'Où cela s’est passé ?',
      channel_on_site: 'Sur place',
      channel_online: 'En ligne (site / application)',
      channel_phone: 'Par téléphone',
      channel_other: 'Autre',

      contact_required: 'Votre contact',
      contact_ph: 'Téléphone ou email',
      contact_err: 'Contact requis (téléphone ou email).',

      steps_taken_optional: 'Démarches déjà faites (optionnel)',
      steps_taken_ph: 'Ex : parlé au responsable, appelé, envoyé un email…',

      impact_optional: 'Impact / conséquences (optionnel)',
      impact_ph: 'Ex : traitement retardé, douleur, perte d’argent…',

      wanted_optional: 'Résolution souhaitée (optionnel)',
      wanted_ph: 'Ex : remboursement, explication, disponibilité du médicament…',

      auto_details_title: 'Détails auto (selon le sous-domaine)',
      precision_note:
        'Plus vous êtes précis (date, lieu, prestataire), plus le traitement est facile.',
      yes_no: 'Oui / Non',

      step5_title: 'Étape 5 — Vérifier avant envoi',
      summary_name: 'Nom',
      summary_cin: 'CIN',
      summary_type: 'Type',
      summary_domain: 'Domaine',
      summary_subdomain: 'Sous-domaine',
      summary_provider: 'Prestataire',
      summary_date: 'Date',
      summary_contact: 'Contact',
      summary_nature: 'Nature',
      summary_description: 'Description',

      declaration_text:
        "Je déclare sur l’honneur que ces informations sont exactes. Je comprends que les faux signalements peuvent entraîner des sanctions.",
      declaration_err: 'Vous devez accepter la déclaration pour envoyer.',
      send: 'Envoyer',
      after_send_note: 'Après envoi, un numéro de suivi sera créé.',

      prev: '← Précédent',
      // next: 'Suivant →',

      // AUTH
      login_title: 'Connexion',
      login_subtitle: 'Connectez-vous pour accéder à vos tickets.',
      signup_title: 'Créer un compte',
      signup_subtitle: 'Créez un compte pour envoyer et suivre vos tickets.',

      email: 'Email',
      email_ph: 'nom@email.com',
      email_err: 'Email valide requis.',

      password: 'Mot de passe',
      password_ph: '••••••••',
      password_err: 'Mot de passe : minimum 6 caractères.',

      confirm_password: 'Confirmer le mot de passe',
      confirm_password_ph: '••••••••',
      password_mismatch: 'Les mots de passe ne correspondent pas.',

      phone: 'Téléphone',
      phone_ph: '+21612345678',
      phone_err: 'Téléphone requis.',

      birthday: 'Date de naissance',
      birthday_err: 'Date de naissance requise.',

      address: 'Adresse',
      address_err: 'Adresse requise (min 3 caractères).',

      signup_btn: 'Créer un compte',
      login_btn: 'Se connecter',

      have_account: 'Vous avez déjà un compte ?',
      no_account: 'Pas de compte ?',
      login_failed: 'Échec de connexion. Vérifiez email / mot de passe.',
      signup_failed: 'Échec de création du compte. Réessayez.',

      verify_title: 'Vérification du compte',
      verify_subtitle: 'Entrez le code envoyé par email.',
      verification_code: 'Code de vérification',
      verification_code_ph: '6 chiffres',
      verification_code_err: 'Code requis (6 chiffres).',
      verify_btn: 'Vérifier',
      resend_code: 'Renvoyer le code',
      code_sent: 'Code renvoyé. Vérifiez votre boîte mail.',
      resend_failed: 'Échec de l’envoi du code.',
      verify_failed: 'Échec de la vérification.',
      back_to_login: 'Retour à la connexion',

      // PROFILE
      profile_title: 'Mon profil',
      profile_subtitle:
        'Consultez toutes vos informations. Modification autorisée seulement: Adresse, Téléphone, Région, Mot de passe.',
      profile_readonly: 'Informations (lecture)',
      profile_edit: 'Modifier (Autorisé)',
      profile_change_password: 'Changer le mot de passe',
      profile_change_password_btn: 'Changer mot de passe',
      profile_save: 'Enregistrer',

      profile_full_name: 'Nom complet',
      profile_birthdate: 'Date de naissance',
      profile_role: 'Rôle',
      profile_verification: 'Vérification',
      profile_verified: 'Vérifié',
      profile_not_verified: 'Non vérifié',

      profile_admin_regions: 'Admin regions',
      profile_current_address: 'Adresse actuelle',
      profile_current_phone: 'Téléphone actuel',
      profile_current_region: 'Région actuelle',

      profile_phone_label: 'Téléphone (8 chiffres)',
      profile_phone_ph: 'Ex: 22123456',
      profile_phone_err: 'Téléphone invalide (8 chiffres).',

      profile_region_label: 'Région',
      profile_region_err: 'Région requise.',

      profile_address_label: 'Adresse',
      profile_address_ph: 'Votre adresse…',
      profile_address_err: 'Adresse requise (min 3 caractères).',

      profile_loading: 'Chargement…',
      profile_no_user: 'Aucune donnée utilisateur.',
      profile_updated: 'Profil mis à jour ✅',
      profile_pwd_changed: 'Mot de passe changé ✅',

      profile_current_password: 'Mot de passe actuel',
      profile_new_password: 'Nouveau mot de passe (min 6)',
      profile_confirm_password: 'Confirmer',

      profile_load_failed: 'Impossible de charger le profil.',
      profile_update_failed: 'Échec de mise à jour du profil.',
      profile_pwd_change_failed: 'Échec du changement de mot de passe.',

      // VALIDATION
      validation_required: 'Ce champ est requis',
      validation_minlength: 'Doit contenir au moins {min} caractères',
      validation_maxlength: 'Ne doit pas dépasser {max} caractères',
      validation_email: 'Doit être un email valide',
      validation_pattern: 'Format invalide',
      validation_match: 'Les champs ne correspondent pas',
      validation_phone: 'Numéro de téléphone invalide',
      validation_cin: 'CIN doit contenir 8 chiffres',
    },

    en: {
      // APP
      app_title: 'SANTÉ TN',
      all_tickets: 'All tickets',
      new_ticket: 'New ticket',
      language: 'Language',
      footer_label: 'Reports',
      fr: 'French',
      en: 'English',
      ar: 'Arabic',

      // COMMON
      choose: '— Choose —',
      clear: 'Clear',
      refresh: 'Refresh',
      loading: 'Loading...',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      back: 'Back',
      confirm: 'Confirm',
      error: 'Error',
      success: 'Success',
      warning: 'Warning',
      info: 'Information',
      yes: 'Yes',
      no: 'No',
      search: 'Search',
      filter: 'Filter',
      actions: 'Actions',
      status: 'Status',
      date: 'Date',
      time: 'Time',
      details: 'Details',
      close: 'Close',
      show: 'Show',
      hide: 'Hide',
      copy: 'Copy',
      copied: 'Copied!',
      download: 'Download',
      upload: 'Upload',
      preview: 'Preview',
      next: 'Next',
      previous: 'Previous',
      finish: 'Finish',
      submit: 'Submit',
      reset: 'Reset',
      required: 'Required',
      optional: 'Optional',

      // HOME PAGE
      'home.hero.title_ar': 'لإدارة التظلمات الصحية',
      'home.hero.title_fr': 'pour la gestion des réclamations',
      'home.hero.title_en': 'for Health Complaints Management',
      'home.hero.description': 'Your trusted platform to submit and track health complaints in Tunisia. We aim for transparency and speed in processing all health inquiries and complaints.',
      'home.hero.start_free': 'Start for free',
      'home.hero.login': 'Login',
      'home.hero.card_hospital': 'University Hospital',
      'home.hero.card_status': 'Complaint successfully processed',
      
      // Stats
      'stats.processed': 'Complaints processed',
      'stats.satisfaction': 'Satisfaction rate',
      'stats.response_time': 'Average time',
      'stats.institutions': 'Institutions',
      
      // About
      'home.about.tag': 'About',
      'home.about.title': 'Why Tadamoun?',
      'home.about.subtitle': 'We believe that every citizen has the right to quality health services and an audible voice',
      'home.about.mission.title': 'Our mission',
      'home.about.mission.desc': 'Facilitate the submission and monitoring of health complaints and ensure their processing with transparency and speed',
      'home.about.vision.title': 'Our vision',
      'home.about.vision.desc': 'Create an effective communication channel between citizens and health institutions in Tunisia',
      'home.about.values.title': 'Our values',
      'home.about.values.desc': 'Transparency, confidentiality, speed, and credibility in processing all complaints',
      
      // Features
      'home.features.tag': 'Features',
      'home.features.title': 'What do we offer?',
      'home.features.subtitle': 'Integrated services to manage your complaints easily',
      'features.submit.title': 'Submission',
      'features.submit.desc': 'Submit your complaints online easily and securely without traveling',
      'features.track.title': 'Real-time tracking',
      'features.track.desc': 'Track the status of your complaint step by step from submission to resolution',
      'features.fast.title': 'Fast processing',
      'features.fast.desc': 'Smart system to classify and direct complaints to the competent authority',
      'features.secure.title': 'Total confidentiality',
      'features.secure.desc': 'All your data is encrypted and protected by the highest security standards',
      
      // How it works
      'home.how_it_works.tag': 'How it works',
      'home.how_it_works.title': 'How does the platform work?',
      'home.how_it_works.subtitle': 'Four simple steps to resolve your complaint',
      'steps.create.title': 'Create account',
      'steps.create.desc': 'Register for free with your email address',
      'steps.submit.title': 'Submit complaint',
      'steps.submit.desc': 'Fill out the form with precise details of your problem',
      'steps.track.title': 'Track processing',
      'steps.track.desc': 'Receive notifications and track the status of your complaint',
      'steps.resolve.title': 'Get solution',
      'steps.resolve.desc': 'Receive the response from the competent authority and evaluate your experience',
      
      // Testimonials
      'home.testimonials.tag': 'Testimonials',
      'home.testimonials.title': 'What do they say about us?',
      'home.testimonials.subtitle': 'Real experiences from platform users',
      'testimonials.ahmed.name': 'Ahmed El Maliki',
      'testimonials.ahmed.role': 'Citizen',
      'testimonials.ahmed.content': 'Excellent platform that helped me solve my problem with the hospital in less than 24 hours',
      'testimonials.fatma.name': 'Fatma El Souidi',
      'testimonials.fatma.role': 'Nurse',
      'testimonials.fatma.content': 'It made it easier for us as health institutions to monitor and process patient complaints efficiently',
      'testimonials.mohamed.name': 'Mohamed El Abbassi',
      'testimonials.mohamed.role': 'Hospital Director',
      'testimonials.mohamed.content': 'Integrated system to improve the quality of health services and patient satisfaction',
      
      // CTA
      'home.cta.title': 'Join thousands of beneficiaries',
      'home.cta.subtitle': 'Start your journey to resolve your health complaints today with ease and confidence',
      'home.cta.button': 'Create your free account',

      // CLAIMS / LIST
      claims_title: 'All tickets',
      claims_subtitle: 'Search by tracking number, category, region, provider…',
      search_label: 'Search',
      search_placeholder: 'Ex: SANTE-20260129-0007, Hygiene, Tunis…',
      tickets: 'Tickets',
      no_tickets: 'No tickets',
      no_tickets_text: 'Create one via API POST (or later via wizard).',
      select_ticket: 'Select a ticket',
      select_ticket_text: 'Click one on the left to view details.',
      sub_category: 'Sub-category',
      provider: 'Provider',
      region: 'Region',
      incident_date: 'Incident date',
      description: 'Description',
      nature: 'Nature',
      attachments_meta: 'Attachments',
      extra_details: 'Extra details',
      ticket_number: 'Ticket number',
      created_at: 'Created at',
      updated_at: 'Updated at',
      status_new: 'New',
      status_processing: 'Processing',
      status_resolved: 'Resolved',
      status_closed: 'Closed',
      status_rejected: 'Rejected',

      // NEW CLAIM
      new_title: 'New ticket',
      new_subtitle:
        'Guided form in 5 steps. Optional fields may be left empty, but more details make the report more useful.',
      save_draft: 'Save draft',
      delete_draft: 'Delete draft',
      step_of: 'Step {cur} / {total}',

      step1_tab: '1. Context',
      step2_tab: '2. Problem',
      step3_tab: '3. Evidence',
      step4_tab: '4. Details',
      step5_tab: '5. Review',

      step1_title: 'Step 1 — Context (Who? Where? When?)',
      identity_note_title: 'Important:',
      identity_note_text:
        'these fields reduce false reports. They must be protected (restricted access).',

      full_name: 'Full name',
      full_name_ph: 'Ex: Mohamed H.',
      full_name_err: 'Full name required (min 3 characters).',

      cin: 'National ID',
      cin_ph: '8 digits',
      cin_err: 'ID required (8 digits).',

      role_help: 'Helps us understand whether you experienced it or witnessed it.',
      role_victim: 'Victim',
      role_witness: 'Witness',
      role_relative: 'Relative',
      role_professional: 'Pro',
      role_other: 'Other',

      frequency: 'Frequency',
      freq_once: 'Once',
      freq_repeated: 'Repeated',
      freq_ongoing: 'Ongoing',
      freq_unknown: "I don't know",

      type_products: '💊 Medicines / Products',
      type_services: '🏥 Care / Services',

      domain: 'Domain',
      domain_err: 'Please choose a domain.',
      sub_domain: 'Sub-domain',
      sub_domain_err: 'Please choose a sub-domain.',

      provider_required: 'Provider / facility',
      provider_ph: 'Ex: Pharmacy X, Hospital Y, Clinic…',
      provider_err: 'Provider is required.',

      date_required: 'Incident date',
      date_err: 'Date is required.',
      date_hint: 'If unknown: use an approximate date.',
      time_optional: 'Time (optional)',
      time_hint: 'Helpful for pharmacy / ER incidents.',

      region_optional: 'City / Region (optional)',
      region_ph: 'Choose or type…',

      object_label_prod: 'Product / medicine (optional)',
      object_label_serv: 'Service / act (optional)',
      object_ph_prod: 'Ex: Antibiotic, Doliprane 1g…',
      object_ph_serv: 'Ex: consultation, ER, lab…',
      object_hint_prod: 'If possible: brand + dosage.',
      object_hint_serv: 'If possible: service (ER, radiology, lab…).',

      address_optional: 'Address (optional)',
      address_ph: 'City, street...',

      product_details_optional: 'Product details (optional)',
      product_details_ph: 'Ex: 1g, syrup, 2 boxes, batch if known…',
      product_details_hint: 'Dosage, form, quantity, batch…',

      service_dept_optional: 'Department (optional)',
      service_dept_ph: 'Ex: ER, Reception, Radiology, Lab…',
      service_dept_hint: 'Helps identify the area.',

      desc_ph:
        'Describe: what you asked, what was answered, what you observed…',
      desc_minmax: 'Min 15 characters • Max 800',
      desc_err: 'Description required (min 15 characters).',
      desc_tip:
        'Tip: be factual (what/when/where/who). Avoid private medical info.',

      step2_title: 'Step 2 — Problem (type, severity)',
      issue_category: 'Issue category (recommended)',
      issue_hint: 'Ex: “Missing product”, “Long wait”, “Overpricing”…',
      severity: 'Severity',
      sev_low: 'Low',
      sev_normal: 'Normal',
      sev_high: 'High',
      sev_critical: 'Critical',
      urgent_label: 'Urgent (immediate danger / risk)',
      other_optional: 'Other (optional)',
      other_ph: 'Ex: discrimination, lack of information…',
      unsure_note: 'If you’re not sure, you can leave it empty.',

      step3_title: 'Step 3 — Evidence (optional)',
      evidence_type: 'Evidence types (optional)',
      evidence_hint: 'You can check even without uploading files.',
      files_meta_only: 'Files',
      files_hint: 'Up to 10 files (image, video, audio, document).',
      remove: 'Remove',
      no_file: 'No files added.',
      witness_optional: 'Witness (optional)',
      witness_ph: 'Witness name/contact (if accepted)…',
      witness_hint: 'Do not share sensitive info without consent.',
      amount_optional: 'Amount (TND) (optional)',
      amount_ph: 'Ex: 25.000',
      privacy_note: 'Mask sensitive info if possible (name, address, etc.).',

      step4_title: 'Step 4 — Details (some required)',
      where_happened: 'Where did it happen?',
      channel_on_site: 'On site',
      channel_online: 'Online (website / app)',
      channel_phone: 'By phone',
      channel_other: 'Other',

      contact_required: 'Your contact',
      contact_ph: 'Phone or email',
      contact_err: 'Contact required (phone or email).',

      steps_taken_optional: 'Steps already taken (optional)',
      steps_taken_ph: 'Ex: talked to manager, called, sent an email…',

      impact_optional: 'Impact / consequences (optional)',
      impact_ph: 'Ex: delayed treatment, pain, money loss…',

      wanted_optional: 'Desired resolution (optional)',
      wanted_ph: 'Ex: refund, explanation, medicine availability…',

      auto_details_title: 'Auto details (depends on sub-domain)',
      precision_note:
        'The more precise (date, location, provider), the easier processing.',
      yes_no: 'Yes / No',

      step5_title: 'Step 5 — Review before sending',
      summary_name: 'Name',
      summary_cin: 'ID',
      summary_type: 'Type',
      summary_domain: 'Domain',
      summary_subdomain: 'Sub-domain',
      summary_provider: 'Provider',
      summary_date: 'Date',
      summary_contact: 'Contact',
      summary_nature: 'Nature',
      summary_description: 'Description',

      declaration_text:
        'I declare that this information is accurate. I understand false reports may lead to sanctions.',
      declaration_err: 'You must accept the declaration to send.',
      send: 'Send',
      after_send_note: 'After sending, a tracking number will be created.',

      prev: '← Previous',
      // next: 'Next →',

      // AUTH
      login_title: 'Login',
      login_subtitle: 'Sign in to access your tickets.',
      signup_title: 'Sign up',
      signup_subtitle: 'Create an account to submit and track tickets.',

      email: 'Email',
      email_ph: 'name@email.com',
      email_err: 'Valid email required.',

      password: 'Password',
      password_ph: '••••••••',
      password_err: 'Password must be at least 6 characters.',

      confirm_password: 'Confirm password',
      confirm_password_ph: '••••••••',
      password_mismatch: 'Passwords do not match.',

      phone: 'Phone',
      phone_ph: '+21612345678',
      phone_err: 'Phone number is required.',

      birthday: 'Birthday',
      birthday_err: 'Birthday is required.',

      address: 'Address',
      address_err: 'Address is required (min 3 characters).',

      signup_btn: 'Sign up',
      login_btn: 'Login',

      have_account: 'Already have an account?',
      no_account: 'No account?',
      login_failed: 'Login failed. Check email / password.',
      signup_failed: 'Sign up failed. Please try again.',

      verify_title: 'Verify account',
      verify_subtitle: 'Enter the code sent to your email.',
      verification_code: 'Verification code',
      verification_code_ph: '6 digits',
      verification_code_err: 'Code required (6 digits).',
      verify_btn: 'Verify',
      resend_code: 'Resend code',
      code_sent: 'Code sent again. Check your email.',
      resend_failed: 'Failed to resend code.',
      verify_failed: 'Verification failed.',
      back_to_login: 'Back to login',

      // PROFILE
      profile_title: 'My profile',
      profile_subtitle:
        'View all your information. You can only edit: Address, Phone, Region, Password.',
      profile_readonly: 'Information (read-only)',
      profile_edit: 'Edit (Allowed)',
      profile_change_password: 'Change password',
      profile_change_password_btn: 'Change password',
      profile_save: 'Save',

      profile_full_name: 'Full name',
      profile_birthdate: 'Birth date',
      profile_role: 'Role',
      profile_verification: 'Verification',
      profile_verified: 'Verified',
      profile_not_verified: 'Not verified',

      profile_admin_regions: 'Admin regions',
      profile_current_address: 'Current address',
      profile_current_phone: 'Current phone',
      profile_current_region: 'Current region',

      profile_phone_label: 'Phone (8 digits)',
      profile_phone_ph: 'Ex: 22123456',
      profile_phone_err: 'Invalid phone (8 digits).',

      profile_region_label: 'Region',
      profile_region_err: 'Region is required.',

      profile_address_label: 'Address',
      profile_address_ph: 'Your address…',
      profile_address_err: 'Address is required (min 3 chars).',

      profile_loading: 'Loading…',
      profile_no_user: 'No user data.',
      profile_updated: 'Profile updated ✅',
      profile_pwd_changed: 'Password changed ✅',

      profile_current_password: 'Current password',
      profile_new_password: 'New password (min 6)',
      profile_confirm_password: 'Confirm',

      profile_load_failed: 'Failed to load profile.',
      profile_update_failed: 'Failed to update profile.',
      profile_pwd_change_failed: 'Failed to change password.',

      // VALIDATION
      validation_required: 'This field is required',
      validation_minlength: 'Must be at least {min} characters',
      validation_maxlength: 'Must not exceed {max} characters',
      validation_email: 'Must be a valid email',
      validation_pattern: 'Invalid format',
      validation_match: 'Fields do not match',
      validation_phone: 'Invalid phone number',
      validation_cin: 'CIN must be 8 digits',
    },

    ar: {
      // APP
      app_title: 'صحة تونس',
      all_tickets: 'كل التذاكر',
      new_ticket: 'تذكرة جديدة',
      language: 'اللغة',
      footer_label: 'تبليغات',
      fr: 'الفرنسية',
      en: 'الإنجليزية',
      ar: 'العربية',

      // COMMON
      choose: '— اختر —',
      clear: 'مسح',
      refresh: 'تحديث',
      loading: 'جارٍ التحميل...',
      save: 'حفظ',
      cancel: 'إلغاء',
      delete: 'حذف',
      edit: 'تعديل',
      back: 'رجوع',
      confirm: 'تأكيد',
      error: 'خطأ',
      success: 'تم بنجاح',
      warning: 'تحذير',
      info: 'معلومات',
      yes: 'نعم',
      no: 'لا',
      search: 'بحث',
      filter: 'تصفية',
      actions: 'إجراءات',
      status: 'الحالة',
      date: 'التاريخ',
      time: 'الوقت',
      details: 'التفاصيل',
      close: 'إغلاق',
      show: 'عرض',
      hide: 'إخفاء',
      copy: 'نسخ',
      copied: 'تم النسخ!',
      download: 'تحميل',
      upload: 'رفع',
      preview: 'معاينة',
      next: 'التالي',
      previous: 'السابق',
      finish: 'إنهاء',
      submit: 'إرسال',
      reset: 'إعادة تعيين',
      required: 'إجباري',
      optional: 'اختياري',

      // HOME PAGE
      'home.hero.title_ar': 'لإدارة التظلمات الصحية',
      'home.hero.title_fr': 'pour la gestion des réclamations',
      'home.hero.title_en': 'for Health Complaints Management',
      'home.hero.description': 'منصتك الموثوقة لتقديم ومتابعة التظلمات الصحية في تونس. نسعى لتحقيق الشفافية والسرعة في معالجة جميع الاستفسارات والشكاوى الصحية.',
      'home.hero.start_free': 'ابدأ الآن مجاناً',
      'home.hero.login': 'تسجيل الدخول',
      'home.hero.card_hospital': 'مستشفى الجامعي',
      'home.hero.card_status': 'تمت معالجة التظلم بنجاح',
      
      // Stats
      'stats.processed': 'تظلم تمت معالجته',
      'stats.satisfaction': 'نسبة الرضا',
      'stats.response_time': 'متوسط وقت المعالجة',
      'stats.institutions': 'مؤسسة صحية',
      
      // About
      'home.about.tag': 'من نحن',
      'home.about.title': 'لماذا منصة تضامن؟',
      'home.about.subtitle': 'نؤمن بأن كل مواطن له الحق في خدمات صحية متميزة وصوت مسموع',
      'home.about.mission.title': 'مهمتنا',
      'home.about.mission.desc': 'تسهيل تقديم ومتابعة التظلمات الصحية وضمان معالجتها بشفافية وسرعة',
      'home.about.vision.title': 'رؤيتنا',
      'home.about.vision.desc': 'خلق قناة تواصل فعالة بين المواطنين والمؤسسات الصحية في تونس',
      'home.about.values.title': 'قيمنا',
      'home.about.values.desc': 'الشفافية، السرية، السرعة، والمصداقية في معالجة جميع التظلمات',
      
      // Features
      'home.features.tag': 'مميزاتنا',
      'home.features.title': 'ماذا نقدم لك؟',
      'home.features.subtitle': 'خدمات متكاملة لإدارة تظلماتك بكل يسر',
      'features.submit.title': 'تقديم التظلمات',
      'features.submit.desc': 'قدم تظلماتك إلكترونياً بسهولة وأمان دون الحاجة للتنقل',
      'features.track.title': 'متابعة فورية',
      'features.track.desc': 'تتبع حالة تظلمك خطوة بخطوة من التقديم حتى الحل',
      'features.fast.title': 'معالجة سريعة',
      'features.fast.desc': 'نظام ذكي لتصنيف وتوجيه التظلمات للجهة المختصة',
      'features.secure.title': 'سرية تامة',
      'features.secure.desc': 'جميع بياناتك مشفرة ومحمية بأعلى معايير الأمان',
      
      // How it works
      'home.how_it_works.tag': 'طريقة العمل',
      'home.how_it_works.title': 'كيف تعمل المنصة؟',
      'home.how_it_works.subtitle': 'أربع خطوات بسيطة لحل تظلمك',
      'steps.create.title': 'إنشاء حساب',
      'steps.create.desc': 'سجل مجاناً باستخدام بريدك الإلكتروني',
      'steps.submit.title': 'تقديم التظلم',
      'steps.submit.desc': 'املأ النموذج بتفاصيل دقيقة عن مشكلتك',
      'steps.track.title': 'متابعة المعالجة',
      'steps.track.desc': 'استلم الإشعارات وتابع حالة تظلمك',
      'steps.resolve.title': 'الحصول على الحل',
      'steps.resolve.desc': 'استلم رد الجهة المختصة وقيم التجربة',
      
      // Testimonials
      'home.testimonials.tag': 'آراء المستخدمين',
      'home.testimonials.title': 'ماذا يقولون عنا؟',
      'home.testimonials.subtitle': 'تجارب حقيقية من مستخدمي المنصة',
      'testimonials.ahmed.name': 'أحمد المالكي',
      'testimonials.ahmed.role': 'مواطن',
      'testimonials.ahmed.content': 'منصة رائعة ساعدتني في حل مشكلتي مع المستشفى في أقل من 24 ساعة',
      'testimonials.fatma.name': 'فاطمة السويدي',
      'testimonials.fatma.role': 'ممرضة',
      'testimonials.fatma.content': 'سهلت علينا كمؤسسات صحية متابعة ومعالجة تظلمات المرضى بكفاءة',
      'testimonials.mohamed.name': 'محمد العباسي',
      'testimonials.mohamed.role': 'مدير مستشفى',
      'testimonials.mohamed.content': 'نظام متكامل لتحسين جودة الخدمات الصحية ورضا المرضى',
      
      // CTA
      'home.cta.title': 'انضم إلى آلاف المستفيدين',
      'home.cta.subtitle': 'ابدأ رحلة حل تظلماتك الصحية اليوم بكل سهولة وثقة',
      'home.cta.button': 'أنشئ حسابك مجاناً',

      // CLAIMS / LIST
      claims_title: 'كل التذاكر',
      claims_subtitle: 'ابحث برقم التتبع أو الفئة أو الجهة أو المزود…',
      search_label: 'بحث',
      search_placeholder: 'مثال: SANTE-20260129-0007، نظافة، تونس…',
      tickets: 'التذاكر',
      no_tickets: 'لا توجد تذاكر',
      no_tickets_text: 'يمكنك إنشاء تذكرة عبر API POST (أو لاحقًا عبر المعالج).',
      select_ticket: 'اختر تذكرة',
      select_ticket_text: 'اضغط على تذكرة في اليسار لعرض التفاصيل.',
      sub_category: 'الفئة الفرعية',
      provider: 'المزود',
      region: 'الجهة',
      incident_date: 'تاريخ الحادثة',
      description: 'الوصف',
      nature: 'الطبيعة',
      attachments_meta: 'مرفقات',
      extra_details: 'تفاصيل إضافية',
      ticket_number: 'رقم التذكرة',
      created_at: 'تاريخ الإنشاء',
      updated_at: 'آخر تحديث',
      status_new: 'جديد',
      status_processing: 'قيد المعالجة',
      status_resolved: 'تم الحل',
      status_closed: 'مغلق',
      status_rejected: 'مرفوض',

      // NEW CLAIM
      new_title: 'تذكرة جديدة',
      new_subtitle:
        'نموذج موجه من 5 خطوات. يمكنك ترك الحقول الاختيارية فارغة، لكن كلما زادت التفاصيل كان البلاغ أفضل.',
      save_draft: 'حفظ مسودة',
      delete_draft: 'حذف المسودة',
      step_of: 'الخطوة {cur} / {total}',

      step1_tab: '1. السياق',
      step2_tab: '2. المشكلة',
      step3_tab: '3. الأدلة',
      step4_tab: '4. التفاصيل',
      step5_tab: '5. المراجعة',

      step1_title: 'الخطوة 1 — السياق (من؟ أين؟ متى؟)',
      identity_note_title: 'مهم:',
      identity_note_text:
        'هذه المعلومات لتقليل البلاغات الكاذبة ويجب حمايتها (وصول محدود).',

      full_name: 'الاسم واللقب',
      full_name_ph: 'مثال: محمد هـ',
      full_name_err: 'الاسم مطلوب (3 أحرف على الأقل).',

      cin: 'رقم التعريف',
      cin_ph: '8 أرقام',
      cin_err: 'الرقم مطلوب (8 أرقام).',

      role_help: 'يساعد على فهم هل عشت الحادثة أو شاهدتها.',
      role_victim: 'ضحية',
      role_witness: 'شاهد',
      role_relative: 'قريب',
      role_professional: 'مهني',
      role_other: 'أخرى',

      frequency: 'التكرار',
      freq_once: 'مرة واحدة',
      freq_repeated: 'متكرر',
      freq_ongoing: 'مستمر',
      freq_unknown: 'لا أعلم',

      type_products: '💊 أدوية / منتجات',
      type_services: '🏥 رعاية / خدمات',

      domain: 'المجال',
      domain_err: 'اختر مجالًا.',
      sub_domain: 'المجال الفرعي',
      sub_domain_err: 'اختر مجالًا فرعيًا.',

      provider_required: 'المزود / المؤسسة',
      provider_ph: 'مثال: صيدلية X، مستشفى Y، مصحة…',
      provider_err: 'المزود مطلوب.',

      date_required: 'تاريخ الحادثة',
      date_err: 'التاريخ مطلوب.',
      date_hint: 'إن لم تعرف: ضع تاريخًا تقريبيًا.',
      time_optional: 'الوقت (اختياري)',
      time_hint: 'مفيد لحوادث الصيدلية / الاستعجالي.',

      region_optional: 'المدينة / الجهة (اختياري)',
      region_ph: 'اختر أو اكتب…',

      object_label_prod: 'المنتج / الدواء (اختياري)',
      object_label_serv: 'الخدمة / الإجراء (اختياري)',
      object_ph_prod: 'مثال: مضاد حيوي، دوليبران 1غ…',
      object_ph_serv: 'مثال: استشارة، استعجالي، تحليل…',
      object_hint_prod: 'إن أمكن: الاسم التجاري + الجرعة.',
      object_hint_serv: 'إن أمكن: القسم (استعجالي، أشعة، مخبر…).',

      address_optional: 'العنوان (اختياري)',
      address_ph: 'الحي، الشارع…',

      product_details_optional: 'تفاصيل المنتج (اختياري)',
      product_details_ph: 'مثال: 1غ، شراب، علبتين، رقم الدفعة إن وجد…',
      product_details_hint: 'الجرعة، الشكل، الكمية، رقم الدفعة…',

      service_dept_optional: 'القسم / الخدمة (اختياري)',
      service_dept_ph: 'مثال: استعجالي، استقبال، أشعة، مخبر…',
      service_dept_hint: 'يساعد في تحديد المنطقة المعنية.',

      desc_ph: 'صف: ماذا طلبت، ماذا قيل لك، ماذا لاحظت…',
      desc_minmax: 'حد أدنى 15 حرفًا • حد أقصى 800',
      desc_err: 'الوصف مطلوب (15 حرفًا على الأقل).',
      desc_tip: 'نصيحة: كن واقعيًا (ماذا/متى/أين/من). تجنب معلومات طبية خاصة.',

      step2_title: 'الخطوة 2 — المشكلة (النوع، الخطورة)',
      issue_category: 'تصنيف المشكلة (مستحسن)',
      issue_hint: 'مثال: "منتج مفقود"، "انتظار طويل"، "سعر مبالغ فيه"…',
      severity: 'مستوى الخطورة',
      sev_low: 'منخفضة',
      sev_normal: 'عادية',
      sev_high: 'مرتفعة',
      sev_critical: 'حرجة',
      urgent_label: 'عاجل (خطر / تهديد مباشر)',
      other_optional: 'أخرى (اختياري)',
      other_ph: 'مثال: تمييز، نقص معلومات…',
      unsure_note: 'إذا لم تكن متأكدًا يمكنك تركه فارغًا.',

      step3_title: 'الخطوة 3 — الأدلة (اختياري)',
      evidence_type: 'أنواع الأدلة (اختياري)',
      evidence_hint: 'يمكنك الاختيار حتى بدون رفع ملفات.',
      files_meta_only: 'الملفات',
      files_hint: 'حتى 10 ملفات (صورة، فيديو، صوت، مستند).',
      remove: 'إزالة',
      no_file: 'لا توجد ملفات.',
      witness_optional: 'شاهد (اختياري)',
      witness_ph: 'اسم/اتصال الشاهد (إن وافق)…',
      witness_hint: 'لا تشارك معلومات حساسة بدون موافقة.',
      amount_optional: 'المبلغ (دينار) (اختياري)',
      amount_ph: 'مثال: 25.000',
      privacy_note: 'قم بإخفاء المعلومات الحساسة إن أمكن (الاسم، العنوان…).',

      step4_title: 'الخطوة 4 — التفاصيل (بعضها إجباري)',
      where_happened: 'أين حدث ذلك؟',
      channel_on_site: 'في المكان',
      channel_online: 'عبر الإنترنت (موقع/تطبيق)',
      channel_phone: 'بالهاتف',
      channel_other: 'أخرى',

      contact_required: 'وسيلة الاتصال',
      contact_ph: 'هاتف أو بريد',
      contact_err: 'وسيلة الاتصال مطلوبة (هاتف أو بريد).',

      steps_taken_optional: 'الخطوات المتخذة مسبقًا (اختياري)',
      steps_taken_ph: 'مثال: تحدثت مع المسؤول، اتصلت، أرسلت بريدًا…',

      impact_optional: 'التأثير / العواقب (اختياري)',
      impact_ph: 'مثال: تأخر العلاج، ألم، خسارة مالية…',

      wanted_optional: 'الحل المطلوب (اختياري)',
      wanted_ph: 'مثال: استرداد المبلغ، توضيح، توفر الدواء…',

      auto_details_title: 'تفاصيل تلقائية (حسب المجال الفرعي)',
      precision_note: 'كلما كنت أكثر دقة (التاريخ، المكان، المزود)، كان العلاج أسهل.',
      yes_no: 'نعم / لا',

      step5_title: 'الخطوة 5 — راجع قبل الإرسال',
      summary_name: 'الاسم',
      summary_cin: 'رقم التعريف',
      summary_type: 'النوع',
      summary_domain: 'المجال',
      summary_subdomain: 'المجال الفرعي',
      summary_provider: 'المزود',
      summary_date: 'التاريخ',
      summary_contact: 'الاتصال',
      summary_nature: 'الطبيعة',
      summary_description: 'الوصف',

      declaration_text:
        'أصرح على الشرف أن المعلومات صحيحة، وأفهم أن البلاغات الكاذبة قد تؤدي إلى عقوبات.',
      declaration_err: 'يجب قبول التصريح للإرسال.',
      send: 'إرسال',
      after_send_note: 'بعد الإرسال، سيتم إنشاء رقم تتبع.',

      prev: '→ السابق',
      // next: 'التالي ←',

      // AUTH
      login_title: 'تسجيل الدخول',
      login_subtitle: 'سجل الدخول للوصول إلى تذاكرك.',
      signup_title: 'إنشاء حساب',
      signup_subtitle: 'أنشئ حسابًا لإرسال التذاكر وتتبعها.',

      email: 'البريد الإلكتروني',
      email_ph: 'name@email.com',
      email_err: 'يرجى إدخال بريد إلكتروني صحيح.',

      password: 'كلمة المرور',
      password_ph: '••••••••',
      password_err: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.',

      confirm_password: 'تأكيد كلمة المرور',
      confirm_password_ph: '••••••••',
      password_mismatch: 'كلمتا المرور غير متطابقتين.',

      phone: 'الهاتف',
      phone_ph: '+21612345678',
      phone_err: 'رقم الهاتف مطلوب.',

      birthday: 'تاريخ الميلاد',
      birthday_err: 'تاريخ الميلاد مطلوب.',

      address: 'العنوان',
      address_err: 'العنوان مطلوب (3 أحرف على الأقل).',

      signup_btn: 'إنشاء حساب',
      login_btn: 'دخول',

      have_account: 'لديك حساب بالفعل؟',
      no_account: 'لا تملك حسابًا؟',
      login_failed: 'فشل تسجيل الدخول. تحقق من البريد وكلمة المرور.',
      signup_failed: 'فشل إنشاء الحساب. حاول مرة أخرى.',

      verify_title: 'تفعيل الحساب',
      verify_subtitle: 'أدخل الرمز المرسل إلى بريدك.',
      verification_code: 'رمز التفعيل',
      verification_code_ph: '6 أرقام',
      verification_code_err: 'الرمز مطلوب (6 أرقام).',
      verify_btn: 'تفعيل',
      resend_code: 'إعادة إرسال الرمز',
      code_sent: 'تم إرسال الرمز مرة أخرى. تحقق من البريد.',
      resend_failed: 'فشل إعادة إرسال الرمز.',
      verify_failed: 'فشل التفعيل.',
      back_to_login: 'العودة لتسجيل الدخول',

      // PROFILE
      profile_title: 'ملفي الشخصي',
      profile_subtitle:
        'اعرض كل معلوماتك. يمكنك تعديل فقط: العنوان، الهاتف، الجهة، كلمة المرور.',
      profile_readonly: 'المعلومات (قراءة)',
      profile_edit: 'تعديل (مسموح)',
      profile_change_password: 'تغيير كلمة المرور',
      profile_change_password_btn: 'تغيير كلمة المرور',
      profile_save: 'حفظ',

      profile_full_name: 'الاسم الكامل',
      profile_birthdate: 'تاريخ الميلاد',
      profile_role: 'الدور',
      profile_verification: 'التحقق',
      profile_verified: 'متحقق',
      profile_not_verified: 'غير متحقق',

      profile_admin_regions: 'جهات الإدارة',
      profile_current_address: 'العنوان الحالي',
      profile_current_phone: 'الهاتف الحالي',
      profile_current_region: 'الجهة الحالية',

      profile_phone_label: 'الهاتف (8 أرقام)',
      profile_phone_ph: 'مثال: 22123456',
      profile_phone_err: 'هاتف غير صالح (8 أرقام).',

      profile_region_label: 'الجهة',
      profile_region_err: 'الجهة مطلوبة.',

      profile_address_label: 'العنوان',
      profile_address_ph: 'عنوانك…',
      profile_address_err: 'العنوان مطلوب (3 أحرف على الأقل).',

      profile_loading: 'جارٍ التحميل…',
      profile_no_user: 'لا توجد بيانات مستخدم.',
      profile_updated: 'تم تحديث الملف ✅',
      profile_pwd_changed: 'تم تغيير كلمة المرور ✅',

      profile_current_password: 'كلمة المرور الحالية',
      profile_new_password: 'كلمة مرور جديدة (6 أحرف+)',
      profile_confirm_password: 'تأكيد',

      profile_load_failed: 'فشل تحميل الملف.',
      profile_update_failed: 'فشل تحديث الملف.',
      profile_pwd_change_failed: 'فشل تغيير كلمة المرور.',

      // VALIDATION
      validation_required: 'هذا الحقل مطلوب',
      validation_minlength: 'يجب أن يكون على الأقل {min} أحرف',
      validation_maxlength: 'يجب ألا يتجاوز {max} أحرف',
      validation_email: 'يجب أن يكون بريدًا إلكترونيًا صحيحًا',
      validation_pattern: 'صيغة غير صالحة',
      validation_match: 'الحقول غير متطابقة',
      validation_phone: 'رقم هاتف غير صالح',
      validation_cin: 'رقم التعريف يجب أن يكون 8 أرقام',
    },
  };

  readonly lang = signal<Lang>('fr');
  readonly dir = computed<'ltr' | 'rtl'>(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));

  constructor() {
    this.init();
  }

  init(): void {
    if (!this.isBrowser) return;

    const saved = (localStorage.getItem(this.KEY) as Lang | null) ?? null;
    const lang: Lang = saved === 'fr' || saved === 'en' || saved === 'ar' ? saved : 'fr';

    this.lang.set(lang);
    this.applyToDocument(lang);
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);

    if (this.isBrowser) {
      localStorage.setItem(this.KEY, lang);
    }
    this.applyToDocument(lang);
  }

  // Optional vars replacement: t('step_of', {cur: 1, total: 5})
  t(key: string, vars?: Record<string, string | number>): string {
    const l = this.lang();
    const raw = this.DICT[l]?.[key] ?? this.DICT.fr?.[key] ?? key;

    if (!vars) return raw;

    return raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
  }

  private applyToDocument(lang: Lang): void {
    if (!this.isBrowser) return;

    const html = this.doc.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    html.classList.toggle('rtl', lang === 'ar');
  }
}