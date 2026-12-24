import { z } from "zod";

export const LanguageSchema = z.enum(["en", "fr", "ar"]);
export type ResumeLanguage = z.infer<typeof LanguageSchema>;

export const DirectionSchema = z.enum(["ltr", "rtl"]);
export type TextDirection = z.infer<typeof DirectionSchema>;

export const TemplateIdSchema = z.enum([
  "classic",
  "modern",
  "compact",
  "rabat",
  "settat",
  "casablanca",
  "agadir",
]);
export type TemplateId = z.infer<typeof TemplateIdSchema>;

/** Résumé sections a layout can place. `contact` only appears as a section in side panels. */
export const SectionKeySchema = z.enum([
  "contact",
  "summary",
  "experience",
  "projects",
  "education",
  "skills",
  "certifications",
  "languages",
]);
export type SectionKey = z.infer<typeof SectionKeySchema>;

export const ExperienceItemSchema = z.object({
  id: z.string(),
  role: z.string(),
  company: z.string(),
  location: z.string(),
  period: z.string(),
  bullets: z.array(z.string()),
});

export const ProjectItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  meta: z.string(),
  description: z.string(),
});

export const EducationItemSchema = z.object({
  id: z.string(),
  degree: z.string(),
  school: z.string(),
  location: z.string(),
  period: z.string(),
  details: z.string(),
});

export const SkillGroupSchema = z.object({
  group: z.string(),
  items: z.array(z.string()),
});

export const AiChangeSchema = z.object({
  section: z.string(),
  target: z.string(),
  original: z.string(),
  revised: z.string(),
  changeType: z.enum(["rewritten", "keyword_aligned", "embellished", "added"]),
  reason: z.string(),
  ungroundedClaim: z.boolean().optional(),
});

/** The options in change-level.ts. */
export const ChangeLevelSchema = z.union([z.literal(0), z.literal(2), z.literal(5)]);

/** One thing the job post asks for. */
export const JobAskSchema = z.object({
  /** As the job post writes it. */
  job: z.string(),
  /** The same in the language of the CV. */
  cv: z.string(),
  kind: z.enum(["tool", "task", "language", "diploma", "licence"]),
  /** Required, and not only welcome. */
  must: z.boolean(),
  /** The CV already proves a language, diploma or licence, in whatever words. */
  met: z.boolean(),
});
export type JobAsk = z.infer<typeof JobAskSchema>;

/** What the AI found in the job post, and how the CV compares. */
export const JobOfferSchema = z.object({
  title: z.string(),
  /** One of the trades in `SECTORS`. */
  sector: z.string(),
  field: z.enum(["same", "close", "different"]),
  asks: z.array(JobAskSchema),
  /** Ids of the jobs on the CV that are in the same or a close field. */
  fits: z.array(z.string()),
});
export type JobOffer = z.infer<typeof JobOfferSchema>;

/** Something left out of an adapted CV because it says nothing to this employer. */
export const HiddenPartSchema = z.object({
  section: z.enum(["experience", "projects", "education", "skills"]),
  /** The job, project or school it belongs to, or the title of the skill group. */
  id: z.string(),
  /** As it would appear on the adapted CV. */
  text: z.string(),
  /** The user's own words for it. */
  original: z.array(z.string()),
  project: ProjectItemSchema.optional(),
});
export type HiddenPart = z.infer<typeof HiddenPartSchema>;

/**
 * A picture held in the CV itself. The PDF maker would open a web address, so those are refused.
 * About 1.5 MB, far more than the cropped photo needs.
 */
const PhotoSchema = z
  .string()
  .max(2_000_000)
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/);

export const ResumeBasicsSchema = z.object({
  name: z.string(),
  headline: z.string(),
  location: z.string(),
  phone: z.string(),
  email: z.string(),
  links: z.array(z.string()),
  /** Losing a damaged photo is better than losing the whole CV. */
  photoDataUrl: PhotoSchema.optional().catch(undefined),
});

