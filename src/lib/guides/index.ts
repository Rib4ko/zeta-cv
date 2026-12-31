import type { ResumeDocument, TemplateId } from "../schema";
import { ACCOUNTANT, ACCOUNTANT_AR, BEGINNER, CALL_AGENT, RECEPTIONIST } from "./examples";

export type GuideLanguage = "fr" | "ar";

export interface GuidePart {
  title: string;
  text?: string;
  items?: string[];
  /** The items are done one after the other. */
  steps?: boolean;
  /** Lines people can copy. */
  copy?: string[];
}

/** A page that answers something people search for, with a finished CV as the example. */
export interface Guide {
  path: string;
  lang: GuideLanguage;
  updated: string;
  /** In the search results, where " | Zeta CV" is added. */
  title: string;
  description: string;
  /** In the list of other pages. */
  label: string;
  heading: string;
  intro: string;
  /** `file` is the name of the picture and the PDF in public/exemples, made by scripts/guides.ts. */
  example: { file: string; template: TemplateId; alt: string; doc: ResumeDocument };
  parts: GuidePart[];
  questions: [question: string, answer: string][];
  /** The same page in the other language. */
  twin?: string;
}

export const GUIDE_WORDS = {
  fr: {
    make: "Créer mon CV gratuitement",
    makeNote: "Sans inscription. Le PDF est gratuit.",
    pdf: "Télécharger cet exemple en PDF",
    invented: "Fait avec Zeta CV. La personne et les entreprises sont inventées.",
    copy: "Copier",
    copied: "Copié",
    questions: "Questions fréquentes",
    others: "À lire aussi",
    twin: "نموذج سيرة ذاتية بالعربية",
    privacy: "Vos données",
  },
  ar: {
    make: "أنشئ سيرتي الذاتية مجانًا",
    makeNote: "بدون تسجيل. ملف PDF مجاني.",
    pdf: "تنزيل هذا النموذج PDF",
    invented: "أُنشئ بواسطة Zeta CV. الشخص والشركات من الخيال.",
    copy: "نسخ",
    copied: "تم النسخ",
    questions: "أسئلة شائعة",
    others: "اقرأ أيضًا",
    twin: "Exemple de CV en français",
    privacy: "بياناتك",
  },
};

