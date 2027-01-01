// Static site data split from App.tsx (images, committees, hero, links).
export const heroGroup = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/hero-group.webp?v=20270101";
export const sliderDeparture = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/slider-departure.webp?v=20261226";
export const sliderOrganization = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/slider-organization.webp?v=20261226";
export const sliderLab = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/slider-lab.webp?v=20261228";
export const sliderPharmacyWindow = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/slider-pharmacy-window.webp?v=20261226";
export const committeeExplore = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-explore.webp?v=20261226";
export const committeePublicity = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-publicity.webp?v=20261226";
export const committeeClinics = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-clinics.webp?v=20261226";
export const committeeInfection = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-infection.webp?v=20261226";
export const committeeDoctors = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-doctors.webp?v=20261226";
export const committeeOrganization = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-organization.webp?v=20261226";
export const committeeLab = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-lab.webp?v=20261228";
export const committeePharmacy = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-pharmacy.webp?v=20261226";
export const committeeAwareness = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-awareness.webp?v=20261226";
export const committeeMedia = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-media.webp?v=20261226";
export const committeeChildren = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-children.webp?v=20261226";
export const committeeWorkshop = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-workshop.webp?v=20261226";
export const committeeDental = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-dental.webp?v=20261226";
export const committeeHr = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-hr.webp?v=20261226";
export const aboutConvoy = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/about-convoy.webp?v=20261226";
export const helpVolunteer = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/help-volunteer.webp?v=20261226";
export const helpDonate = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/help-donate.webp?v=20261226";
export const helpSponsor = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/help-sponsor.webp?v=20261226";
export const newsCampAila = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/news-camp-aila.webp?v=20261226";
export const newsRemontada = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/news-remontada.webp?v=20261229";
export const branchLogo = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/logo.png?v=20261226";
export const sameeLogo = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/samee-alqawafel.webp?v=20261226";
export const committeesOverview = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committees-overview.webp?v=20261227";


// نسخة موبايل 480px من نفس صورة الـWorker (WebP) — المتصفح يختار حسب الشاشة
export const imgSrcSet = (src: string) =>
  src.includes("/img/") && src.includes(".webp")
    ? `${src.replace(".webp", "-480.webp")} 480w, ${src} 800w`
    : undefined;

export const ICONS = {
  home: "M3 10.5 12 3l9 7.5M5 9.8V21h14V9.8",
  calendar:
    "M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM4 10h16M8 3v4M16 3v4",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  message:
    "M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5Z",
  user: "M19 20v-1.5c0-2.2-2-4-4.5-4h-5C7 14.5 5 16.3 5 18.5V20M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10.3 21a2 2 0 0 0 3.4 0",
  check: "M4 12.5 9.5 18 20 6.5",
  heart:
    "M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6.2a5 5 0 1 1 7.5 6.4Z",
  shield: "M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  sparkles:
    "M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1",
  arrow: "M19 12H5M11 6l-6 6 6 6",
  phone:
    "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z",
  download: "M12 3v12M7 10l5 5 5-5M4 21h16",
  mail: "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm1 1 7 6 7-6",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z",
  pencil: "M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3Z",
};

export const COMMITTEE_LABELS: Record<string,string> = {
  "حفلة الأطفال (كيدزينيا)": "حفلة الأطفال (كيدزينيا — أنشطة أطفال)",
};
export const committeeLabel = (c:string)=>COMMITTEE_LABELS[c]??c;

export const COMMITTEE_DESCRIPTIONS: Record<string, string> = {
  "استكشاف وتغذية":
    "بتزور القرية قبل القافلة عشان تعرف احتياجها، وبتتابع تغذية الحالات والأطفال",
  "الدعاية": "بتعرّف أهل القرية بالقافلة وميعادها قبل النزول",
  "العيادات": "بتجهز أماكن الكشف وبتساعد الدكاترة وقت الشغل",
  "مكافحة العدوى (الانفكشن)": "بتتابع إجراءات منع العدوى وسلامة الشغل جوه القافلة",
  "دكاترة": "بيكشفوا على الحالات في عيادات القافلة وبيتابعوها",
  "تنظيم": "بيستقبلوا الحالات وبينظموا التذاكر وحركة اليوم",
  "المعمل": "بيعمل التحاليل في القافلة وبيطلع نتايجها",
  "الصيدلية": "بتجهز العلاج وبتصرفه للحالات بعد الكشف",
  "التوعية والفحص المبدئي": "بتقدم رسائل صحية وقياسات وفحص مبدئي للأهالي",
  "الميديا": "بتصور اليوم وبتوثقه وبتنشر أخبار الفرع",
  "حفلة الأطفال (كيدزينيا)": "بتعمل أنشطة ولعب وتوعية للأطفال وقت القافلة",
  "الورشة": "بتجهز معدات القافلة قبل النزول وبعده",
  "الأسنان": "بتشغّل عيادة الأسنان في القافلة",
  "الموارد البشرية (HR)": "بتتابع المتطوعين الجدد والمقابلات والتنظيم الداخلي",
};

