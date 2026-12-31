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
