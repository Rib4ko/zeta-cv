import type { ResumeDocument } from "../schema";

/** The people, companies and numbers in these CVs are invented, and the pages say so. */
type Parts = Partial<Omit<ResumeDocument, "basics">> & Pick<ResumeDocument, "basics" | "summary">;

const cv = (language: "fr" | "ar", parts: Parts): ResumeDocument => ({
  language,
  direction: language === "ar" ? "rtl" : "ltr",
  experience: [],
  projects: [],
  education: [],
  skills: [],
  languages: [],
  certifications: [],
  targetKeywordsMatched: [],
  aiChanges: [],
  ...parts,
});

export const ACCOUNTANT = cv("fr", {
  basics: {
    name: "Salma Idrissi",
    headline: "Comptable",
    location: "Casablanca",
    phone: "06 00 00 00 00",
    email: "salma.idrissi@example.com",
    links: [],
  },
  summary:
    "Comptable avec 5 ans d’expérience en PME. Je tiens la comptabilité générale, je prépare les déclarations de TVA et je suis les paiements des clients. Je travaille chaque jour sur Sage et Excel.",
  experience: [
    {
      id: "a1",
      role: "Comptable",
      company: "Atlas Distribution",
      location: "Casablanca",
      period: "2023 – Aujourd’hui",
      bullets: [
        "Saisie et contrôle de 300 factures par mois sur Sage",
        "Préparation des déclarations de TVA et du dossier de fin d’année pour l’expert-comptable",
        "Suivi des paiements de 80 clients et relance des retards",
      ],
    },
    {
      id: "a2",
      role: "Aide-comptable",
      company: "Fiduciaire Al Nour",
      location: "Mohammedia",
      period: "2021 – 2023",
      bullets: [
        "Saisie des écritures de 15 petites entreprises",
        "Rapprochement bancaire de chaque dossier, tous les mois",
        "Classement des factures et des relevés",
      ],
    },
  ],
  education: [
    {
      id: "a3",
      degree: "Technicien spécialisé en gestion des entreprises, option comptabilité et finance",
      school: "OFPPT",
      location: "Casablanca",
      period: "2019 – 2021",
      details: "",
    },
    { id: "a4", degree: "Baccalauréat sciences économiques", school: "Lycée Ibn Sina", location: "Casablanca", period: "2019", details: "" },
  ],
  skills: [
    { group: "Comptabilité", items: ["Comptabilité générale", "TVA", "Rapprochement bancaire", "Relance clients"] },
    { group: "Logiciels", items: ["Sage", "Excel", "Word"] },
  ],
  languages: ["Arabe (langue maternelle)", "Français (courant)", "Anglais (intermédiaire)"],
});

export const ACCOUNTANT_AR = cv("ar", {
  basics: {
    name: "سلمى الإدريسي",
    headline: "محاسبة",
    location: "الدار البيضاء",
    phone: "06 00 00 00 00",
    email: "salma.idrissi@example.com",
    links: [],
  },
  summary:
    "محاسبة بخبرة 5 سنوات في الشركات الصغيرة والمتوسطة. أمسك المحاسبة العامة، وأحضّر تصريحات الضريبة على القيمة المضافة، وأتابع أداءات الزبناء. أعمل يوميًا ببرنامجي Sage و Excel.",
  experience: [
    {
      id: "b1",
      role: "محاسبة",
      company: "أطلس للتوزيع",
      location: "الدار البيضاء",
      period: "2023 – الآن",
      bullets: [
        "تسجيل ومراقبة 300 فاتورة في الشهر ببرنامج Sage",
        "تحضير تصريحات الضريبة على القيمة المضافة وملف نهاية السنة للخبير المحاسب",
        "متابعة أداءات 80 زبونًا وتذكير المتأخرين",
      ],
    },
    {
      id: "b2",
      role: "مساعدة محاسب",
      company: "مكتب النور للمحاسبة",
      location: "المحمدية",
      period: "2021 – 2023",
      bullets: [
        "تسجيل العمليات المحاسبية لـ 15 شركة صغيرة",
        "مطابقة الحسابات البنكية لكل ملف كل شهر",
        "ترتيب الفواتير وكشوف الحساب",
      ],
    },
  ],
  education: [
    {
      id: "b3",
      degree: "دبلوم تقني متخصص في تدبير المقاولات، خيار المحاسبة والمالية",
      school: "مكتب التكوين المهني",
      location: "الدار البيضاء",
      period: "2019 – 2021",
      details: "",
    },
    { id: "b4", degree: "باكالوريا علوم اقتصادية", school: "ثانوية ابن سينا", location: "الدار البيضاء", period: "2019", details: "" },
  ],
  skills: [
    { group: "المحاسبة", items: ["المحاسبة العامة", "الضريبة على القيمة المضافة", "المطابقة البنكية", "متابعة الأداءات"] },
    { group: "البرامج", items: ["Sage", "Excel", "Word"] },
  ],
  languages: ["العربية (اللغة الأم)", "الفرنسية (جيدة جدًا)", "الإنجليزية (متوسطة)"],
});