export const ResumeDocumentSchema = z.object({
  language: LanguageSchema,
  direction: DirectionSchema,
  basics: ResumeBasicsSchema,
  summary: z.string(),
  experience: z.array(ExperienceItemSchema),
  projects: z.array(ProjectItemSchema),
  education: z.array(EducationItemSchema),
  skills: z.array(SkillGroupSchema),
  languages: z.array(z.string()),
  certifications: z.array(z.string()),
  targetKeywordsMatched: z.array(z.string()),
  aiChanges: z.array(AiChangeSchema),
  /** Set once the user moves a section. Until then each layout uses its own order. */
  sectionOrder: z.array(SectionKeySchema).optional().catch(undefined),
  /** Parts of a CV started from blank whose empty fields stay visible until they are filled in. */
  openBlanks: z.array(z.enum(["header", "summary"])).optional().catch(undefined),
});

export type ResumeDocument = z.infer<typeof ResumeDocumentSchema>;
export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;
export type ProjectItem = z.infer<typeof ProjectItemSchema>;
export type EducationItem = z.infer<typeof EducationItemSchema>;
export type SkillGroup = z.infer<typeof SkillGroupSchema>;
export type AiChange = z.infer<typeof AiChangeSchema>;

/**
 * What the AI returns when it copies an uploaded CV into the form.
 * Every object has `additionalProperties: false` and every property in `required` for
 * Groq strict json_schema mode AND Gemini structured output compatibility.
 */
export const LLM_RESUME_JSON_SCHEMA = {
  name: "resume_document",
  schema: {
    type: "object",
    additionalProperties: false,
    required: [
      "language",
      "direction",
      "basics",
      "summary",
      "experience",
      "projects",
      "education",
      "skills",
      "languages",
      "certifications",
    ],
    properties: {
      language: { type: "string", enum: ["en", "fr", "ar"] },
      direction: { type: "string", enum: ["ltr", "rtl"] },
      basics: {
        type: "object",
        additionalProperties: false,
        required: ["name", "headline", "location", "phone", "email", "links"],
        properties: {
          name: { type: "string" },
          headline: { type: "string" },
          location: { type: "string" },
          phone: { type: "string" },
          email: { type: "string" },
          links: { type: "array", items: { type: "string" } },
        },
      },
      summary: { type: "string" },
      experience: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "role", "company", "location", "period", "bullets"],
          properties: {
            id: { type: "string" },
            role: { type: "string" },
            company: { type: "string" },
            location: { type: "string" },
            period: { type: "string" },
            bullets: { type: "array", items: { type: "string" } },
          },
        },
      },
      projects: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "name", "meta", "description"],
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            meta: { type: "string" },
            description: { type: "string" },
          },
        },
      },
      education: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "degree", "school", "location", "period", "details"],
          properties: {
            id: { type: "string" },
            degree: { type: "string" },
            school: { type: "string" },
            location: { type: "string" },
            period: { type: "string" },
            details: { type: "string" },
          },
        },
      },
      skills: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["group", "items"],
          properties: {
            group: { type: "string" },
            items: { type: "array", items: { type: "string" } },
          },
        },
      },
      languages: { type: "array", items: { type: "string" } },
      certifications: { type: "array", items: { type: "string" } },
    },
  },
} as const;

