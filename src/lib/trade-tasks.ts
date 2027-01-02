import type { Trade } from "./answers";
import type { ResumeLanguage } from "./schema";

type Line = Record<ResumeLanguage, string>;

const WELCOME: Line = { fr: "Accueil des clients", en: "Welcoming customers", ar: "استقبال الزبائن" };
const VISITORS: Line = { fr: "Accueil des visiteurs", en: "Welcoming visitors", ar: "استقبال الزوار" };
const PHONE: Line = { fr: "Réponse au téléphone", en: "Answering the phone", ar: "الرد على الهاتف" };
const APPOINTMENTS: Line = { fr: "Prise de rendez-vous", en: "Booking appointments", ar: "تحديد المواعيد" };
const SHELVES: Line = { fr: "Mise en rayon", en: "Stocking shelves", ar: "ترتيب السلع في الرفوف" };
const GOODS: Line = { fr: "Réception de la marchandise", en: "Receiving goods", ar: "استلام السلع" };
const INVENTORY: Line = { fr: "Inventaire du stock", en: "Counting stock", ar: "جرد المخزون" };
const LOADING: Line = { fr: "Chargement et déchargement", en: "Loading and unloading", ar: "الشحن والتفريغ" };
const PAYMENTS: Line = { fr: "Encaissement", en: "Taking payments", ar: "استلام الأداءات" };

/**
 * What people usually do in each job, to tick instead of to write. A ticked line goes on the CV word
 * for word, so each one is a single plain fact: no figure, no quality, nothing that sounds higher.
 */