export const BEGINNER = cv("fr", {
  basics: {
    name: "Yassine Amrani",
    headline: "Employé de magasin débutant",
    location: "Salé",
    phone: "06 00 00 00 00",
    email: "yassine.amrani@example.com",
    links: [],
  },
  summary:
    "Bachelier, je cherche un premier poste dans un magasin. J’ai aidé deux étés dans l’épicerie de ma famille, à la caisse et dans les rayons. Je suis disponible tout de suite, aussi le week-end.",
  education: [
    {
      id: "c1",
      degree: "Baccalauréat sciences de la vie et de la terre",
      school: "Lycée Al Farabi",
      location: "Salé",
      period: "2026",
      details: "Projet de fin d’année : une enquête sur l’eau dans le quartier, présentée devant la classe",
    },
  ],
  experience: [
    {
      id: "c2",
      role: "Aide au magasin",
      company: "Épicerie familiale",
      location: "Salé",
      period: "Étés 2024 et 2025",
      bullets: [
        "Accueil des clients et encaissement",
        "Réception de la marchandise et rangement des rayons",
        "Comptage du stock une fois par semaine",
      ],
    },
  ],
  projects: [
    {
      id: "c3",
      name: "Bénévole dans une association de quartier",
      meta: "2025",
      description: "Organisation d’un tournoi de football avec 8 équipes : inscriptions, horaires et matériel",
    },
  ],
  skills: [
    { group: "Au magasin", items: ["Accueil des clients", "Caisse", "Rangement des rayons", "Comptage du stock"] },
    { group: "Informatique", items: ["Word", "Excel (bases)"] },
  ],
  languages: ["Arabe (langue maternelle)", "Français (intermédiaire)", "Anglais (bases)"],
});

export const CALL_AGENT = cv("fr", {
  basics: {
    name: "Imane Berrada",
    headline: "Téléconseillère",
    location: "Rabat",
    phone: "06 00 00 00 00",
    email: "imane.berrada@example.com",
    links: [],
  },
  summary:
    "Je parle français couramment (C1) et j’ai un an d’expérience avec les clients, en boutique et au téléphone. Je cherche un premier poste de téléconseillère. Je peux travailler le soir et le week-end.",
  experience: [
    {
      id: "d1",
      role: "Vendeuse",
      company: "Boutique Allo Mobile",
      location: "Témara",
      period: "2025 – 2026",
      bullets: [
        "Conseil à une trentaine de clients par jour, en français et en darija",
        "Réponse aux appels et aux messages WhatsApp de la boutique",
        "Traitement des réclamations et des échanges, avec suivi jusqu’à la solution",
      ],
    },
  ],
  education: [
    { id: "d2", degree: "Licence en études françaises", school: "Université Mohammed V", location: "Rabat", period: "2022 – 2025", details: "" },
    { id: "d3", degree: "Baccalauréat lettres", school: "Lycée Omar Khayyam", location: "Rabat", period: "2022", details: "" },
  ],
  skills: [
    { group: "Clients", items: ["Prise d’appels", "Écoute", "Réclamations", "Conseil et vente"] },
    { group: "Informatique", items: ["Saisie rapide", "Excel", "Word"] },
  ],
  languages: ["Français (C1)", "Arabe (langue maternelle)", "Anglais (B1)"],
});