export const SAMPLE_RESUME_EN: ResumeDocument = {
  language: "en",
  direction: "ltr",
  basics: {
    name: "Youssef Benali",
    headline: "Senior Full-Stack Software Engineer",
    location: "Casablanca, Morocco",
    phone: "+212 6 12 34 56 78",
    email: "youssef.benali@example.com",
    links: ["linkedin.com/in/youssef-benali", "github.com/ybenali"],
  },
  summary:
    "Full-stack engineer with 6+ years building high-throughput TypeScript, Next.js, and PostgreSQL web platforms. Reduced checkout latency by 42%, scaled APIs to 18M monthly requests, and led a 5-engineer team delivering multilingual SaaS products across Europe and MENA.",
  experience: [
    {
      id: "exp-1",
      role: "Senior Software Engineer",
      company: "AtlasPay Technologies",
      location: "Casablanca (Hybrid)",
      period: "Jan 2023 – Present",
      bullets: [
        "Architected an idempotent payment settlement pipeline using Next.js, Node.js, and PostgreSQL, processing $2.4M/month with 99.98% uptime.",
        "Cut p95 API latency by 42% (from 680ms to 395ms) by introducing Redis read-through caching and covering B-tree indexes.",
        "Led migration of legacy CRA dashboard to Next.js App Router, reducing initial JS bundle size by 38% and lifting Lighthouse score to 97.",
        "Mentored 4 engineers through architecture RFCs, automated Playwright E2E gates, and strict CI/CD code review standards.",
      ],
    },
    {
      id: "exp-2",
      role: "Full-Stack Developer",
      company: "NordicCloud Solutions",
      location: "Remote (Paris / Casablanca)",
      period: "Mar 2020 – Dec 2022",
      bullets: [
        "Built a real-time analytics console in React, TypeScript, and GraphQL serving 1,400+ enterprise seats across France and Belgium.",
        "Automated PDF invoice and compliance report generation with clean selectable text, eliminating 14 hours/week of manual ops work.",
        "Designed role-based access control (RBAC) and SSO via OAuth 2.0 / OIDC, passing SOC 2 Type II audit with zero critical findings.",
      ],
    },
    {
      id: "exp-3",
      role: "Software Engineer",
      company: "Medina Digital Lab",
      location: "Rabat",
      period: "Jul 2018 – Feb 2020",
      bullets: [
        "Shipped bilingual (FR/AR) e-commerce storefronts with full RTL support, increasing mobile conversion rate by 19% in Q4 2019.",
        "Integrated local payment gateways and automated transactional email pipelines using Docker, Python, and AWS SQS.",
      ],
    },
  ],
  projects: [
    {
      id: "proj-1",
      name: "ZetaDocs CLI",
      meta: "TypeScript · Open Source · 1.2k GitHub stars",
      description:
        "Structured JSON-to-document generator featuring automated pagination, static font embedding, and ATS text-layer validation.",
    },
  ],
  education: [
    {
      id: "edu-1",
      degree: "M.Sc. in Computer Science & Distributed Systems",
      school: "ENSIAS — Mohammed V University",
      location: "Rabat",
      period: "2015 – 2018",
      details:
        "Graduated with honors. Thesis on bilingual information retrieval and Arabic morphological indexing.",
    },
  ],
  skills: [
    { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "SQL", "HTML/CSS"] },
    { group: "Frontend", items: ["React", "Next.js (App Router)", "Tailwind CSS", "Playwright", "WCAG"] },
    { group: "Backend & Data", items: ["Node.js", "FastAPI", "PostgreSQL", "Redis", "GraphQL", "REST APIs"] },
    { group: "Cloud & DevOps", items: ["AWS (ECS, S3, SQS)", "Docker", "GitHub Actions", "CI/CD", "OpenTelemetry"] },
  ],
  languages: ["English (Fluent)", "French (Fluent)", "Arabic (Native)"],
  certifications: [],
  targetKeywordsMatched: ["TypeScript", "Next.js", "PostgreSQL", "AWS", "CI/CD"],
  aiChanges: [],
};