const TASKS: Record<Trade, Record<string, Line>> = {
  sales: {
    welcome: WELCOME,
    advise: { fr: "Conseil aux clients", en: "Advising customers", ar: "إرشاد الزبائن ونصحهم" },
    sell: { fr: "Vente en magasin", en: "Selling in a shop", ar: "البيع في المحل" },
    pay: PAYMENTS,
    shelves: SHELVES,
    goods: GOODS,
    inventory: INVENTORY,
    online: { fr: "Commandes sur WhatsApp ou Instagram", en: "Orders on WhatsApp or Instagram", ar: "تلقي الطلبات عبر واتساب أو إنستغرام" },
  },
  till: {
    welcome: WELCOME,
    scan: { fr: "Passage des articles en caisse", en: "Scanning items at the till", ar: "تمرير المشتريات على الصندوق" },
    cash: { fr: "Encaissement en espèces", en: "Taking cash payments", ar: "استلام الأداء نقدًا" },
    card: { fr: "Encaissement par carte", en: "Taking card payments", ar: "استلام الأداء بالبطاقة البنكية" },
    close: { fr: "Comptage et fermeture de la caisse", en: "Counting and closing the till", ar: "عدّ الصندوق وإغلاقه" },
    refunds: { fr: "Échanges et remboursements", en: "Exchanges and refunds", ar: "استبدال السلع وإرجاع المبالغ" },
    invoices: { fr: "Établissement de factures", en: "Writing invoices", ar: "إعداد الفواتير" },
    shelves: SHELVES,
  },
  reception: {
    visitors: VISITORS,
    phone: PHONE,
    appointments: APPOINTMENTS,
    direct: { fr: "Orientation des visiteurs", en: "Directing visitors", ar: "توجيه الزوار" },
    guests: { fr: "Arrivées et départs des clients à l’hôtel", en: "Checking hotel guests in and out", ar: "تسجيل وصول نزلاء الفندق ومغادرتهم" },
    bookings: { fr: "Prise de réservations", en: "Taking bookings", ar: "تسجيل الحجوزات" },
    mail: { fr: "Tri et remise du courrier", en: "Sorting and handing out mail", ar: "فرز البريد وتسليمه" },
    email: { fr: "Réponse aux e-mails", en: "Answering emails", ar: "الرد على الرسائل الإلكترونية" },
  },
  waiter: {
    seat: { fr: "Accueil et placement des clients", en: "Welcoming and seating customers", ar: "استقبال الزبائن وإجلاسهم" },
    orders: { fr: "Prise de commandes", en: "Taking orders", ar: "أخذ الطلبات" },
    serve: { fr: "Service en salle ou en terrasse", en: "Serving tables", ar: "خدمة الطاولات" },
    drinks: { fr: "Préparation des cafés et boissons", en: "Making coffee and drinks", ar: "تحضير القهوة والمشروبات" },
    pay: PAYMENTS,
    tables: { fr: "Mise en place des tables", en: "Setting tables", ar: "تجهيز الطاولات" },
    takeaway: { fr: "Commandes à emporter", en: "Takeaway orders", ar: "تحضير الطلبات الخارجية" },
    clean: { fr: "Nettoyage de la salle", en: "Cleaning the dining room", ar: "تنظيف القاعة" },
  },
  calls: {
    incoming: { fr: "Réception d’appels", en: "Taking incoming calls", ar: "استقبال المكالمات" },
    outgoing: { fr: "Émission d’appels", en: "Making outgoing calls", ar: "إجراء المكالمات" },
    answer: { fr: "Réponse aux questions des clients", en: "Answering customers’ questions", ar: "الإجابة عن أسئلة الزبائن" },
    complaints: { fr: "Traitement des réclamations", en: "Handling complaints", ar: "معالجة الشكايات" },
    sell: { fr: "Vente par téléphone", en: "Selling by phone", ar: "البيع عبر الهاتف" },
    appointments: APPOINTMENTS,
    records: { fr: "Saisie des fiches clients", en: "Entering customer records", ar: "إدخال بيانات الزبائن" },
    chat: { fr: "Réponse par chat ou e-mail", en: "Answering by chat or email", ar: "الرد عبر الدردشة أو البريد الإلكتروني" },
  },
  office: {
    data: { fr: "Saisie de données", en: "Data entry", ar: "إدخال البيانات" },
    filing: { fr: "Classement de documents", en: "Filing documents", ar: "ترتيب الوثائق وحفظها" },
    letters: { fr: "Rédaction de courriers", en: "Writing letters", ar: "تحرير المراسلات" },
    phone: PHONE,
    visitors: VISITORS,
    appointments: APPOINTMENTS,
    invoices: { fr: "Établissement de factures et de devis", en: "Preparing invoices and quotes", ar: "إعداد الفواتير وعروض الأثمان" },
    excel: { fr: "Tableaux sur Excel", en: "Excel spreadsheets", ar: "إعداد جداول Excel" },
  },
  delivery: {
    parcels: { fr: "Livraison de colis", en: "Delivering parcels", ar: "توصيل الطرود" },
    meals: { fr: "Livraison de repas", en: "Delivering meals", ar: "توصيل الوجبات" },
    round: { fr: "Préparation de la tournée", en: "Planning the delivery round", ar: "تنظيم جولة التوصيل" },
    loading: LOADING,
    pay: { fr: "Encaissement à la livraison", en: "Taking payment on delivery", ar: "استلام الأداء عند التوصيل" },
    call: { fr: "Appel des clients avant la livraison", en: "Calling customers before delivery", ar: "الاتصال بالزبائن قبل التوصيل" },
    notes: { fr: "Bons de livraison à faire signer", en: "Getting delivery notes signed", ar: "توقيع وصولات التسليم" },
    vehicle: { fr: "Entretien de la moto ou du véhicule", en: "Looking after the motorbike or vehicle", ar: "العناية بالدراجة النارية أو المركبة" },
  },
  driver: {
    people: { fr: "Transport de personnes", en: "Driving passengers", ar: "نقل الأشخاص" },
    goods: { fr: "Transport de marchandises", en: "Transporting goods", ar: "نقل البضائع" },
    staff: { fr: "Transport du personnel", en: "Driving staff to work", ar: "نقل المستخدمين" },
    school: { fr: "Transport scolaire", en: "School transport", ar: "النقل المدرسي" },
    towns: { fr: "Trajets entre villes", en: "Trips between towns", ar: "الرحلات بين المدن" },
    loading: LOADING,
    check: { fr: "Contrôle du véhicule avant le départ", en: "Checking the vehicle before leaving", ar: "فحص المركبة قبل الانطلاق" },
    upkeep: { fr: "Entretien courant du véhicule", en: "Basic vehicle upkeep", ar: "الصيانة العادية للمركبة" },
  },
  cook: {
    prepare: { fr: "Préparation des ingrédients", en: "Preparing ingredients", ar: "تحضير المكونات" },
    moroccan: { fr: "Cuisine marocaine", en: "Moroccan cooking", ar: "الطبخ المغربي" },
    grill: { fr: "Grillades", en: "Grilling", ar: "المشويات" },
    fast: { fr: "Pizzas et sandwichs", en: "Pizzas and sandwiches", ar: "البيتزا والساندويتشات" },
    pastry: { fr: "Pâtisserie et pain", en: "Pastries and bread", ar: "الحلويات والخبز" },
    plates: { fr: "Dressage des assiettes", en: "Plating dishes", ar: "تنسيق الأطباق" },
    stock: { fr: "Réception et rangement des produits", en: "Receiving and storing food", ar: "استلام المواد الغذائية وتخزينها" },
    clean: { fr: "Nettoyage de la cuisine", en: "Cleaning the kitchen", ar: "تنظيف المطبخ" },
  },
  stock: {
    goods: GOODS,
    check: { fr: "Contrôle des livraisons", en: "Checking deliveries", ar: "مراقبة السلع المستلمة" },
    store: { fr: "Rangement du dépôt", en: "Putting stock away", ar: "ترتيب المستودع" },
    orders: { fr: "Préparation de commandes", en: "Preparing orders", ar: "تحضير الطلبيات" },
    loading: LOADING,
    inventory: INVENTORY,
    forklift: { fr: "Conduite de chariot élévateur", en: "Driving a forklift", ar: "سياقة الرافعة الشوكية" },
    computer: { fr: "Saisie du stock sur ordinateur", en: "Recording stock on a computer", ar: "تسجيل المخزون على الحاسوب" },
  },
  security: {
    watch: { fr: "Surveillance des lieux", en: "Watching the premises", ar: "مراقبة المكان" },
    entry: { fr: "Contrôle des entrées et sorties", en: "Checking people in and out", ar: "مراقبة الدخول والخروج" },
    rounds: { fr: "Rondes", en: "Patrols", ar: "جولات المراقبة" },
    cameras: { fr: "Surveillance par caméras", en: "Watching security cameras", ar: "المراقبة بالكاميرات" },
    visitors: { fr: "Accueil et orientation des visiteurs", en: "Welcoming and directing visitors", ar: "استقبال الزوار وتوجيههم" },
    log: { fr: "Tenue du registre", en: "Keeping the log book", ar: "مسك السجل" },
    keys: { fr: "Ouverture et fermeture du site", en: "Opening and closing the site", ar: "فتح الموقع وإغلاقه" },
    night: { fr: "Travail de nuit", en: "Night work", ar: "العمل الليلي" },
  },
  cleaning: {
    offices: { fr: "Nettoyage de bureaux", en: "Cleaning offices", ar: "تنظيف المكاتب" },
    homes: { fr: "Ménage dans des maisons", en: "Cleaning homes", ar: "تنظيف المنازل" },
    rooms: { fr: "Nettoyage de chambres d’hôtel", en: "Cleaning hotel rooms", ar: "تنظيف غرف الفنادق" },
    bathrooms: { fr: "Nettoyage des sanitaires", en: "Cleaning bathrooms", ar: "تنظيف المرافق الصحية" },
    floors: { fr: "Lavage des sols et des vitres", en: "Washing floors and windows", ar: "غسل الأرضيات والنوافذ" },
    laundry: { fr: "Lessive et repassage", en: "Laundry and ironing", ar: "الغسيل والكي" },
    rubbish: { fr: "Sortie des poubelles", en: "Taking out the rubbish", ar: "إخراج النفايات" },
    products: { fr: "Suivi des produits d’entretien", en: "Keeping track of cleaning products", ar: "تتبع مواد التنظيف" },
  },
};