export const RECEPTIONIST = cv("fr", {
  basics: {
    name: "Omar Tazi",
    headline: "Réceptionniste",
    location: "Marrakech",
    phone: "06 00 00 00 00",
    email: "omar.tazi@example.com",
    links: [],
  },
  summary:
    "Réceptionniste avec 2 ans d’expérience dans un hôtel de 40 chambres. J’accueille les clients en français et en anglais, je gère les réservations et les arrivées. Je connais aussi la caisse et le service en salle.",
  experience: [
    {
      id: "e1",
      role: "Agent d’accueil",
      company: "Hôtel Les Palmiers",
      location: "Marrakech",
      period: "2024 – 2026",
      bullets: [
        "Accueil des clients et check-in, jusqu’à 25 arrivées par jour",
        "Gestion des réservations par téléphone, par e-mail et sur Booking",
        "Réponse aux demandes et aux réclamations, en français et en anglais",
      ],
    },
    {
      id: "e2",
      role: "Serveur",
      company: "Café Jardin",
      location: "Marrakech",
      period: "2022 – 2024",
      bullets: ["Service en salle et encaissement", "Accueil de touristes en français et en anglais"],
    },
  ],
  education: [
    { id: "e3", degree: "Technicien en réception d’hôtel", school: "Institut de tourisme", location: "Marrakech", period: "2020 – 2022", details: "" },
  ],
  skills: [
    { group: "Réception", items: ["Accueil", "Check-in et check-out", "Réservations", "Encaissement"] },
    { group: "Informatique", items: ["Booking", "Excel", "Word"] },
  ],
  languages: ["Arabe (langue maternelle)", "Français (courant)", "Anglais (courant)"],
});

export const SALESMAN = cv("fr", {
  basics: {
    name: "Hamza Bennani",
    headline: "Commercial terrain",
    location: "Meknès",
    phone: "06 00 00 00 00",
    email: "hamza.bennani@example.com",
    links: [],
  },
  summary:
    "Commercial terrain avec 4 ans d’expérience dans la vente, en magasin puis auprès des épiceries et des cafés. Je suis 120 clients entre Meknès et Fès, et j’ouvre environ 5 comptes par mois. Permis B.",
  experience: [
    {
      id: "f1",
      role: "Commercial terrain",
      company: "Saïss Boissons",
      location: "Meknès",
      period: "2024 – Aujourd’hui",
      bullets: [
        "Visite de 15 clients par jour : commandes, nouveaux produits et prix",
        "Suivi de 120 épiceries et cafés, et ouverture d’environ 5 comptes par mois",
        "Suivi des paiements en retard et compte rendu chaque semaine sur Excel",
      ],
    },
    {
      id: "f2",
      role: "Vendeur en magasin",
      company: "Électro Zitoune",
      location: "Meknès",
      period: "2022 – 2024",
      bullets: [
        "Conseil et vente d’électroménager, avec démonstration des appareils",
        "Préparation des devis et suivi des livraisons",
      ],
    },
  ],
  education: [
    { id: "f3", degree: "Technicien spécialisé en commerce", school: "OFPPT", location: "Meknès", period: "2020 – 2022", details: "" },
    { id: "f4", degree: "Baccalauréat sciences économiques", school: "Lycée Al Massira", location: "Meknès", period: "2020", details: "" },
  ],
  skills: [
    { group: "Vente", items: ["Prospection", "Négociation", "Prise de commandes", "Suivi des paiements"] },
    { group: "Outils", items: ["Excel", "Word", "WhatsApp Business"] },
    { group: "Permis", items: ["B (2021)"] },
  ],
  languages: ["Arabe (langue maternelle)", "Français (courant)", "Anglais (bases)"],
});

