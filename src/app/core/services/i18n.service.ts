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

  private readonly DICT: Dictionaries = {
    fr: {
      app_title: 'SANTÉ TN',
      all_tickets: 'Tous les tickets',
      new_ticket: 'Nouveau ticket',
      language: 'Langue',
      footer_label: 'Signalements',
      fr: 'Français',
      en: 'English',
      ar: 'العربية',
      claims_title: 'Tous les tickets',
        claims_subtitle: 'Recherchez par numéro de suivi, catégorie, région, prestataire…',
        search_label: 'Recherche',
        search_placeholder: 'Ex : SANTE-20260129-0007, Hygiène, Tunis…',
        clear: 'Effacer',
        refresh: 'Rafraîchir',
        demande:'Demande d’adhésion',
        tickets: 'Tickets',
        no_tickets: 'Aucun ticket',
        no_tickets_text: 'Créez-en un via API POST (ou via l’assistant plus tard).',
        details: 'Détails',
        copy: 'Copier',
        close: 'Fermer',
        show: 'Afficher',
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
        new_title: 'Nouveau signalement',
        new_subtitle: 'Formulaire guidé en 5 étapes. Les champs optionnels peuvent rester vides, mais plus vous détaillez, plus le signalement est utile.',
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
        identity_note_text: 'ces informations servent à limiter les faux signalements. Elles doivent être protégées (accès restreint).',

        full_name: 'Nom & prénom',
        full_name_ph: 'Ex : Mohamed H.',
        full_name_err: 'Nom & prénom requis (min 3 caractères).',

        cin: 'CIN',
        cin_ph: '8 chiffres',
        cin_err: 'CIN requis (8 chiffres).',

        role_help: 'Cela aide à comprendre si vous l’avez vécu directement ou observé.',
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
        choose: '— Choisir —',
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

        product_details_optional: 'Détails produit (optionnel)',
        product_details_ph: 'Ex : 1g, sirop, 2 boîtes, lot si connu…',
        product_details_hint: 'Dosage, forme, quantité, lot…',

        service_dept_optional: 'Service / département (optionnel)',
        service_dept_ph: 'Ex : Urgences, Accueil, Radiologie, Laboratoire…',
        service_dept_hint: 'Aide à identifier la zone concernée.',

        desc_ph: 'Décrivez: ce que vous avez demandé, ce qui a été répondu, ce que vous avez observé…',
        desc_minmax: 'Min 15 caractères • Max 800',
        desc_err: 'Description requise (min 15 caractères).',
        desc_tip: 'Astuce : restez factuel (quoi, quand, où, qui). Évitez les informations médicales privées.',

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
        precision_note: 'Plus vous êtes précis (date, lieu, prestataire), plus le traitement est facile.',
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

        declaration_text: 'Je déclare sur l’honneur que ces informations sont exactes. Je comprends que les faux signalements peuvent entraîner des sanctions.',
        declaration_err: 'Vous devez accepter la déclaration pour envoyer.',
        send: 'Envoyer',
        after_send_note: 'Après envoi, un numéro de suivi sera créé.',

        prev: '← Précédent',
        next: 'Suivant →',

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
        address_ph: 'Ville, rue…',
        address_err: 'Adresse requise (min 3 caractères).',

        loading: 'Chargement...',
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



    },
    en: {
      app_title: 'SANTÉ TN',
      all_tickets: 'All tickets',
      new_ticket: 'New ticket',
      language: 'Language',
      footer_label: 'Reports',
      fr: 'French',
      en: 'English',
      ar: 'Arabic',
      claims_title: 'All tickets',
        claims_subtitle: 'Search by tracking number, category, region, provider…',
        search_label: 'Search',
        search_placeholder: 'Ex: SANTE-20260129-0007, Hygiene, Tunis…',
        clear: 'Clear',
        refresh: 'Refresh',
        demande:'Membership request',
        tickets: 'Tickets',
        no_tickets: 'No tickets',
        no_tickets_text: 'Create one via API POST (or later via wizard).',
        details: 'Details',
        copy: 'Copy',
        close: 'Close',
        show: 'Show',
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
        new_title: 'New ticket',
        new_subtitle: 'Guided form in 5 steps. Optional fields may be left empty, but more details make the report more useful.',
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
        identity_note_text: 'these fields reduce false reports. They must be protected (restricted access).',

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
        choose: '— Choose —',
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

        product_details_optional: 'Product details (optional)',
        product_details_ph: 'Ex: 1g, syrup, 2 boxes, batch if known…',
        product_details_hint: 'Dosage, form, quantity, batch…',

        service_dept_optional: 'Department (optional)',
        service_dept_ph: 'Ex: ER, Reception, Radiology, Lab…',
        service_dept_hint: 'Helps identify the area.',

        desc_ph: 'Describe: what you asked, what was answered, what you observed…',
        desc_minmax: 'Min 15 characters • Max 800',
        desc_err: 'Description required (min 15 characters).',
        desc_tip: 'Tip: be factual (what/when/where/who). Avoid private medical info.',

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
        precision_note: 'The more precise (date, location, provider), the easier processing.',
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

        declaration_text: 'I declare that this information is accurate. I understand false reports may lead to sanctions.',
        declaration_err: 'You must accept the declaration to send.',
        send: 'Send',
        after_send_note: 'After sending, a tracking number will be created.',

        prev: '← Previous',
        next: 'Next →',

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
        address_ph: 'City, street...',
        address_err: 'Address is required (min 3 characters).',

        loading: 'Loading...',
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



    },
    ar: {
      app_title: 'صحة تونس',
      all_tickets: 'كلّ التذاكر',
      new_ticket: 'تذكرة جديدة',
      language: 'اللغة',
      footer_label: 'تبليغات',
      fr: 'الفرنسية',
      en: 'الإنجليزية',
      ar: 'العربية',
      claims_title: 'كلّ التذاكر',
        claims_subtitle: 'ابحث برقم التتبّع أو الفئة أو الجهة أو المزوّد…',
        search_label: 'بحث',
        search_placeholder: 'مثال: SANTE-20260129-0007، نظافة، تونس…',
        clear: 'مسح',
        refresh: 'تحديث',
        demande:'طلب العضوية',
        tickets: 'التذاكر',
        no_tickets: 'لا توجد تذاكر',
        no_tickets_text: 'يمكنك إنشاء تذكرة عبر API POST (أو لاحقًا عبر المعالج).',
        details: 'التفاصيل',
        copy: 'نسخ',
        close: 'إغلاق',
        show: 'عرض',
        select_ticket: 'اختر تذكرة',
        select_ticket_text: 'اضغط على تذكرة في اليسار لعرض التفاصيل.',
        sub_category: 'الفئة الفرعية',
        provider: 'المزوّد',
        region: 'الجهة',
        incident_date: 'تاريخ الحادثة',
        description: 'الوصف',
        nature: 'الطبيعة',
        attachments_meta: 'مرفقات',
        extra_details: 'تفاصيل إضافية',
        new_title: 'تذكرة جديدة',
        new_subtitle: 'نموذج موجّه من 5 خطوات. يمكنك ترك الحقول الاختيارية فارغة، لكن كلما زادت التفاصيل كان البلاغ أفضل.',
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
        identity_note_text: 'هذه المعلومات لتقليل البلاغات الكاذبة ويجب حمايتها (وصول محدود).',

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
        choose: '— اختر —',
        domain_err: 'اختر مجالًا.',

        sub_domain: 'المجال الفرعي',
        sub_domain_err: 'اختر مجالًا فرعيًا.',

        provider_required: 'المزوّد / المؤسسة',
        provider_ph: 'مثال: صيدلية X، مستشفى Y، مصحة…',
        provider_err: 'المزوّد مطلوب.',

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
        product_details_ph: 'مثال: 1غ، شراب، علبتان، رقم الدفعة…',
        product_details_hint: 'جرعة، شكل، كمية، دفعة…',

        service_dept_optional: 'القسم (اختياري)',
        service_dept_ph: 'مثال: استعجالي، استقبال، أشعة، مخبر…',
        service_dept_hint: 'يساعد في تحديد المكان.',

        desc_ph: 'صف: ماذا طلبت، ماذا قيل لك، ماذا لاحظت…',
        desc_minmax: 'حد أدنى 15 حرفًا • حد أقصى 800',
        desc_err: 'الوصف مطلوب (15 حرفًا على الأقل).',
        desc_tip: 'نصيحة: كن واقعيًا (ماذا/متى/أين/من). تجنب معلومات طبية خاصة.',

        step2_title: 'الخطوة 2 — المشكلة (النوع، الخطورة)',
        issue_category: 'تصنيف المشكلة (مستحسن)',
        issue_hint: 'مثال: “منتج مفقود”، “انتظار طويل”، “سعر مبالغ فيه”…',
        severity: 'الخطورة',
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
        channel_on_site: 'على عين المكان',
        channel_online: 'عبر الإنترنت (موقع/تطبيق)',
        channel_phone: 'بالهاتف',
        channel_other: 'أخرى',

        contact_required: 'وسيلة الاتصال',
        contact_ph: 'هاتف أو بريد',
        contact_err: 'وسيلة الاتصال مطلوبة (هاتف أو بريد).',

        steps_taken_optional: 'إجراءات قمت بها (اختياري)',
        steps_taken_ph: 'مثال: تحدثت مع المسؤول، اتصلت، أرسلت بريدًا…',

        impact_optional: 'الأثر / النتائج (اختياري)',
        impact_ph: 'مثال: تأخر علاج، ألم، خسارة مال…',

        wanted_optional: 'الحل المطلوب (اختياري)',
        wanted_ph: 'مثال: استرجاع، تفسير، توفر الدواء…',

        auto_details_title: 'تفاصيل تلقائية (حسب المجال الفرعي)',
        precision_note: 'كلما كنت دقيقًا (تاريخ، مكان، مزوّد) كان التعامل أسهل.',
        yes_no: 'نعم / لا',

        step5_title: 'الخطوة 5 — راجع قبل الإرسال',
        summary_name: 'الاسم',
        summary_cin: 'الرقم',
        summary_type: 'النوع',
        summary_domain: 'المجال',
        summary_subdomain: 'الفرعي',
        summary_provider: 'المزوّد',
        summary_date: 'التاريخ',
        summary_contact: 'الاتصال',
        summary_nature: 'الطبيعة',
        summary_description: 'الوصف',

        declaration_text: 'أصرّح على الشرف أن المعلومات صحيحة، وأفهم أن البلاغات الكاذبة قد تؤدي إلى عقوبات.',
        declaration_err: 'يجب قبول التصريح للإرسال.',
        send: 'إرسال',
        after_send_note: 'بعد الإرسال سيتم إنشاء رقم تتبع.',

        prev: '← السابق',
        next: 'التالي →',

        login_title: 'تسجيل الدخول',
        login_subtitle: 'سجّل الدخول للوصول إلى تذاكرك.',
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

        loading: 'جارٍ التحميل...',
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




    },
  };

  readonly lang = signal<Lang>('fr');
  readonly dir = computed<'ltr' | 'rtl'>(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));

  constructor() {
    // auto init (safe in browser only)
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

  t(key: string): string {
    const l = this.lang();
    return this.DICT[l][key] ?? this.DICT.fr[key] ?? key;
  }

  private applyToDocument(lang: Lang): void {
    if (!this.isBrowser) return;

    const html = this.doc.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    html.classList.toggle('rtl', lang === 'ar');
  }
}