/** The work itself, for somebody who did it as an intern or to help: nobody gave them the title. */
export const WORK: Record<Trade, Line> = {
  sales: { fr: "Vente", en: "Sales", ar: "البيع" },
  till: { fr: "Tenue de caisse", en: "Till work", ar: "العمل على الصندوق" },
  reception: { fr: "Accueil", en: "Reception", ar: "الاستقبال" },
  waiter: { fr: "Service en salle", en: "Waiting tables", ar: "خدمة الطاولات" },
  calls: { fr: "Travail en centre d’appel", en: "Call centre work", ar: "العمل بمركز اتصال" },
  office: { fr: "Travail de bureau", en: "Office work", ar: "العمل المكتبي" },
  delivery: { fr: "Livraison", en: "Deliveries", ar: "التوصيل" },
  driver: { fr: "Conduite", en: "Driving", ar: "السياقة" },
  cook: { fr: "Cuisine", en: "Cooking", ar: "الطبخ" },
  stock: { fr: "Travail en dépôt", en: "Warehouse work", ar: "العمل بالمستودع" },
  security: { fr: "Surveillance", en: "Security", ar: "الحراسة" },
  cleaning: { fr: "Entretien des locaux", en: "Cleaning", ar: "التنظيف" },
};

const same = (name: string): Line => ({ fr: name, en: name, ar: name });
/** What somebody can do without having had a job. */
const ABILITIES = {
  excel: same("Excel"),
  word: same("Word"),
  canva: same("Canva"),
  maps: same("Google Maps"),
  typing: { fr: "Saisie sur ordinateur", en: "Typing on a computer", ar: "الكتابة على الحاسوب" },
  social: { fr: "Réseaux sociaux", en: "Social media", ar: "شبكات التواصل الاجتماعي" },
  photos: { fr: "Photos et vidéos au téléphone", en: "Phone photos and videos", ar: "التصوير بالهاتف" },
  online: { fr: "Vente en ligne", en: "Selling online", ar: "البيع عبر الإنترنت" },
  change: { fr: "Calcul et rendu de monnaie", en: "Counting money and giving change", ar: "الحساب وردّ الصرف" },
  car: { fr: "Permis B (voiture)", en: "Driving licence (B, car)", ar: "رخصة السياقة B (سيارة)" },
  moto: { fr: "Permis A (moto)", en: "Driving licence (A, motorbike)", ar: "رخصة السياقة A (دراجة نارية)" },
  truck: { fr: "Permis C (camion)", en: "Driving licence (C, truck)", ar: "رخصة السياقة C (شاحنة)" },
  repairs: { fr: "Petites réparations", en: "Small repairs", ar: "الإصلاحات البسيطة" },
  lifting: { fr: "Port de charges", en: "Carrying heavy loads", ar: "حمل الأثقال" },
  aid: { fr: "Premiers secours", en: "First aid", ar: "الإسعافات الأولية" },
  cooking: { fr: "Cuisine marocaine", en: "Moroccan cooking", ar: "الطبخ المغربي" },
  pastry: { fr: "Pâtisserie", en: "Baking", ar: "الحلويات" },
  coffee: { fr: "Préparation du café", en: "Making coffee", ar: "تحضير القهوة" },
  cleaning: { fr: "Ménage", en: "Cleaning", ar: "التنظيف" },
  ironing: { fr: "Repassage", en: "Ironing", ar: "الكي" },
} satisfies Record<string, Line>;