export const DRIVER = cv("fr", {
  basics: {
    name: "Rachid Ouali",
    headline: "Chauffeur livreur, permis B et C",
    location: "Mohammedia",
    phone: "06 00 00 00 00",
    email: "rachid.ouali@example.com",
    links: [],
  },
  summary:
    "Chauffeur livreur avec 7 ans d’expérience, en fourgon puis en camion. Je livre des magasins entre Casablanca, Rabat et Settat. Permis B et C, carte de conducteur professionnel valable.",
  experience: [
    {
      id: "g1",
      role: "Chauffeur poids lourd",
      company: "Transport Chaouia",
      location: "Mohammedia",
      period: "2022 – Aujourd’hui",
      bullets: [
        "Livraison de 8 magasins par jour entre Casablanca, Rabat et Settat",
        "Contrôle de la marchandise et signature des bons de livraison",
        "Vérification du camion avant chaque départ : pneus, huile, freins et feux",
      ],
    },
    {
      id: "g2",
      role: "Chauffeur livreur",
      company: "Colis Fedala",
      location: "Mohammedia",
      period: "2019 – 2022",
      bullets: ["Livraison de 40 colis par jour en fourgon", "Encaissement à la livraison et remise de l’argent chaque soir"],
    },
  ],
  education: [{ id: "g3", degree: "Niveau bac", school: "Lycée Al Wahda", location: "Mohammedia", period: "2015", details: "" }],
  skills: [
    { group: "Permis", items: ["B (2016)", "C (2021)", "Carte de conducteur professionnel (jusqu’en 2029)"] },
    { group: "Au travail", items: ["Chargement", "Bons de livraison", "GPS", "Petites réparations"] },
  ],
  languages: ["Arabe (langue maternelle)", "Amazighe (courant)", "Français (bases)"],
});

export const NURSE = cv("fr", {
  basics: {
    name: "Hajar Lahlou",
    headline: "Infirmière polyvalente",
    location: "Fès",
    phone: "06 00 00 00 00",
    email: "hajar.lahlou@example.com",
    links: [],
  },
  summary:
    "Infirmière polyvalente, diplômée en 2026. J’ai fait 7 mois de stage en médecine, en chirurgie et aux urgences. Je cherche un premier poste en clinique, de jour ou de nuit.",
  education: [
    {
      id: "h1",
      degree: "Licence en soins infirmiers, option infirmier polyvalent",
      school: "ISPITS",
      location: "Fès",
      period: "2023 – 2026",
      details: "Mémoire sur l’hygiène des mains dans un service de chirurgie",
    },
    { id: "h2", degree: "Baccalauréat sciences de la vie et de la terre", school: "Lycée Ibn Khaldoun", location: "Fès", period: "2023", details: "" },
  ],
  experience: [
    {
      id: "h3",
      role: "Stagiaire, service de chirurgie",
      company: "Hôpital Les Oliviers",
      location: "Fès",
      period: "Février – Avril 2026",
      bullets: [
        "Pansements, injections et pose de perfusions, avec l’infirmier du service",
        "Préparation des patients avant l’opération et surveillance après",
      ],
    },
    {
      id: "h4",
      role: "Stagiaire, urgences",
      company: "Hôpital Les Oliviers",
      location: "Fès",
      period: "Octobre – Novembre 2025",
      bullets: ["Accueil des patients et prise des constantes", "Préparation du matériel de soins et du chariot d’urgence"],
    },
    {
      id: "h5",
      role: "Stagiaire, service de médecine",
      company: "Clinique Oued Fès",
      location: "Fès",
      period: "Mars – Avril 2025",
      bullets: ["Distribution des médicaments selon la prescription", "Suivi du dossier de 10 patients, avec l’équipe"],
    },
  ],
  skills: [
    { group: "Soins", items: ["Constantes", "Injections", "Pansements", "Perfusions", "Prélèvements"] },
    { group: "Informatique", items: ["Word", "Excel"] },
  ],
  languages: ["Arabe (langue maternelle)", "Français (courant)", "Anglais (intermédiaire)"],
});