export const SAMPLE_RESUME_FR: ResumeDocument = {
  language: "fr",
  direction: "ltr",
  basics: {
    name: "Youssef Benali",
    headline: "Ingénieur Logiciel Full-Stack Senior",
    location: "Casablanca, Maroc",
    phone: "+212 6 12 34 56 78",
    email: "youssef.benali@example.com",
    links: ["linkedin.com/in/youssef-benali", "github.com/ybenali"],
  },
  summary:
    "Ingénieur full-stack fort de 6+ ans d’expérience dans la conception de plateformes SaaS à fort trafic (TypeScript, Next.js, PostgreSQL). Réduction de la latence API de 42 %, encadrement d’une équipe de 5 ingénieurs et déploiement de produits multilingues (FR/EN/AR) en Europe et en région MENA.",
  experience: [
    {
      id: "exp-1",
      role: "Ingénieur Logiciel Senior",
      company: "AtlasPay Technologies",
      location: "Casablanca (Hybride)",
      period: "Janv. 2023 – Présent",
      bullets: [
        "Conception d’un pipeline de règlement de paiements idempotent (Next.js, Node.js, PostgreSQL) traitant 2,4 M€/mois avec 99,98 % de disponibilité.",
        "Réduction de la latence API p95 de 42 % (680 ms → 395 ms) grâce à un cache Redis et à l’optimisation d’index B-tree.",
        "Migration de l’application historique vers Next.js App Router : poids JS initial réduit de 38 % et score Lighthouse porté à 97.",
        "Encadrement de 4 développeurs : revues d’architecture, tests E2E Playwright automatisés et normes CI/CD exigeantes.",
      ],
    },
    {
      id: "exp-2",
      role: "Développeur Full-Stack",
      company: "NordicCloud Solutions",
      location: "Télétravail (Paris / Casablanca)",
      period: "Mars 2020 – Déc. 2022",
      bullets: [
        "Développement d’un tableau de bord analytique temps réel (React, TypeScript, GraphQL) utilisé par 1 400+ comptes entreprises en France et Belgique.",
        "Automatisation de la génération de factures PDF structurées et sélectionnables, économisant 14 heures d’opérations manuelles par semaine.",
        "Mise en place du contrôle d’accès basé sur les rôles (RBAC) et SSO OAuth 2.0 / OIDC ; audit SOC 2 Type II validé sans réserve critique.",
      ],
    },
  ],
  projects: [
    {
      id: "proj-1",
      name: "ZetaDocs CLI",
      meta: "TypeScript · Open Source · 1,2k étoiles GitHub",
      description:
        "Générateur de documents à partir de JSON structuré avec pagination automatique, intégration de polices statiques et validation de lecture ATS.",
    },
  ],
  education: [
    {
      id: "edu-1",
      degree: "Diplôme d’Ingénieur en Informatique & Systèmes Distribués",
      school: "ENSIAS — Université Mohammed V",
      location: "Rabat",
      period: "2015 – 2018",
      details:
        "Mention Très Bien. Mémoire sur la recherche d’information bilingue et l’indexation morphologique de l’arabe.",
    },
  ],
  skills: [
    { group: "Langages", items: ["TypeScript", "JavaScript", "Python", "SQL", "HTML/CSS"] },
    { group: "Frontend", items: ["React", "Next.js (App Router)", "Tailwind CSS", "Playwright", "WCAG"] },
    { group: "Backend & Données", items: ["Node.js", "FastAPI", "PostgreSQL", "Redis", "GraphQL", "API REST"] },
    { group: "Cloud & DevOps", items: ["AWS (ECS, S3, SQS)", "Docker", "GitHub Actions", "CI/CD"] },
  ],
  languages: ["Français (Courant)", "Anglais (Courant)", "Arabe (Langue maternelle)"],
  certifications: [],
  targetKeywordsMatched: ["TypeScript", "Next.js", "PostgreSQL", "CI/CD"],
  aiChanges: [],
};