export const COMMITTEE_ICONS: Record<string, string> = {
  "استكشاف وتغذية": "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM21 21l-4.3-4.3",
  "الدعاية": "M3 11l14-6v14L3 13v-2ZM7 13v6a2 2 0 0 0 4 0v-4.5M17 8a4 4 0 0 1 0 8",
  "العيادات": "M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M2 21h20M12 7v6M9 10h6M18 13h2a1 1 0 0 1 1 1v7",
  "مكافحة العدوى (الانفكشن)": ICONS.shield,
  "دكاترة": "M5 3v5a5 5 0 0 0 10 0V3M5 3H3m2 0h2m6 0h2m-2 0h-2M10 13v3a5 5 0 0 0 5 5h1a4 4 0 0 0 4-4v-1M20 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  "تنظيم": "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  "المعمل": "M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3M7.5 15h9",
  "الصيدلية": "M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7l7-7ZM8.5 8.5l7 7",
  "التوعية والفحص المبدئي": "M11 5 6 9H3v6h3l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13",
  "الميديا": "M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  "حفلة الأطفال (كيدزينيا)": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.5 14a5 5 0 0 0 7 0M9 9h.01M15 9h.01",
  "الورشة": "M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18v3h3l5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7Z",
  "الأسنان": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 10h8M9 10v4M12 10v5M15 10v4",
  "الموارد البشرية (HR)": ICONS.users,
};

export const NAV_LINKS = [
  { href: "#about", label: "عن القوافل" },
  { href: "#events", label: "الفعاليات" },
  { href: "#athar", label: "التبرع" },
  { href: "#portal", label: "بوابة المتطوعين" },
  { href: "#branch", label: "الفرع والتواصل" },
];

export const FEATURES = [
  {
    icon: "M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9",
    title: "تسجيل وانترفيو واعتماد",
    text: "سجل بياناتك مرة واحدة، واحضر انترفيو آخر سبت من الشهر، وبعده حسابك بيتعتمد قبل أول قافلة.",
  },
  {
    icon: ICONS.calendar,
    title: "قوافل وفعاليات",
    text: "شوف القوافل القادمة وسجل نفسك بضغطة، بدل روابط واتساب المتفرقة.",
  },
  {
    icon: ICONS.bell,
    title: "إشعارات",
    text: "تنبيهات القوافل الجديدة واعتماد الحساب تصلك داخل حسابك.",
  },
  {
    icon: ICONS.user,
    title: "ملفك وسجل تقديمك",
    text: "بياناتك وحالة حسابك وتقديمك على كل قافلة محفوظة في مكان واحد.",
  },
  {
    icon: ICONS.message,
    title: "اقتراحات وشكاوى",
    text: "رسالتك توصل للإدارة مسجلة ومنظمة، مع متابعة ورد.",
  },
  {
    icon: ICONS.chart,
    title: "استطلاعات رأي",
    text: "صوتك في قرارات الفرع، والنتائج تظهر للإدارة بالأرقام.",
  },
];

export const STEPS = [
  {
    n: "1",
    title: "سجّل بياناتك",
    text: "الاسم، تاريخ الميلاد، الكلية، واللجنة اللي تحب تنضم لها.",
  },
  {
    n: "2",
    title: "احضر الانترفيو",
    text: "الانترفيو آخر سبت من كل شهر. سجّل فيه من بوابة المتطوعين واحضره، وقبل الحضور مش هتقدر تقدم على قافلة أو كامب أو إيفنت. المتطوع القديم اللي حضر قبل كده يقدر يطلب تخطي الانترفيو، والتخطي باعتماد الإدارة.",
  },
  {
    n: "3",
    title: "سجّل في القافلة",
    text: "اختار القافلة أو الفعالية القادمة، وسجّل نفسك بضغطة واحدة.",
  },
];

export const SLIDES = [
  {
    src: heroGroup,
    alt: "متطوعو قوافل طبية رسالة فيصل في صورة جماعية",
    caption: "فريق قوافل رسالة فيصل",
    pos: "center 28%",
  },
  {
    src: sliderOrganization,
    alt: "لجنة التنظيم بتستقبل الأهالي وتنظم التذاكر في القافلة",
    caption: "استقبال وتنظيم الحالات",
    pos: "center",
  },
  {
    src: sliderLab,
    alt: "سحب عينة تحليل لطفل في معمل القافلة",
    caption: "تحاليل في معمل القافلة",
    pos: "center",
  },
  {
    src: sliderPharmacyWindow,
    alt: "صرف العلاج للحالات من شباك صيدلية القافلة",
    caption: "صرف العلاج من الصيدلية",
    pos: "center",
  },
];

export const COMMITTEE_IMAGES: Record<string, string> = {
  "استكشاف وتغذية": committeeExplore,
  "الدعاية": committeePublicity,
  "العيادات": committeeClinics,
  "مكافحة العدوى (الانفكشن)": committeeInfection,
  "دكاترة": committeeDoctors,
  "تنظيم": committeeOrganization,
  "المعمل": committeeLab,
  "الصيدلية": committeePharmacy,
  "التوعية والفحص المبدئي": committeeAwareness,
  "الميديا": committeeMedia,
  "حفلة الأطفال (كيدزينيا)": committeeChildren,
  "الورشة": committeeWorkshop,
  "الأسنان": committeeDental,
  "الموارد البشرية (HR)": committeeHr,
};

export const WHATSAPP_NUMBER = "201125437834";
export const donateHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "أهلًا، عايز أتبرع لقوافل طبية رسالة فيصل",
)}`;
export const sponsorHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "أهلًا، عايز أرعى قافلة طبية مع رسالة فيصل",
)}`;
// Maps search by place name + address: the old maps.app.goo.gl short link
// opened Google Maps on the visitor's own location with no branch pin.
export const BRANCH_MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  "جمعية رسالة فرع فيصل، شارع فيصل، الطوابق، قدام بنزينة غازتك، الجيزة",
)}`;
export const FACEBOOK_PAGE = "https://www.facebook.com/QwafTbytRsaltFysl";
export const INSTAGRAM_PAGE = "https://www.instagram.com/qawafel_tebyah_fa/";