export const CASHIER = cv("fr", {
  basics: {
    name: "Khadija Naji",
    headline: "Caissière",
    location: "Kénitra",
    phone: "06 00 00 00 00",
    email: "khadija.naji@example.com",
    links: [],
  },
  summary:
    "Caissière avec 3 ans d’expérience en supermarché et en boulangerie. Je sers environ 150 clients par jour, en espèces et par carte, et je compte ma caisse chaque soir. Je peux travailler le week-end.",
  experience: [
    {
      id: "i1",
      role: "Caissière",
      company: "Supermarché Al Bahja",
      location: "Kénitra",
      period: "2024 – Aujourd’hui",
      bullets: [
        "Encaissement d’environ 150 clients par jour, en espèces et par carte",
        "Comptage de la caisse à l’ouverture et à la fermeture",
        "Échanges, remboursements et réponse aux réclamations",
      ],
    },
    {
      id: "i2",
      role: "Vendeuse et caissière",
      company: "Boulangerie Sebou",
      location: "Kénitra",
      period: "2023 – 2024",
      bullets: ["Service des clients et encaissement", "Préparation des commandes et rangement de la vitrine"],
    },
  ],
  education: [{ id: "i3", degree: "Baccalauréat lettres", school: "Lycée Al Atlas", location: "Kénitra", period: "2022", details: "" }],
  skills: [
    { group: "Caisse", items: ["Logiciel de caisse", "Paiement par carte", "Comptage de la caisse", "Remboursements"] },
    { group: "Clients", items: ["Accueil", "Réclamations", "Conseil"] },
    { group: "Informatique", items: ["Excel (bases)", "Word"] },
  ],
  languages: ["Arabe (langue maternelle)", "Français (intermédiaire)"],
});

export const WAITER = cv("fr", {
  basics: {
    name: "Anas Ziani",
    headline: "Serveur",
    location: "Agadir",
    phone: "06 00 00 00 00",
    email: "anas.ziani@example.com",
    links: [],
  },
  summary:
    "Serveur avec 4 ans d’expérience en restaurant et en café. Je m’occupe de 8 tables par service et je parle avec les clients en français et en anglais. Je peux travailler le soir, le week-end et en été.",
  experience: [
    {
      id: "j1",
      role: "Serveur",
      company: "Restaurant La Dune",
      location: "Agadir",
      period: "2024 – Aujourd’hui",
      bullets: [
        "Service de 8 tables, midi et soir : accueil, commandes, plats et addition",
        "Conseil sur la carte à des touristes, en français et en anglais",
        "Mise en place de la salle et rangement après le service",
      ],
    },
    {
      id: "j2",
      role: "Serveur",
      company: "Café Corniche",
      location: "Agadir",
      period: "2022 – 2024",
      bullets: ["Préparation des cafés, des jus et des petits-déjeuners", "Encaissement et comptage de la caisse le soir"],
    },
  ],
  education: [
    { id: "j3", degree: "Technicien en service de restauration", school: "OFPPT", location: "Agadir", period: "2020 – 2022", details: "" },
  ],
  skills: [
    { group: "En salle", items: ["Prise de commandes", "Service au plateau", "Mise en place", "Encaissement"] },
    { group: "Au comptoir", items: ["Cafés", "Jus", "Petits-déjeuners"] },
  ],
  languages: ["Arabe (langue maternelle)", "Amazighe (courant)", "Français (courant)", "Anglais (B1)"],
});