export const GUIDES: Guide[] = [
  {
    path: "/exemple-cv-maroc",
    lang: "fr",
    twin: "/ar/namoudaj-cv",
    updated: "2026-12-31",
    title: "Exemple de CV au Maroc : modèle PDF gratuit",
    description:
      "Un exemple de CV marocain simple, en PDF gratuit, avec des textes à copier et ce qu’il faut écrire dans chaque partie.",
    label: "Exemple de CV au Maroc",
    heading: "Exemple de CV au Maroc, gratuit en PDF",
    intro: "Voici un CV simple et complet, sur une page. Regardez-le, copiez ce qui vous sert, puis faites le vôtre.",
    example: { file: "exemple-cv-maroc", template: "rabat", alt: "Exemple de CV marocain d’une comptable à Casablanca", doc: ACCOUNTANT },
    parts: [
      {
        title: "Le profil, en 3 phrases",
        text: "Dites votre métier, votre expérience et ce que vous savez faire. Évitez « dynamique et motivé » : tout le monde l’écrit.",
        copy: [ACCOUNTANT.summary],
      },
      {
        title: "L’expérience, avec des chiffres",
        text: "Commencez par le poste le plus récent. Pour chaque poste, 3 lignes : ce que vous faites, avec quoi, et combien.",
        copy: ACCOUNTANT.experience[0].bullets,
      },
      {
        title: "Quoi écrire, et dans quel ordre",
        steps: true,
        items: [
          "Nom, métier, ville, téléphone et e-mail",
          "Profil : 2 ou 3 phrases",
          "Expériences : de la plus récente à la plus ancienne",
          "Formation : diplôme, école, année",
          "Compétences : surtout celles que l’offre demande",
          "Langues : avec votre vrai niveau",
        ],
      },
      {
        title: "Les erreurs à éviter",
        items: [
          "Mettre son numéro de CIN ou son adresse complète : la ville suffit",
          "Garder une adresse e-mail peu sérieuse : prenez prénom.nom",
          "Faire deux pages quand une seule suffit",
          "Écrire une compétence que vous ne pourriez pas montrer en entretien",
          "Envoyer le même CV à toutes les offres",
        ],
      },
    ],
    questions: [
      [
        "Faut-il mettre une photo ?",
        "Seulement si l’offre la demande ou si vous le voulez. Prenez une photo récente, sur fond clair, sans filtre. Dans Zeta CV, tous les modèles marchent avec ou sans photo.",
      ],
      [
        "En français, en arabe ou en anglais ?",
        "Dans la langue de l’offre. Zeta CV peut écrire votre CV dans les trois langues.",
      ],
      [
        "Word ou PDF ?",
        "Envoyez un PDF : il s’affiche pareil sur tous les téléphones et tous les ordinateurs. Zeta CV fait des PDF, pas de fichiers Word.",
      ],
    ],
  },
  {
    path: "/cv-sans-experience",
    lang: "fr",
    updated: "2026-12-31",
    title: "CV sans expérience : exemple gratuit en PDF",
    description:
      "Bac, études ou premier emploi : un exemple de CV sans expérience, en PDF gratuit, et des idées pour remplir la page sans rien inventer.",
    label: "CV sans expérience",
    heading: "CV sans expérience : un exemple simple",
    intro: "Vous n’avez jamais eu de contrat ? Vous avez quand même des choses à écrire. Voici le CV d’un débutant, niveau bac.",
    example: { file: "cv-sans-experience", template: "settat", alt: "Exemple de CV sans expérience d’un bachelier à Salé", doc: BEGINNER },
    parts: [
      {
        title: "Vous avez plus d’expérience que vous ne pensez",
        text: "Tout cela compte, même sans contrat ni salaire :",
        items: [
          "Aider dans le magasin, l’atelier ou le café de la famille",
          "Un stage, même de deux semaines",
          "Un petit travail d’été",
          "Vendre sur Instagram ou WhatsApp",
          "Une association, un club, un événement organisé",
          "Un projet fait au lycée, à l’université ou à l’OFPPT",
        ],
      },
      {
        title: "Comment l’écrire",
        text: "Comme un vrai poste : où, quand, et ce que vous faisiez.",
        copy: BEGINNER.experience[0].bullets,
      },
      {
        title: "Le profil quand on débute",
        text: "Dites votre niveau, le poste que vous cherchez et ce que vous avez déjà fait.",
        copy: [BEGINNER.summary],
      },
      {
        title: "La formation en haut",
        text: "Quand on débute, la formation vient juste après le profil, avant l’expérience. Le modèle Settat de Zeta CV est fait comme ça.",
      },
      {
        title: "À éviter",
        items: [
          "Écrire « aucune expérience »",
          "Inventer un stage : une question en entretien suffit pour le voir",
          "Remplir la page avec des loisirs",
        ],
      },
    ],
    questions: [
      [
        "Et sans diplôme ?",
        "Écrivez votre dernier niveau et l’année, par exemple « Niveau bac, 2024 ». Puis montrez surtout ce que vous savez faire.",
      ],
      [
        "Pour un stage, c’est le même CV ?",
        "Oui. Écrivez en haut le stage que vous cherchez, sa durée et la date : « Stage PFE de 3 mois, à partir d’avril ».",
      ],
    ],
  },
  {
    path: "/cv-centre-d-appel",
    lang: "fr",
    updated: "2026-12-31",
    title: "CV centre d’appel au Maroc : exemple débutant",
    description:
      "Un exemple de CV pour centre d’appel au Maroc, même débutant, en PDF gratuit : profil, langues et lignes à copier pour un poste de téléconseiller.",
    label: "CV pour centre d’appel",
    heading: "CV pour centre d’appel : exemple débutant",
    intro: "Dans un centre d’appel, votre langue et votre contact avec les clients comptent le plus. Mettez les deux en haut du CV.",
    example: { file: "cv-centre-d-appel", template: "casablanca", alt: "Exemple de CV d’une téléconseillère débutante à Rabat", doc: CALL_AGENT },
    parts: [
      {
        title: "Le profil",
        text: "Votre niveau de langue dès la première phrase, puis votre expérience avec les clients.",
        copy: [CALL_AGENT.summary],
      },
      {
        title: "L’expérience qui compte",
        text: "Vente, accueil, livraison, café : tout travail avec des clients est utile ici.",
        copy: CALL_AGENT.experience[0].bullets,
      },
      {
        title: "Ce qu’il faut montrer",
        items: [
          "Vos langues, avec un vrai niveau : A2, B1, B2, C1 ou langue maternelle",
          "Les appels, les messages et les réclamations que vous avez déjà traités",
          "L’ordinateur : écrire vite, Excel, un logiciel de caisse",
          "Vos horaires, si vous pouvez travailler le soir ou le week-end",
        ],
      },
      {
        title: "À éviter",
        items: [
          "Écrire « bilingue » si vous ne l’êtes pas : on peut tester votre langue dès le premier appel",
          "Laisser des fautes : faites relire votre CV",
          "Envoyer le même CV pour le service client, la vente et le support technique",
        ],
      },
    ],
    questions: [
      ["Quel niveau de français faut-il ?", "Cela dépend du poste, alors lisez l’offre. Écrivez votre vrai niveau."],
      [
        "Téléconseiller, téléopérateur ou conseiller client ?",
        "Prenez le mot de l’offre. Le recruteur, ou son logiciel de tri, cherche souvent le même.",
      ],
    ],
  },
  {
    path: "/adapter-cv-offre-emploi",
    lang: "fr",
    updated: "2026-12-31",
    title: "Adapter son CV à une offre d’emploi (IA, gratuit)",
    description:
      "Adaptez votre CV à chaque offre d’emploi, à la main ou avec l’IA gratuite de Zeta CV, sans rien inventer. Avec un exemple avant et après.",
    label: "Adapter son CV à une offre",
    heading: "Adapter son CV à une offre d’emploi",
    intro: "Un seul CV envoyé partout ne répond à aucune offre. Gardez votre parcours, mais montrez d’abord ce que l’offre demande.",
    example: { file: "adapter-cv-offre-emploi", template: "agadir", alt: "Exemple de CV adapté à une offre de réceptionniste à Marrakech", doc: RECEPTIONIST },
    parts: [
      {
        title: "Avant et après",
        text: "Omar a travaillé deux ans à l’accueil d’un hôtel. Son ancien CV disait seulement : « Accueil et diverses tâches ». Pour une offre de réceptionniste, il écrit :",
        copy: RECEPTIONIST.experience[0].bullets,
      },
      {
        title: "À la main, en 4 étapes",
        steps: true,
        items: [
          "Lisez l’offre et notez les mots importants : outils, langues, tâches",
          "Écrivez le nom du poste sous votre nom, s’il correspond à ce que vous faites",
          "Dans chaque expérience, mettez en premier les lignes qui répondent à l’offre",
          "Reprenez les mots de l’offre, seulement quand c’est vrai pour vous",
        ],
      },
      {
        title: "Avec l’IA de Zeta CV",
        text: "C’est gratuit et sans inscription, jusqu’à 25 CV par jour.",
        steps: true,
        items: [
          "Importez votre CV, ou créez-le",
          "Collez l’offre d’emploi",
          "L’IA réécrit vos lignes, montre ce qu’elle a changé et ce que l’offre demande en plus",
          "Vous corrigez, puis vous téléchargez le PDF",
        ],
      },
      {
        title: "C’est quoi, un ATS ?",
        text: "C’est un logiciel que des entreprises utilisent pour lire et trier les CV. Il cherche les mots de l’offre. Un CV simple, avec du vrai texte et les bons mots, est plus facile à lire pour lui.",
      },
      {
        title: "À éviter",
        items: [
          "Copier toute l’offre dans le CV",
          "Ajouter une compétence que vous n’avez pas",
          "Oublier de changer le nom du poste d’une offre à l’autre",
        ],
      },
    ],
    questions: [
      [
        "Faut-il le refaire pour chaque offre ?",
        "Oui, pour les offres qui vous intéressent vraiment. Gardez un CV de base et faites une version par offre.",
      ],
      [
        "L’IA peut-elle inventer des choses ?",
        "Une IA peut se tromper. Zeta CV lui demande de rester sur ce que vous avez écrit et vous signale les lignes à vérifier. Relisez toujours avant d’envoyer.",
      ],
    ],
  },
  {
    path: "/ar/namoudaj-cv",
    lang: "ar",
    twin: "/exemple-cv-maroc",
    updated: "2026-12-31",
    title: "نموذج سيرة ذاتية المغرب PDF مجانًا",
    description:
      "نموذج سيرة ذاتية (CV) بسيط للمغرب بصيغة PDF مجانًا، بالعربية وبالفرنسية، مع نصوص جاهزة للنسخ وما يجب كتابته في كل جزء.",
    label: "نموذج سيرة ذاتية للمغرب",
    heading: "نموذج سيرة ذاتية (CV) للمغرب، مجانًا PDF",
    intro: "هذه سيرة ذاتية بسيطة وكاملة في صفحة واحدة. انظر إليها، وانسخ ما ينفعك، ثم أنشئ سيرتك.",
    example: { file: "namoudaj-cv", template: "agadir", alt: "نموذج سيرة ذاتية لمحاسبة في الدار البيضاء", doc: ACCOUNTANT_AR },
    parts: [
      {
        title: "النبذة في 3 جمل",
        text: "اذكر مهنتك وخبرتك وما تعرف فعله. تجنّب «طموح ونشيط»، فالجميع يكتبها.",
        copy: [ACCOUNTANT_AR.summary],
      },
      {
        title: "الخبرة بالأرقام",
        text: "ابدأ بأحدث عمل. لكل عمل 3 أسطر: ماذا تفعل، وبأي أداة، وكم.",
        copy: ACCOUNTANT_AR.experience[0].bullets,
      },
      {
        title: "بالعربية أم بالفرنسية؟",
        text: "اكتب سيرتك بلغة عرض العمل. كثير من العروض في المغرب مكتوبة بالفرنسية، لذلك من الأفضل أن تحضّر نسختين. هذه النبذة نفسها بالفرنسية:",
        copy: [ACCOUNTANT.summary],
      },
      {
        title: "ماذا تكتب، وبأي ترتيب",
        steps: true,
        items: [
          "الاسم والمهنة والمدينة والهاتف والبريد الإلكتروني",
          "نبذة من جملتين أو ثلاث",
          "الخبرات: من الأحدث إلى الأقدم",
          "التكوين: الدبلوم والمؤسسة والسنة",
          "المهارات: خصوصًا ما يطلبه العرض",
          "اللغات: بمستواك الحقيقي",
        ],
      },
      {
        title: "أخطاء تجنّبها",
        items: [
          "كتابة رقم البطاقة الوطنية أو العنوان الكامل: المدينة تكفي",
          "صفحتان عندما تكفي صفحة واحدة",
          "كتابة مهارة لا تستطيع إثباتها في المقابلة",
          "إرسال السيرة نفسها إلى كل العروض",
        ],
      },
    ],
    questions: [
      [
        "هل أضع صورة؟",
        "فقط إذا طلبها العرض أو إذا أردت ذلك. اختر صورة حديثة بخلفية فاتحة وبدون فلتر. كل تصاميم Zeta CV تعمل بصورة أو بدونها.",
      ],
      ["ليست لديّ خبرة، ماذا أكتب؟", "اكتب التداريب، ومساعدة العائلة في المحل، والعمل الصيفي، والجمعيات. اذكر أين ومتى وماذا كنت تفعل."],
      ["Word أم PDF؟", "أرسل PDF، لأنه يظهر بالشكل نفسه على كل الهواتف والحواسيب. Zeta CV ينشئ ملفات PDF وليس Word."],
    ],
  },
];

export const findGuide = (path: string): Guide | undefined => GUIDES.find((guide) => guide.path === path);

/** Where the page is in each language it exists in. */
export const inEachLanguage = ({ lang, path, twin }: Guide): Record<string, string> => ({
  [lang]: path,
  ...(twin && { [lang === "fr" ? "ar" : "fr"]: twin }),
});