export const SAMPLE_RESUME_AR: ResumeDocument = {
  language: "ar",
  direction: "rtl",
  basics: {
    name: "يوسف بنعلي",
    headline: "مهندس برمجيات متكامل أول (Full-Stack)",
    location: "الدار البيضاء، المغرب",
    phone: "+212 6 12 34 56 78",
    email: "youssef.benali@example.com",
    links: ["linkedin.com/in/youssef-benali", "github.com/ybenali"],
  },
  summary:
    "مهندس برمجيات متكامل بخبرة تزيد عن 6 سنوات في بناء منصات الويب عالية الأداء باستخدام TypeScript وNext.js وPostgreSQL. ساهمت في خفض زمن استجابة واجهات البرمجة بنسبة 42%، وقيادة فريق من 5 مهندسين لإطلاق منتجات SaaS متعددة اللغات في أوروبا والشرق الأوسط وشمال أفريقيا.",
  experience: [
    {
      id: "exp-1",
      role: "مهندس برمجيات أول",
      company: "AtlasPay Technologies",
      location: "الدار البيضاء (عمل هجين)",
      period: "يناير 2023 – الآن",
      bullets: [
        "تصميم وتطوير نظام تسوية مدفوعات موثوق باستخدام Next.js وNode.js وPostgreSQL لمعالجة 2.4 مليون دولار شهرياً بنسبة توفر 99.98%.",
        "خفض زمن استجابة API عند المئين p95 بنسبة 42% (من 680ms إلى 395ms) عبر التخزين المؤقت باستخدام Redis وتحسين فهارس B-tree.",
        "قيادة ترقية لوحة التحكم إلى Next.js App Router مما قلّل حجم حزمة JavaScript الأولية بنسبة 38% ورفع تقييم Lighthouse إلى 97.",
        "توجيه 4 مهندسين عبر مراجعات البنية المعمارية واختبارات Playwright الشاملة ومعايير CI/CD الصارمة.",
      ],
    },
    {
      id: "exp-2",
      role: "مطور برمجيات متكامل",
      company: "NordicCloud Solutions",
      location: "عن بُعد (باريس / الدار البيضاء)",
      period: "مارس 2020 – ديسمبر 2022",
      bullets: [
        "بناء لوحة تحليلات فورية باستخدام React وTypeScript وGraphQL تخدم أكثر من 1,400 مستخدم مؤسسي في فرنسا وبلجيكا.",
        "أتمتة إنشاء فواتير PDF وتقارير الامتثال بنص قابل للتحديد والبحث، مما وفّر 14 ساعة أسبوعياً من العمل اليدوي.",
        "تطبيق نظام صلاحيات RBAC وتسجيل الدخول الموحد عبر OAuth 2.0 / OIDC واجتياز تدقيق SOC 2 Type II بدون ملاحظات حرجة.",
      ],
    },
  ],
  projects: [
    {
      id: "proj-1",
      name: "ZetaDocs CLI",
      meta: "TypeScript · مفتوح المصدر · 1.2k نجمة على GitHub",
      description:
        "أداة لتحويل بيانات JSON المهيكلة إلى مستندات احترافية مع توزيع تلقائي للصفحات والتحقق من توافق أنظمة ATS.",
    },
  ],
  education: [
    {
      id: "edu-1",
      degree: "ماجستير هندسة الحاسوب والأنظمة الموزعة",
      school: "ENSIAS — جامعة محمد الخامس",
      location: "الرباط",
      period: "2015 – 2018",
      details:
        "التخرج بمرتبة الشرف. رسالة التخرج حول استرجاع المعلومات ثنائي اللغة وفهرسة النصوص العربية.",
    },
  ],
  skills: [
    { group: "لغات البرمجة", items: ["TypeScript", "JavaScript", "Python", "SQL", "HTML/CSS"] },
    { group: "الواجهات الأمامية", items: ["React", "Next.js", "Tailwind CSS", "Playwright", "WCAG"] },
    { group: "الأنظمة الخلفية", items: ["Node.js", "FastAPI", "PostgreSQL", "Redis", "GraphQL", "REST APIs"] },
    { group: "السحابة والتشغيل", items: ["AWS (ECS, S3, SQS)", "Docker", "GitHub Actions", "CI/CD"] },
  ],
  languages: ["العربية (اللغة الأم)", "الفرنسية (طلاقة)", "الإنجليزية (طلاقة)"],
  certifications: [],
  targetKeywordsMatched: ["TypeScript", "Next.js", "PostgreSQL", "CI/CD"],
  aiChanges: [],
};

export const SAMPLE_RESUMES: Record<ResumeLanguage, ResumeDocument> = {
  en: SAMPLE_RESUME_EN,
  fr: SAMPLE_RESUME_FR,
  ar: SAMPLE_RESUME_AR,
};