const USEFUL: Record<Trade, (keyof typeof ABILITIES)[]> = {
  sales: ["change", "online", "social", "photos", "canva", "excel", "car"],
  till: ["change", "excel", "word", "typing", "online"],
  reception: ["word", "excel", "typing", "social", "canva", "car"],
  waiter: ["change", "coffee", "cooking", "pastry", "cleaning", "moto"],
  calls: ["typing", "word", "excel", "online", "social"],
  office: ["word", "excel", "typing", "canva", "social", "car"],
  delivery: ["moto", "car", "maps", "change", "lifting", "repairs"],
  driver: ["car", "truck", "moto", "maps", "repairs", "lifting", "aid"],
  cook: ["cooking", "pastry", "coffee", "cleaning", "change"],
  stock: ["lifting", "excel", "typing", "car", "repairs"],
  security: ["aid", "car", "moto", "typing", "lifting"],
  cleaning: ["cleaning", "ironing", "cooking", "lifting", "repairs", "car"],
};

/** A line to tick. The id names its list too, so a tick never moves to another job. */
export interface TickLine {
  id: string;
  text: Line;
}
export const tasksOf = (trade: Trade): TickLine[] =>
  Object.entries(TASKS[trade]).map(([id, text]) => ({ id: `${trade}-${id}`, text }));
/** For a job that is not on our list. */
const ANYWHERE: (keyof typeof ABILITIES)[] = ["excel", "word", "typing", "social", "car", "moto"];
export const abilitiesFor = (trade: Trade | null): TickLine[] =>
  (trade ? USEFUL[trade] : ANYWHERE).map((id) => ({ id: `can-${id}`, text: ABILITIES[id] }));
