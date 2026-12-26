import { useEffect, useState, type ReactNode } from "react";
import { SafeAreaTopScrim } from "./static-ui";
import { adminCreateAnnouncement, adminCreatePoll, adminDelete, adminPollStatus, adminSaveEvent, applyEvent, cancelEvent, fetchAdminContent, fetchAdminVolunteers, fetchApplications, fetchExport, fetchFeedback, fetchHome, fetchMe, fetchPublicHome, loginAdmin, loginVolunteer, logoutApi, readAnnouncement, registerVolunteer, resetVolunteerPassword, sendFeedback, setApplicationStatus, setVolunteerStatus, votePoll, type AdminVolunteer, type VolunteerHome, type VolunteerProfile } from "./api";
import sliderDeparture from "./assets/slider-departure.jpg";
import sliderOrganization from "./assets/slider-organization.jpg";
import sliderLab from "./assets/slider-lab.jpg";
import sliderPharmacyWindow from "./assets/slider-pharmacy-window.jpg";
import committeeExplore from "./assets/committee-explore.jpg";
import committeePublicity from "./assets/committee-publicity.jpg";
import committeeClinics from "./assets/committee-clinics.jpg";
import committeeInfection from "./assets/committee-infection.jpg";
import committeeDoctors from "./assets/committee-doctors.jpg";
import committeeOrganization from "./assets/committee-organization.jpg";
import committeeLab from "./assets/committee-lab.jpg";
import committeePharmacy from "./assets/committee-pharmacy.jpg";
import committeeAwareness from "./assets/committee-awareness.jpg";
import committeeMedia from "./assets/committee-media.jpg";
import committeeChildren from "./assets/committee-children.jpg";
import committeeWorkshop from "./assets/committee-workshop.jpg";
import committeeDental from "./assets/committee-dental.jpg";
import committeeHr from "./assets/committee-hr.jpg";
import aboutConvoy from "./assets/about-convoy.jpg";
import helpVolunteer from "./assets/help-volunteer.jpg";
import helpDonate from "./assets/help-donate.jpg";
import helpSponsor from "./assets/help-sponsor.jpg";
import newsCampAila from "./assets/news-camp-aila.jpg";
import newsWadiCamp from "./assets/news-wadi-camp.jpg";

import {
  COMMITTEES,
  FIELDS,
  KIND_LABELS,
  STATIC_PUBLIC_HOME,
  btnAmber,
  btnGhost,
  btnPrimary,
  cardCls,
  chipCls,
  formatDateAr,
  inputCls,
  labelCls,
  type PublicEvent,
} from "./shared";

// ---------------------------------------------------------------------------
// Icons (inline stroke SVGs)
// ---------------------------------------------------------------------------

function Icon({ d, children }: { d?: string; children?: ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {d ? <path d={d} /> : children}
    </svg>
  );
}

const ICONS = {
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
  mail: "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm1 1 7 6 7-6",
};

function PinIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 21s-7-5.4-7-11a7 7 0 1 1 14 0c0 5.6-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.6" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function Loading({ text = "بنحمّل…" }: { text?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-[var(--dim)]">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[var(--border)] border-t-[var(--accent)]" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Static GitHub Pages root. Registration/login/admin call the Cloudflare Worker in src/config.ts,
// backed by D1.
// ---------------------------------------------------------------------------

export function App() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <PublicSite />
    </div>
  );
}

const arNum = (n: number) => n.toLocaleString("ar-EG");

const COMMITTEE_DESCRIPTIONS: Record<string, string> = {
  "استكشاف وتغذية":
    "استكشاف القرى قبل القافلة وتحديد الاحتياج، ومتابعة تغذية الحالات والأطفال",
  "الدعايا": "دعاية القافلة في القرية قبل النزول",
  "العيادات": "تجهيز أماكن الكشف ومساعدة الدكاترة",
  "الانفكشن": "مكافحة العدوى وسلامة الشغل في القافلة",
  "دكاترة": "الكشف في عيادات القافلة ومتابعة الحالات",
  "تنظيم": "استقبال الحالات وتنظيم التذاكر وحركة اليوم",
  "المعمل": "التحاليل اللي بتتعمل في القافلة ونتايجها",
  "الصيدلية": "تجهيز العلاج وصرفه للحالات بعد الكشف",
  "التوعية والسكريننج": "رسائل صحية وقياسات وفحص مبدئي للأهالي",
  "الميديا": "تصوير وتوثيق اليوم ونشر أخبار الفرع",
  "حفلة الأطفال (كيدزينيا)": "أنشطة ولعب وتوعية للأطفال وقت القافلة",
  "الورشة": "تجهيزات ومعدات القافلة قبل النزول وبعده",
  "الأسنان": "عيادة الأسنان في القافلة",
  "HR": "متابعة المتطوعين الجدد والمقابلات والتنظيم الداخلي",
};

const COMMITTEE_ICONS: Record<string, string> = {
  "استكشاف وتغذية": "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM21 21l-4.3-4.3",
  "الدعايا": "M3 11l14-6v14L3 13v-2ZM7 13v6a2 2 0 0 0 4 0v-4.5M17 8a4 4 0 0 1 0 8",
  "العيادات": "M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M2 21h20M12 7v6M9 10h6M18 13h2a1 1 0 0 1 1 1v7",
  "الانفكشن": ICONS.shield,
  "دكاترة": "M5 3v5a5 5 0 0 0 10 0V3M5 3H3m2 0h2m6 0h2m-2 0h-2M10 13v3a5 5 0 0 0 5 5h1a4 4 0 0 0 4-4v-1M20 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  "تنظيم": "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  "المعمل": "M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3M7.5 15h9",
  "الصيدلية": "M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7l7-7ZM8.5 8.5l7 7",
  "التوعية والسكريننج": "M11 5 6 9H3v6h3l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13",
  "الميديا": "M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  "حفلة الأطفال (كيدزينيا)": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.5 14a5 5 0 0 0 7 0M9 9h.01M15 9h.01",
  "الورشة": "M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18v3h3l5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7Z",
  "الأسنان": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 10h8M9 10v4M12 10v5M15 10v4",
  "HR": ICONS.users,
};

const NAV_LINKS = [
  { href: "#about", label: "عن القوافل الطبية" },
  { href: "#committees", label: "الأنشطة" },
  { href: "#events", label: "الفعاليات" },
  { href: "#news", label: "الأخبار" },
  { href: "#branch", label: "الفرع" },
  { href: "#contact", label: "تواصل معنا" },
];

function LogoMark({ light = false }: { light?: boolean }) {
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_8px_18px_-10px_rgba(1,58,117,0.8)] ${
        light ? "bg-white/15" : "logo-grad"
      }`}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6.2a5 5 0 1 1 7.5 6.4Z" />
        <path d="M4 12h4l2-3 3 6 2-3h5" />
      </svg>
    </span>
  );
}

function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark light={light} />
      <span className="leading-tight">
        <span
          className={`block whitespace-nowrap font-[family-name:var(--font-display)] text-base font-bold ${
            light ? "text-white" : "text-[var(--accent-deep)] dark:text-[var(--text)]"
          }`}
        >
          قوافل رسالة فيصل
        </span>
        <span
          className={`block whitespace-nowrap text-xs ${
            light ? "text-white/70" : "text-[var(--dim)]"
          }`}
        >
          جمعية رسالة — فرع فيصل
        </span>
      </span>
    </span>
  );
}

function SectionHeading({
  title,
  sub,
}: {
  title: ReactNode;
  sub?: string;
}) {
  return (
    <div className="max-w-2xl">
      <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-snug text-[var(--accent-deep)] dark:text-[var(--text)] sm:text-4xl">
        {title}
      </h2>
      {sub && <p className="mt-2 text-base text-[var(--dim)]">{sub}</p>}
    </div>
  );
}

const FEATURES = [
  {
    icon: "M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9",
    title: "تسجيل واعتماد",
    text: "سجل بياناتك مرة واحدة، والإدارة تعتمد حسابك قبل أول قافلة.",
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

const STEPS = [
  {
    n: "1",
    title: "سجّل بياناتك",
    text: "الاسم، تاريخ الميلاد، الكلية، واللجنة اللي تحب تنضم لها.",
  },
  {
    n: "2",
    title: "انتظر الاعتماد",
    text: "الإدارة تراجع الطلب وتوافق عليه، وبعدها تقدر تدخل حسابك.",
  },
  {
    n: "3",
    title: "سجّل في القافلة",
    text: "اختار القافلة أو الفعالية القادمة، وسجّل نفسك بضغطة واحدة.",
  },
];

const SLIDES = [
  {
    src: sliderDeparture,
    alt: "متطوعو قوافل طبية رسالة فيصل متجمعين قبل تحرك القافلة",
    caption: "تحرك القافلة من الفرع",
  },
  {
    src: sliderOrganization,
    alt: "لجنة التنظيم بتستقبل الأهالي وتنظم التذاكر في القافلة",
    caption: "استقبال وتنظيم الحالات",
  },
  {
    src: sliderLab,
    alt: "سحب عينة تحليل لطفل في معمل القافلة",
    caption: "تحاليل في معمل القافلة",
  },
  {
    src: sliderPharmacyWindow,
    alt: "صرف العلاج للحالات من شباك صيدلية القافلة",
    caption: "صرف العلاج من الصيدلية",
  },
];

const COMMITTEE_IMAGES: Record<string, string> = {
  "استكشاف وتغذية": committeeExplore,
  "الدعايا": committeePublicity,
  "العيادات": committeeClinics,
  "الانفكشن": committeeInfection,
  "دكاترة": committeeDoctors,
  "تنظيم": committeeOrganization,
  "المعمل": committeeLab,
  "الصيدلية": committeePharmacy,
  "التوعية والسكريننج": committeeAwareness,
  "الميديا": committeeMedia,
  "حفلة الأطفال (كيدزينيا)": committeeChildren,
  "الورشة": committeeWorkshop,
  "الأسنان": committeeDental,
  "HR": committeeHr,
};

const WHATSAPP_NUMBER = "201125437834";
const donateHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "أهلًا، عايز أتبرع لقوافل طبية رسالة فيصل",
)}`;
const sponsorHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "أهلًا، عايز أرعى قافلة طبية مع رسالة فيصل",
)}`;
const FACEBOOK_PAGE = "https://www.facebook.com/QwafTbytRsaltFysl";

function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(
      () => setIndex((i) => (i + 1) % SLIDES.length),
      5000,
    );
    return () => window.clearInterval(t);
  }, [paused]);

  const slide = SLIDES[index] ?? SLIDES[0]!;

  return (
    <div
      className="absolute inset-0"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {SLIDES.map((s, i) => (
        <img
          key={s.caption}
          src={s.src}
          alt={i === index ? s.alt : ""}
          aria-hidden={i !== index}
          loading={i === 0 ? "eager" : "lazy"}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div
        className="absolute inset-0 bg-gradient-to-l from-[#012a55]/92 via-[#013a75]/78 to-[#013a75]/35"
        aria-hidden
      />
      <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2 sm:left-6">
        {SLIDES.map((s, i) => (
          <button
            key={s.caption}
            type="button"
            aria-label={`صورة ${i + 1}: ${s.caption}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className={`!min-h-0 h-2.5 shrink-0 rounded-full p-0 transition-all ${
              i === index ? "w-8 bg-white" : "w-2.5 bg-white/45 hover:bg-white/75"
            }`}
          />
        ))}
      </div>
      <p className="absolute bottom-4 right-4 z-10 hidden rounded-full bg-black/35 px-3.5 py-1 text-sm font-semibold text-white backdrop-blur sm:block">
        {slide.caption} — من قوافلنا
      </p>
    </div>
  );
}

function PublicSite() {
  const [eventFilter, setEventFilter] = useState<string>("all");

  const [data, setData] = useState<any>(STATIC_PUBLIC_HOME);
  useEffect(()=>{fetchPublicHome().then(setData).catch(()=>{});},[]);
  const upcoming = data?.upcomingEvents ?? [];
  const nextEvent = upcoming[0];
  const eventKinds = [...new Set(upcoming.map((e:any) => e.kind))];
  const visibleEvents =
    eventFilter === "all"
      ? upcoming
      : upcoming.filter((e:any) => e.kind === eventFilter);
  const committees = COMMITTEES.filter((c) => c !== "أخرى");

  const news = [
    {
      img: sliderDeparture,
      alt: "تجمع متطوعي الفرع قبل تحرك قافلة كفر الزيات",
      chip: "قافلة",
      date: "الجمعة ٢٥ ديسمبر ٢٠٢٦",
      title: "قافلة «السطر الأخير» في كفر الزيات",
      text: "آخر قوافل السنة وصلت منشأة سليمان، والشغل كان في المعهد الأزهري بنين بفرق كل اللجان.",
      href: FACEBOOK_PAGE,
      linkLabel: "تابعنا على فيسبوك",
      external: true,
    },
    {
      img: newsCampAila,
      alt: "تصميم كامب العيلة في مرسى مطروح",
      chip: "كامب",
      date: "٢٧ – ٢٨ نوفمبر",
      title: "كامب «العيلة» في مرسى مطروح",
      text: "رحلة عيلة القوافل لمرسى مطروح — قلوب اجتمعت على الخير قبل ما تجتمع الخطوات.",
      href: FACEBOOK_PAGE,
      linkLabel: "شوف الصور",
      external: true,
    },
    {
      img: newsWadiCamp,
      alt: "عربيات القافلة الطبية في قرية",
      chip: "كامب",
      date: "٢٨ – ٣٠ يناير ٢٠٢٧",
      title: "كامب الوادي في إجازة نص السنة",
      text: "تلات أيام شغل في مكان بعيد محتاجنا. التسجيل للمتطوعين من بوابة الفرع.",
      href: "#portal",
      linkLabel: "سجّل من البوابة",
      external: true,
    },
    {
      img: committeeHr,
      alt: "متطوعون بيراجعوا كشوف التسجيل في القافلة",
      chip: "تطوع",
      date: "فبراير ٢٠٢٧",
      title: "باب التطوع مفتوح للمتطوعين الجدد",
      text: "سجّل بياناتك دلوقتي، ومقابلات المتطوعين الجدد في فبراير. اختار لجنتك وابدأ معانا.",
      href: "#portal",
      linkLabel: "سجّل كمتطوع",
      external: true,
    },
    {
      img: committeeAwareness,
      alt: "متطوع بيستقبل حالة على مكتب التسجيل في القافلة",
      chip: "الفرع",
      date: "جديد",
      title: "بوابة المتطوعين بقت إلكترونية",
      text: "تسجيلك وقوافلك وسجل مشاركاتك في مكان واحد من موبايلك، بدل روابط واتساب المتفرقة.",
      href: "#portal",
      linkLabel: "ادخل البوابة",
      external: false,
    },
  ];

  return (
    <div>
      {/* الهيدر */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)]/60 bg-[var(--surface)]/94 pt-safe backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <a href="#home" aria-label="الرئيسية">
            <Brand />
          </a>
          <nav aria-label="أقسام الموقع" className="hidden items-center gap-0.5 xl:flex">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="whitespace-nowrap rounded-full px-3 py-2 text-sm text-[var(--dim)] transition hover:bg-[var(--brand-50)] hover:text-[var(--accent)]"
              >
                {l.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <a
              href="#portal"
              className="hidden min-h-10 items-center rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--brand-50)] sm:inline-flex"
            >
              دخول
            </a>
            <a
              href={donateHref}
              target="_blank"
              rel="noreferrer"
              className={`${btnAmber} !min-h-10 whitespace-nowrap !px-4 !py-1.5 text-sm`}
            >
              <Icon d={ICONS.heart} />
              تبرع
            </a>
            <a
              href="#portal"
              className={`${btnPrimary} !min-h-10 whitespace-nowrap !px-4 !py-1.5 text-sm`}
            >
              تطوع
            </a>
          </div>
        </div>
      </header>

      {/* الهيرو: سلايدر صور القوافل */}
      <section id="home" className="relative scroll-mt-20 overflow-hidden bg-[#012a55] text-white">
        <HeroSlider />
        <div className="relative z-[5] mx-auto flex min-h-[540px] w-full max-w-6xl flex-col justify-center px-4 py-16 sm:min-h-[580px]">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/30 bg-white/12 px-3.5 py-1 text-sm font-semibold text-white backdrop-blur">
            <Icon d={ICONS.heart} />
            قوافل طبية رسالة فيصل
          </span>
          <h1 className="mt-4 max-w-2xl font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.3] sm:text-5xl">
            مستشفى متنقلة متكاملة ليوم واحد… في قلب القرى المحتاجة
          </h1>
          <p className="mt-3.5 max-w-xl text-lg leading-relaxed text-white/88">
            بنساعد أهالينا في القرى الضعيفة اللي مفيهاش خدمات طبية،
            وبنقدّم لهم كشف وتحاليل وعلاج مجانًا بعيادات ومعمل وصيدلية
            وتوعية — بمتطوعين من كل التخصصات.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#portal"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 py-3 text-base font-bold text-[#013a75] transition hover:bg-white/90"
            >
              تطوع معانا
              <Icon d={ICONS.arrow} />
            </a>
            <a
              href={donateHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--teal)] px-7 py-3 text-base font-bold text-white transition hover:bg-[var(--teal-dark)]"
            >
              <Icon d={ICONS.heart} />
              تبرع
            </a>
            <a
              href="#portal"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-6 py-3 text-base font-semibold text-white backdrop-blur transition hover:bg-white/10"
            >
              دخول المتطوعين
            </a>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span className="rounded-full bg-white/14 px-3.5 py-1.5 backdrop-blur">
              كشف مجاني
            </span>
            <span className="rounded-full bg-white/14 px-3.5 py-1.5 backdrop-blur">
              تحاليل وعلاج مجاني
            </span>
            <span className="rounded-full bg-white/14 px-3.5 py-1.5 backdrop-blur">
              {committees.length} لجنة متخصصة
            </span>
            {nextEvent && (
              <a
                href="#events"
                className="rounded-full bg-white px-3.5 py-1.5 text-[#013a75] transition hover:bg-white/90"
              >
                القافلة الجاية: {nextEvent.title} · {formatDateAr(nextEvent.date)}
              </a>
            )}
            {data && data.volunteerCount > 0 && (
              <span className="rounded-full bg-white/14 px-3.5 py-1.5 backdrop-blur">
                {arNum(data.volunteerCount)} متطوع مسجل في سجلات الفرع
              </span>
            )}
          </div>
        </div>
      </section>

      {/* عن القوافل الطبية */}
      <section id="about" className="scroll-mt-20 bg-[var(--surface)] py-14 lg:py-16">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 lg:grid-cols-2">
          <div className="relative">
            <img
              src={aboutConvoy}
              alt="أهالي القرية متجمعين في انتظار الكشف في قافلة طبية"
              loading="lazy"
              className="aspect-[4/3] w-full rounded-[18px] object-cover shadow-[0_22px_48px_-26px_rgba(1,42,85,0.5)]"
            />
            <p className="absolute bottom-4 right-4 rounded-full bg-[#013a75]/90 px-4 py-1.5 text-sm font-bold text-white">
              كشف وتحاليل وعلاج… مجانًا
            </p>
          </div>
          <div>
            <SectionHeading
              title="عن القوافل الطبية"
              sub="القافلة الطبية مستشفى متنقلة متكاملة بتتنقل للقرية ليوم واحد: بنساعد الناس اللي في القرى الضعيفة اللي مفيهاش خدمات طبية، وبنقدم لهم كشف في عيادات تخصصات مختلفة، ومعمل تحاليل، وصيدلية بتصرف العلاج، وفرق توعية وتنظيم بتستقبل الأهالي من أول اليوم لآخره."
            />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                {
                  t: "عيادات ودكاترة",
                  s: "كشف في تخصصات مختلفة، منها الأسنان والأطفال والباطنة.",
                },
                {
                  t: "معمل وصيدلية",
                  s: "تحاليل بتتعمل في نفس اليوم، والعلاج بيتصرف بعد الكشف.",
                },
                {
                  t: "توعية وسكريننج",
                  s: "قياسات وفحص مبدئي ورسائل صحية للأهالي والأطفال.",
                },
                {
                  t: "كامبات للأماكن البعيدة",
                  s: "قافلة اليوم الواحد للمحافظات القريبة، والكامب تلات أيام للأماكن البعيدة.",
                },
              ].map((f) => (
                <div
                  key={f.t}
                  className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--brand-50)]/60 p-4"
                >
                  <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--accent-deep)] dark:text-[var(--text)]">
                    {f.t}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                    {f.s}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* إزاي تقدر تساعد */}
      <section id="help" className="scroll-mt-20 py-14 lg:py-16">
        <div className="mx-auto w-full max-w-6xl px-4">
          <SectionHeading
            title="إزاي تقدر تساعد؟"
            sub="بوقتك، أو بتبرعك، أو برعايتك لقافلة — كل مساهمة بتفرق مع أهالينا."
          />
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              {
                img: helpVolunteer,
                alt: "متطوعة من فريق القافلة بتسجل بيانات حالة",
                title: "تطوع بوقتك",
                text: "انضم لواحدة من لجان الفرع وانزل معانا القوافل. مش شرط خبرة سابقة.",
                href: "#portal",
                label: "سجّل كمتطوع",
                external: false,
                onClick: undefined,
              },
              {
                img: helpDonate,
                alt: "أهالي بيستلموا العلاج في قافلة طبية",
                title: "اتبرع",
                text: "تبرعك بيتحول لعلاج وتحاليل ومستلزمات طبية بتوصل للأهالي في القافلة.",
                href: donateHref,
                label: "اتبرع واتساب",
                external: true,
                onClick: undefined,
              },
              {
                img: helpSponsor,
                alt: "اتفاق شراكة ورعاية",
                title: "ارعى قافلة",
                text: "شركتك أو جهة عملك تقدر ترعى قافلة كاملة أو جزء منها. كلّمنا ونرتبها مع بعض.",
                href: sponsorHref,
                label: "كلّمنا عن الرعاية",
                external: true,
                onClick: undefined,
              },
            ].map((c) => (
              <article
                key={c.title}
                className="flex flex-col overflow-hidden rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] shadow-[0_1px_2px_rgba(1,42,85,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]"
              >
                <img
                  src={c.img}
                  alt={c.alt}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-[family-name:var(--font-display)] text-xl font-bold">
                    {c.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
                    {c.text}
                  </p>
                  <a
                    href={c.href}
                    onClick={c.onClick}
                    {...(c.external
                      ? { target: "_blank", rel: "noreferrer" }
                      : {})}
                    className="mt-auto inline-flex items-center gap-1.5 pt-4 font-bold text-[var(--brand-700)] hover:text-[var(--accent)]"
                  >
                    {c.label}
                    <Icon d={ICONS.arrow} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* الأنشطة: اللجان بالصور */}
      <section id="committees" className="scroll-mt-20 bg-[var(--surface)] py-14 lg:py-16">
        <div className="mx-auto w-full max-w-6xl px-4">
          <SectionHeading
            title="الأنشطة واللجان"
            sub="كل متطوع بينضم للجنة، وكل لجنة لها قائد يتابع فريقها. دوس على لجنتك وسجّل بيها على طول."
          />
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {committees.map((c) => (
              <a
                key={c}
                href="#portal"
                onClick={() => {
                  localStorage.setItem("qwafel-selected-committee", c);
                  window.dispatchEvent(new CustomEvent("qwafel-committee", { detail: c }));
                }}
                className="group flex flex-col overflow-hidden rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] shadow-[0_1px_2px_rgba(1,42,85,0.06)] transition hover:-translate-y-0.5 hover:border-[var(--brand-500)]/50 hover:shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]"
              >
                <img
                  src={COMMITTEE_IMAGES[c]}
                  alt={`لجنة ${c} في القافلة الطبية`}
                  loading="lazy"
                  className="aspect-[16/9] w-full object-cover"
                />
                <span className="flex flex-1 flex-col p-4">
                  <span className="font-[family-name:var(--font-display)] text-lg font-bold">
                    لجنة {c}
                  </span>
                  <span className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">
                    {COMMITTEE_DESCRIPTIONS[c]}
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-bold text-[var(--brand-700)]">
                    انضم للجنة
                    <Icon d={ICONS.arrow} />
                  </span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* إزاي تبدأ — 3 خطوات */}
      <section id="steps" className="scroll-mt-20 py-14 lg:py-16">
        <div className="mx-auto w-full max-w-6xl px-4">
          <SectionHeading
            title={`إزاي تبدأ في ${STEPS.length} خطوات`}
            sub="كل حاجة من حسابك — بدون ورق ولا رسائل متفرقة."
          />
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div
                key={s.n}
                className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(1,42,85,0.06)] transition hover:-translate-y-0.5 hover:border-[var(--brand-500)]/50 hover:shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--brand-50)] font-[family-name:var(--font-display)] text-base font-bold text-[var(--brand-700)]">
                    {s.n}
                  </span>
                  <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">
                    {s.title}
                  </h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--dim)]">
                  {s.text}
                </p>
              </div>
            ))}
          </div>

          {/* كل اللي هتحتاجه في البوابة */}
          <div className="mt-10">
            <SectionHeading title="كل اللي هتحتاجه في حسابك" />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div
                  key={f.title}
                  className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(1,42,85,0.06)]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-[11px] bg-[var(--brand-50)] text-[var(--brand-700)]">
                    <Icon d={f.icon} />
                  </span>
                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-base font-bold">
                    {f.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                    {f.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* الفعاليات: القوافل الجاية */}
      <section id="events" className="scroll-mt-20 bg-[var(--surface)] py-14 lg:py-16">
        <div className="mx-auto w-full max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              title="الفعاليات والقوافل الجاية"
              sub="دي القوافل والفعاليات المعلنة دلوقتي من إدارة الفرع. التقديم من بوابة المتطوعين بعد اعتماد حسابك."
            />
            {data && upcoming.length > 0 && (
              <p className="text-sm font-semibold text-[var(--dim)]">
                عندنا {arNum(upcoming.length)} فعالية جاية
              </p>
            )}
          </div>

          {eventKinds.length > 1 && (
            <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="تصفية حسب النوع">
              {(["all", ...eventKinds] as string[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={eventFilter === k}
                  onClick={() => setEventFilter(k)}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    eventFilter === k
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:border-[var(--brand-500)] hover:text-[var(--accent)]"
                  }`}
                >
                  {k === "all" ? "الكل" : (KIND_LABELS[k] ?? k)}
                </button>
              ))}
            </div>
          )}

          {visibleEvents.length === 0 ? (
            <div className={`${cardCls} mt-7 text-center`}>
              <p className="font-[family-name:var(--font-display)] text-xl font-bold">
                مفيش قوافل معلنة دلوقتي
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--dim)]">
                القوافل بتتعلن أول ما تتحدد القرية والميعاد. سجّل كمتطوع
                وادخل البوابة، وأول ما تنزل قافلة هتلاقيها هنا وتقدر تقدم
                عليها.
              </p>
              <a
                href="#portal"
                className={`${btnPrimary} mt-4`}
              >
                سجّل كمتطوع
              </a>
            </div>
          ) : (
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEvents.map((e:any) => (
                <PublicEventCard key={e.id} event={e} />
              ))}
            </div>
          )}

          {/* برنامج يوم القافلة */}
          <div className="mt-10 grid gap-8 rounded-[18px] bg-[var(--accent-deep)] p-6 text-white sm:p-8 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-sm text-white">
                <Icon d={ICONS.calendar} />
                يوم القافلة
              </span>
              <h3 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold leading-snug">
                يوم الجمعة من أوله لآخره
              </h3>
              <p className="mt-2.5 leading-relaxed text-white/80">
                بنتجمع في الفرع الصبح، نتحرك للقرية، نشتغل بعد الضهر، ونرجع
                الفرع بالليل. ده برنامج اليوم المعتاد في قوافلنا.
              </p>
              <a
                href="#portal"
                className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-base font-semibold text-[#013a75] transition hover:bg-white/90"
              >
                سجّل عشان تنزل معانا
                <Icon d={ICONS.arrow} />
              </a>
            </div>
            <ol className="grid gap-2">
              {[
                ["٧:٣٠ صباحًا", "التجمع في الفرع"],
                ["٨:٣٠ صباحًا", "الصورة الجماعية"],
                ["٩:٠٠ صباحًا", "التحرك من فيصل"],
                ["١١:٠٠ صباحًا", "الوصول للقرية"],
                ["بعد الضهر", "بداية الشغل في العيادات"],
                ["٥:٠٠ مساءً", "آخر تذاكر للحالات"],
                ["٦:٠٠ مساءً", "ختام اليوم"],
                ["٧:٠٠ مساءً", "التحرك للعودة"],
                ["٩:٠٠ مساءً", "الوصول للفرع"],
              ].map(([time, label]) => (
                <li
                  key={label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/5 px-4 py-2"
                >
                  <span className="font-semibold">{label}</span>
                  <span className="rounded-full bg-white/10 px-3 py-0.5 text-sm font-bold text-[#7fd8cf]">
                    {time}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* الأخبار الأخيرة — وقبلها تطوع وتبرع */}
      <section id="news" className="scroll-mt-20 py-14 lg:py-16">
        <div className="mx-auto w-full max-w-6xl px-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <a
              href="#portal"
              className="group relative overflow-hidden rounded-[18px] text-white shadow-[0_14px_34px_-20px_rgba(1,42,85,0.45)]"
            >
              <img
                src={sliderOrganization}
                alt="متطوعو التنظيم بيستقبلوا الأهالي في القافلة"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-l from-[#012a55]/92 to-[#013a75]/45" aria-hidden />
              <span className="relative block p-6 sm:p-7">
                <span className="font-[family-name:var(--font-display)] text-3xl font-bold">
                  تطوع
                </span>
                <span className="mt-1.5 block max-w-sm leading-relaxed text-white/85">
                  وقتك ومجهودك بيوصلوا علاج وكشف لأهالينا في القرى. انضم
                  لفريق القوافل.
                </span>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-bold text-[#013a75]">
                  سجّل كمتطوع
                  <Icon d={ICONS.arrow} />
                </span>
              </span>
            </a>
            <a
              href={donateHref}
              target="_blank"
              rel="noreferrer"
              className="group relative overflow-hidden rounded-[18px] text-white shadow-[0_14px_34px_-20px_rgba(1,42,85,0.45)]"
            >
              <img
                src={sliderPharmacyWindow}
                alt="صرف العلاج للحالات من صيدلية القافلة"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-l from-[#063f3a]/92 to-[#0a756c]/45" aria-hidden />
              <span className="relative block p-6 sm:p-7">
                <span className="font-[family-name:var(--font-display)] text-3xl font-bold">
                  تبرع
                </span>
                <span className="mt-1.5 block max-w-sm leading-relaxed text-white/85">
                  تبرعك بيبقى علاج وتحاليل ومستلزمات في إيد مريض محتاجها في
                  نفس اليوم.
                </span>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-bold text-[#0a756c]">
                  <Icon d={ICONS.heart} />
                  اتبرع واتساب
                </span>
              </span>
            </a>
          </div>

          <div className="mt-12">
            <SectionHeading
              title="الأخبار الأخيرة"
              sub="آخر قوافلنا وحملاتنا وأخبار الفرع."
            />
          </div>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {news.map((n) => (
              <article
                key={n.title}
                className="flex flex-col overflow-hidden rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] shadow-[0_1px_2px_rgba(1,42,85,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]"
              >
                <img
                  src={n.img}
                  alt={n.alt}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`${chipCls} bg-[var(--teal-soft)] text-[var(--teal-dark)]`}>
                      {n.chip}
                    </span>
                    <span className="text-xs font-semibold text-[var(--dim)]">
                      {n.date}
                    </span>
                  </div>
                  <h3 className="mt-2.5 font-[family-name:var(--font-display)] text-lg font-bold leading-snug">
                    {n.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
                    {n.text}
                  </p>
                  <a
                    href={n.href}
                    {...(n.external
                      ? { target: "_blank", rel: "noreferrer" }
                      : {})}
                    className="mt-auto inline-flex items-center gap-1.5 pt-4 font-bold text-[var(--brand-700)] hover:text-[var(--accent)]"
                  >
                    {n.linkLabel}
                    <Icon d={ICONS.arrow} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* الفرع + تواصل معنا */}
      <section id="branch" className="scroll-mt-20 bg-[var(--surface)] py-14 lg:py-16">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 lg:grid-cols-2">
          <div>
            <SectionHeading
              title="الفرع"
              sub="فرع فيصل هو نقطة تجمعنا وانطلاق قوافلنا. بنتجمع فيه صباح يوم القافلة ونرجع له بالليل."
            />
            <div className="mt-6 grid gap-3">
              <div className="flex items-start gap-3 rounded-[18px] border border-[var(--border)]/70 bg-[var(--brand-50)]/60 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[var(--surface)] text-[var(--brand-700)]">
                  <PinIcon />
                </span>
                <div>
                  <h3 className="font-bold">العنوان</h3>
                  <p className="text-sm leading-relaxed text-[var(--dim)]">
                    جمعية رسالة — فرع فيصل، شارع فيصل، الطوابق، قدام بنزينة
                    غازتك.
                  </p>
                  <a
                    href="https://maps.app.goo.gl/kZoVsgLhMXCrdvri9?g_st=ac"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand-700)]"
                  >
                    افتح الخريطة
                    <Icon d={ICONS.arrow} />
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-[18px] border border-[var(--border)]/70 bg-[var(--brand-50)]/60 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[var(--surface)] text-[var(--brand-700)]">
                  <ClockIcon />
                </span>
                <div>
                  <h3 className="font-bold">يوم القافلة</h3>
                  <p className="text-sm leading-relaxed text-[var(--dim)]">
                    التجمع ٧:٣٠ صباحًا في الفرع، والتحرك ٩:٠٠، والعودة للفرع
                    ٩:٠٠ بالليل.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div id="contact" className="scroll-mt-24">
            <SectionHeading
              title="تواصل معنا"
              sub="للتطوع أو التبرع أو رعاية قافلة، كلّمنا على أي وسيلة من دول."
            />
            <div className="mt-6 grid gap-3">
              {[
                {
                  label: "واتساب الفرع",
                  value: "01125437834",
                  href: `https://wa.me/${WHATSAPP_NUMBER}`,
                  dir: "ltr" as const,
                },
                {
                  label: "تليفون الفرع",
                  value: "+20 2 3789 1400",
                  href: "tel:+20237891400",
                  dir: "ltr" as const,
                },
                {
                  label: "الخط الساخن لجمعية رسالة",
                  value: "19450",
                  href: "tel:19450",
                  dir: "ltr" as const,
                },
                {
                  label: "إيميل HR",
                  value: "hr.quafeltebyfaisal@gmail.com",
                  href: "mailto:hr.quafeltebyfaisal@gmail.com",
                  dir: "ltr" as const,
                },
              ].map((row) => (
                <a
                  key={row.label}
                  href={row.href}
                  {...(row.href.startsWith("https://")
                    ? { target: "_blank", rel: "noreferrer" }
                    : {})}
                  className="flex items-center justify-between gap-3 rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] px-4 py-3.5 transition hover:border-[var(--brand-500)]/50"
                >
                  <span className="flex items-center gap-2.5 font-semibold">
                    <span className="text-[var(--brand-700)]">
                      <Icon d={ICONS.phone} />
                    </span>
                    {row.label}
                  </span>
                  <span dir={row.dir} className="font-bold text-[var(--brand-700)]">
                    {row.value}
                  </span>
                </a>
              ))}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={FACEBOOK_PAGE}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-bold text-white transition hover:bg-[var(--brand-700)]"
                >
                  فيسبوك
                </a>
                {["يوتيوب", "تيك توك", "إنستجرام"].map((s) => (
                  <span
                    key={s}
                    aria-disabled="true"
                    className="inline-flex min-h-10 items-center rounded-full border border-dashed border-[var(--border)] px-4 py-1.5 text-sm font-semibold text-[var(--dim)]"
                  >
                    {s} — قريبًا
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* الأسئلة المتكررة */}
      <section id="faq" className="scroll-mt-20 py-14 lg:py-16">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <SectionHeading
              title="أسئلة متكررة"
              sub="لو سؤالك مش هنا، كلّم الفرع على التليفون وهنرد عليك."
            />
            <a href="tel:+20237891400" className={`${btnGhost} mt-5`}>
              <Icon d={ICONS.phone} />
              <span dir="ltr">+20 2 3789 1400</span>
            </a>
          </div>
          <div className="grid content-start gap-3">
            {[
              {
                q: "محتاج خبرة سابقة عشان أتطوع؟",
                a: "لأ، مش شرط. سجّل واختار لجنتك والإدارة هتراجع طلبك. اللجان الطبية المتخصصة زي دكاترة والأسنان طبيعي إنها محتاجة تخصصها، وباقي اللجان مفتوحة لأي حد حابب يساعد.",
              },
              {
                q: "بدخل بوابة المتطوعين إزاي؟",
                a: "ادخل برقم تليفونك أو اسمك بالكامل أو إيميلك — أي واحدة من التلاتة — ومعاها الباسورد اللي حطيته وانت بتسجل، من غير أي كود. ولو انت مسجل عند الفرع من قبل ولسه ما عندكش باسورد، كلمنا واتساب على 01125437834 والإدارة هتفعّل حسابك بباسورد مؤقت تدخل بيه. وبعدها هتفضل مسجل دخولك على طول زي فيسبوك، مش هتحتاج تدخل تاني إلا لو سجلت خروج بنفسك. نسيت الباسورد؟ كلمنا واتساب وهنعملك واحد جديد.",
              },
              {
                q: "أنا مسجل عند الفرع من قبل، أسجّل تاني هنا؟",
                a: "لأ، ما تسجلش تاني — حسابك موجود عندنا. لو لسه ما عندكش باسورد للبوابة، كلمنا واتساب على 01125437834 والإدارة هتفعّل حسابك بباسورد مؤقت تدخل بيه على طول.",
              },
              {
                q: "القوافل إمتى وفين التجمع؟",
                a: "القوافل يوم الجمعة، والتجمع ٧:٣٠ صباحًا في فرع فيصل، والتحرك ٩، والشغل في القرية بعد الضهر، والعودة للفرع ٩ بالليل. والكامبات للأماكن البعيدة بتكون تلات أيام.",
              },
              {
                q: "أتبرع أو أرعى قافلة إزاي؟",
                a: "كلّمنا واتساب على 01125437834 أو اتصل بالخط الساخن لجمعية رسالة 19450، وهنرتب معاك التبرع أو الرعاية.",
              },
              {
                q: "الفرع فين وأكلمكم إزاي؟",
                a: "الفرع في شارع فيصل، الطوابق، قدام بنزينة غازتك. تليفون الفرع ‎+20 2 3789 1400‎، والخط الساخن لجمعية رسالة 19450.",
              },
            ].map((f, i) => (
              <details
                key={f.q}
                open={i === 0}
                className="group rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] px-5 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-[family-name:var(--font-display)] text-base font-bold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand-50)] text-lg font-bold text-[var(--accent)] group-open:bg-[var(--accent)] group-open:text-white">
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--dim)]">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* بوابة المتطوعين: دخول بالاسم أو الرقم أو الإيميل + الباسورد / تسجيل 3 خطوات */}
      <section id="portal" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-14 lg:py-16">
        <div className="grid overflow-hidden rounded-[18px] border border-[var(--border)]/70 shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)] lg:grid-cols-2">
          <div className="hero-brand relative p-7 text-white sm:p-9">
            <div className="hero-grid-pattern pointer-events-none absolute inset-0" aria-hidden />
            <div className="relative">
              <Brand light />
              <h2 className="mt-8 font-[family-name:var(--font-display)] text-3xl font-bold leading-snug">
                نظام إدارة متطوعي قوافل طبية رسالة فيصل
              </h2>
              <p className="mt-2.5 max-w-md leading-relaxed text-white/85">
                تسجيل واعتماد، قوافل وفعاليات، إشعارات، اقتراحات واستطلاعات
                — كل رحلة المتطوع في مكان واحد.
              </p>
              <ul className="mt-6 grid gap-2.5">
                {[
                  "كشف وتحاليل وعلاج مجاني للأهالي",
                  `${committees.length} لجان متخصصة`,
                  "سجل مشاركات وتقديم محفوظ",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2.5 font-semibold text-white/92">
                    <span className="text-[#7fd8cf]">
                      <Icon d={ICONS.check} />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
              <p className="mt-10 text-sm text-white/60">
                جمعية رسالة — فرع فيصل
              </p>
            </div>
          </div>
          <div className="bg-[var(--surface)] p-6 sm:p-8">
            <PortalAccess />
          </div>
        </div>
      </section>


      {/* دعوة أخيرة */}
      <section className="bg-[#013a75] py-14 text-center text-white lg:py-16">
        <div className="mx-auto w-full max-w-6xl px-4">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold">
            مستعد تبدأ مع قوافل طبية رسالة فيصل؟
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl leading-relaxed text-white/80">
            سجّل بياناتك دلوقتي، وأول ما تُعتمد هتشوف القوافل القادمة وتقدر
            تسجل فيها. أو ادعم القافلة بتبرعك.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href="#portal"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 py-3 text-base font-bold text-[#013a75] transition hover:bg-white/90"
            >
              تطوع معانا
            </a>
            <a
              href={donateHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--teal)] px-7 py-3 text-base font-bold text-white transition hover:bg-[var(--teal-dark)]"
            >
              <Icon d={ICONS.heart} />
              تبرع
            </a>
          </div>
        </div>
      </section>

      {/* الفوتر */}
      <footer className="bg-[var(--accent-deep)] py-9 text-sm text-white/72">
        <div className="mx-auto grid w-full max-w-6xl gap-5 px-4 pb-safe">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Brand light />
            <nav aria-label="روابط الفوتر" className="flex flex-wrap gap-x-5 gap-y-1">
              <a href="#about" className="text-white/80 hover:text-white">عن القوافل الطبية</a>
              <a href="#committees" className="text-white/80 hover:text-white">الأنشطة</a>
              <a href="#events" className="text-white/80 hover:text-white">الفعاليات</a>
              <a href="#news" className="text-white/80 hover:text-white">الأخبار</a>
              <a href="#branch" className="text-white/80 hover:text-white">الفرع</a>
              <a href="#contact" className="text-white/80 hover:text-white">تواصل معنا</a>
            </nav>
          </div>
          <div className="grid gap-1.5 leading-loose">
            <p>
              العنوان: شارع فيصل، الطوابق — قدام بنزينة غازتك{" "}
              <a
                href="https://maps.app.goo.gl/kZoVsgLhMXCrdvri9?g_st=ac"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-white/90 underline underline-offset-4"
              >
                الخريطة
              </a>
            </p>
            <p>
              واتساب:{" "}
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer"
                dir="ltr"
                className="text-white/90"
              >
                01125437834
              </a>{" "}
              (@qwafeltebyfaisal)
            </p>
            <p>
              إيميل HR:{" "}
              <a href="mailto:hr.quafeltebyfaisal@gmail.com" dir="ltr" className="text-white/90">
                hr.quafeltebyfaisal@gmail.com
              </a>
            </p>
            <p>
              تليفون الفرع:{" "}
              <a href="tel:+20237891400" dir="ltr" className="text-white/90">
                +20237891400
              </a>{" "}
              · الخط الساخن:{" "}
              <a href="tel:19450" dir="ltr" className="text-white/90">
                19450
              </a>
            </p>
            <p>
              <a
                href={FACEBOOK_PAGE}
                target="_blank"
                rel="noreferrer"
                className="text-white/90 underline underline-offset-4"
              >
                صفحتنا على فيسبوك
              </a>
              {" "}· يوتيوب وتيك توك وإنستجرام قريبًا
            </p>
          </div>
          <p className="text-white/55">
            جمعية رسالة — فرع فيصل · قوافل طبية رسالة فيصل — كشف وتحاليل
            وعلاج مجانًا لأهالينا في القرى.
          </p>
        </div>
      </footer>
    </div>
  );
}



function PublicEventCard({ event }: { event: PublicEvent }) {
  const full = event.capacity != null && event.approvedCount >= event.capacity;
  return (
    <article className="flex flex-col rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(1,42,85,0.06)] transition hover:-translate-y-0.5 hover:border-[var(--brand-500)]/50 hover:shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`${chipCls} bg-[var(--brand-50)] text-[var(--brand-700)]`}>
          {KIND_LABELS[event.kind] ?? event.kind}
        </span>
        {full && (
          <span className={`${chipCls} bg-[#fbf4de] text-[#8a6d10] dark:bg-[var(--surface-alt)] dark:text-[var(--amber)]`}>
            الأماكن اكتملت
          </span>
        )}
      </div>
      <h3 className="mt-2.5 font-[family-name:var(--font-display)] text-xl font-bold leading-snug">
        {event.title}
      </h3>
      <div className="mt-2 grid gap-1.5 text-sm text-[var(--dim)]">
        <p className="flex items-center gap-2">
          <span className="text-[var(--brand-700)]">
            <Icon d={ICONS.calendar} />
          </span>
          {formatDateAr(event.date)}
          {event.time && (
            <span className="flex items-center gap-1.5">
              <ClockIcon /> {event.time}
            </span>
          )}
        </p>
        {event.location && (
          <p className="flex items-center gap-2">
            <span className="text-[var(--brand-700)]">
              <PinIcon />
            </span>
            {event.location}
          </p>
        )}
      </div>
      {event.description && (
        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--dim)]">
          {event.description}
        </p>
      )}
      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <span className="flex items-center gap-1.5 text-sm font-bold text-[var(--brand-700)]">
          <Icon d={ICONS.users} />
          {event.capacity != null
            ? `${arNum(event.approvedCount)} / ${arNum(event.capacity)} مقبولين`
            : `${arNum(event.approvedCount)} مقبولين`}
        </span>
        <a
          href="#portal"
          className={`${btnPrimary} !min-h-10 !px-4 !py-1.5 text-sm`}
        >
          قدّم من البوابة
          <Icon d={ICONS.arrow} />
        </a>
      </div>
    </article>
  );
}


function PortalAccess() {
  const [mode, setMode] = useState<"login" | "register" | "admin">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [profile, setProfile] = useState<VolunteerProfile | null>(null);
  const [regStep, setRegStep] = useState(1);
  const [committee, setCommittee] = useState(
    () => localStorage.getItem("qwafel-selected-committee") || (COMMITTEES[0] ?? "تنظيم"),
  );

  useEffect(() => {
    const onCommittee = (e: Event) => {
      setCommittee((e as CustomEvent<string>).detail);
      setMode("register");
    };
    window.addEventListener("qwafel-committee", onCommittee);
    const token = localStorage.getItem("qwafel-session-token");
    if (token) {
      fetchMe(token)
        .then((r) => setProfile(r.profile))
        .catch(() => localStorage.removeItem("qwafel-session-token"));
    }
    return () => window.removeEventListener("qwafel-committee", onCommittee);
  }, []);

  async function submitLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const fd = new FormData(e.currentTarget);
    try {
      const r = await loginVolunteer(String(fd.get("identifier") || ""), String(fd.get("password") || ""));
      localStorage.setItem("qwafel-session-token", r.token);
      setProfile(r.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة، جرّب تاني.");
    } finally { setBusy(false); }
  }

  async function submitRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) || "").trim();
    try {
      if (get("password") !== get("passwordConfirm")) throw new Error("الباسورد وتأكيده مش زي بعض.");
      const r = await registerVolunteer({
        name: get("name"), birthDate: get("birthDate"), phone: get("phone"),
        email: get("email"), password: get("password"), nationality: get("nationality"),
        governorate: get("governorate"), address: get("address"), college: get("college"),
        committee, experience: get("experience"), tshirt: get("tshirt"),
        wantsToLearn: get("wantsToLearn"), heardFrom: get("heardFrom"),
        emergencyName: get("emergencyName"), emergencyRelation: get("emergencyRelation"),
        emergencyPhone: get("emergencyPhone"), availability: get("availability"),
        hasHealthIssue: String(get("hasHealthIssue")==="yes"), healthIssueDetails: get("healthIssueDetails"),
        travelIssue: get("travelIssue"), travelIssueDetails: get("travelIssueDetails"), goals: get("goals"),
      });
      setProfile(r.profile);
      setNotice("تم التسجيل، وطلبك قيد المراجعة عند الإدارة.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة، جرّب تاني.");
    } finally { setBusy(false); }
  }

  if (profile) {
    return <VolunteerPortal profile={profile} notice={notice} onLogout={() => { const t=localStorage.getItem("qwafel-session-token")||""; void logoutApi(t).catch(()=>{}); localStorage.removeItem("qwafel-session-token"); setProfile(null); }} />;
  }

  const field = (label: string, name: string, props: Record<string, unknown> = {}) => (
    <div>
      <label htmlFor={`reg-${name}`} className={labelCls}>{label}</label>
      <input id={`reg-${name}`} name={name} className={inputCls} {...props} />
    </div>
  );

  return (
    <div>
      <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--surface-alt)] p-1" role="group" aria-label="دخول أو تسجيل جديد أو أدمن">
        {(["login", "register", "admin"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setError(""); }}
            className={`min-h-11 rounded-full px-4 py-2 text-sm font-bold transition ${mode === m ? "bg-[var(--surface)] text-[var(--accent)] shadow" : "text-[var(--dim)]"}`}>
            {m === "login" ? "دخول المتطوعين" : m === "register" ? "تسجيل جديد" : "الأدمنز"}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      {mode === "admin" ? <AdminPanel /> : mode === "login" ? (
        <form className="pt-6" onSubmit={submitLogin}>
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">أهلًا بيك من جديد</h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">ادخل برقم تليفونك أو اسمك بالكامل أو إيميلك، ومعاهم الباسورد.</p>
          <label htmlFor="login-identifier" className={`${labelCls} mt-5`}>رقم التليفون أو الاسم أو الإيميل</label>
          <input id="login-identifier" name="identifier" {...FIELDS.loginWithPassword.identifier} className={inputCls} autoComplete="username" placeholder="01xxxxxxxxx أو اسمك بالكامل أو name@example.com" />
          <label htmlFor="login-password" className={`${labelCls} mt-4`}>الباسورد</label>
          <div className="relative">
            <input id="login-password" name="password" {...FIELDS.loginWithPassword.password} type={showPassword ? "text" : "password"} autoComplete="current-password" dir="ltr" className={`${inputCls} pl-20 text-left`} placeholder="••••••••" />
            <button type="button" className="absolute left-2 top-1/2 min-h-9 -translate-y-1/2 rounded-full px-3 text-sm font-bold text-[var(--accent)]" onClick={() => setShowPassword((v) => !v)}>{showPassword ? "إخفاء" : "إظهار"}</button>
          </div>
          <button type="submit" disabled={busy} className={`${btnPrimary} mt-5 w-full`}>{busy ? "بنراجع…" : "دخول"}</button>
          <p className="mt-3 text-center text-sm text-[var(--dim)]">نسيت الباسورد؟ <a className="font-bold text-[var(--accent)]" target="_blank" rel="noreferrer" href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("أهلًا، أنا متطوع في قوافل طبية فيصل ونسيت باسورد بوابة المتطوعين.")}`}>كلمنا واتساب على 01125437834</a></p>
        </form>
      ) : (
        <form className="pt-6" onSubmit={submitRegister}>
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">تسجيل متطوع جديد</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">بياناتك بتروح للإدارة للمراجعة قبل الاعتماد.</p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm font-bold">
            {["البيانات الشخصية","اللجنة والتفاصيل","الطوارئ والتأكيد"].map((t,i)=>(
              <div key={t} className={`rounded-xl px-2 py-2 ${regStep===i+1?"bg-[var(--accent)] text-white":"bg-[var(--surface-alt)] text-[var(--dim)]"}`}>{i+1}. {t}</div>
            ))}
          </div>

          <div className={regStep===1?"mt-5 grid gap-4 sm:grid-cols-2":"hidden"}>
            {field("الاسم بالكامل *", "name", { required: regStep===1, minLength: 3, placeholder: "مثال: أحمد محمد علي" })}
            {field("تاريخ الميلاد *", "birthDate", { required: regStep===1, type: "date" })}
            {field("رقم الموبايل *", "phone", { required: regStep===1, inputMode: "tel", placeholder: "01xxxxxxxxx" })}
            {field("الإيميل *", "email", { required: regStep===1, type: "email", placeholder: "example@email.com" })}
            {field("الجنسية", "nationality", { placeholder: "مصرية" })}
            <div>
              <label htmlFor="reg-governorate" className={labelCls}>المحافظة *</label>
              <select id="reg-governorate" name="governorate" required={regStep===1} className={inputCls} defaultValue="">
                <option value="" disabled>اختار محافظتك</option><option>القاهرة</option><option>الجيزة</option>
              </select>
            </div>
            {field("العنوان بالتفصيل", "address", { placeholder: "الحي / المنطقة / الشارع" })}
            {field("الكلية والفرقة", "college", { placeholder: "مثال: طب بشري — الفرقة الرابعة" })}
          </div>

          <div className={regStep===2?"mt-5 grid gap-4 sm:grid-cols-2":"hidden"}>
            <div>
              <label htmlFor="reg-committee" className={labelCls}>اللجنة *</label>
              <select id="reg-committee" value={committee} onChange={(e) => setCommittee(e.target.value)} className={inputCls}>
                {COMMITTEES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            {field("متاح إمتى؟ *", "availability", { required: regStep===2, placeholder: "مثال: الجمعة والسبت / بعد الجامعة" })}
            {field("خبرة سابقة", "experience", { placeholder: "شاركت معانا أو في عمل تطوعي قبل كده؟" })}
            <div>
              <label htmlFor="reg-tshirt" className={labelCls}>معاك تي شيرت النشاط؟</label>
              <select id="reg-tshirt" name="tshirt" className={inputCls}><option>لأ</option><option>أيوه</option></select>
            </div>
            {field("عايز تتعلم إيه؟", "wantsToLearn", { placeholder: "مهارة أو لجنة عايز تطور نفسك فيها" })}
            {field("أهدافك من التطوع", "goals", { placeholder: "عايز تحقق إيه معانا؟" })}
            {field("عرفت عننا منين؟", "heardFrom", { placeholder: "فيسبوك / صاحب / الجامعة…" })}
            <div>
              <label htmlFor="reg-health" className={labelCls}>عندك مشكلة صحية الإدارة لازم تعرفها؟ *</label>
              <select id="reg-health" name="hasHealthIssue" className={inputCls} defaultValue="no"><option value="no">لأ</option><option value="yes">أيوه</option></select>
            </div>
            {field("تفاصيل المشكلة الصحية إن وجدت", "healthIssueDetails", { placeholder: "اكتبها باختصار" })}
            <div>
              <label htmlFor="reg-travel" className={labelCls}>عندك مشكلة في السفر للقوافل أو الكامبات؟ *</label>
              <select id="reg-travel" name="travelIssue" className={inputCls} defaultValue="none">
                <option value="none">لأ، مفيش مشكلة</option><option value="camps_only">الكامبات بس</option><option value="all">القوافل والكامبات</option>
              </select>
            </div>
            {field("تفاصيل مشكلة السفر إن وجدت", "travelIssueDetails", { placeholder: "اكتبها باختصار" })}
          </div>

          <div className={regStep===3?"mt-5 grid gap-4 sm:grid-cols-2":"hidden"}>
            {field("اسم قريب للطوارئ *", "emergencyName", { required: regStep===3 })}
            {field("صلة القرابة", "emergencyRelation", { placeholder: "أب / أم / أخ" })}
            {field("رقم موبايل الطوارئ *", "emergencyPhone", { required: regStep===3, inputMode: "tel", placeholder: "01xxxxxxxxx" })}
            <div className="rounded-xl bg-[var(--surface-alt)] p-3 text-sm text-[var(--dim)]">راجع بياناتك، واعمل باسورد هتدخل بيه بعد كده برقمك أو اسمك أو إيميلك.</div>
            {field("الباسورد *", "password", { required: regStep===3, type: "password", minLength: 6, autoComplete: "new-password" })}
            {field("تأكيد الباسورد *", "passwordConfirm", { required: regStep===3, type: "password", minLength: 6, autoComplete: "new-password" })}
          </div>

          <div className="mt-5 flex gap-3">
            {regStep>1 && <button type="button" className={btnGhost} onClick={()=>setRegStep(regStep-1)}>رجوع</button>}
            {regStep<3
              ? <button type="button" className={`${btnPrimary} flex-1`} onClick={(e)=>{const f=e.currentTarget.form; if(f?.reportValidity()) setRegStep(regStep+1);}}>التالي</button>
              : <button type="submit" disabled={busy} className={`${btnPrimary} flex-1`}>{busy ? "بنبعت…" : "سجّل"}</button>}
          </div>
        </form>
      )}
    </div>
  );
}

function VolunteerPortal({profile,notice,onLogout}:{profile:VolunteerProfile;notice:string;onLogout:()=>void}){
 const token=localStorage.getItem("qwafel-session-token")||"";
 const [home,setHome]=useState<VolunteerHome|null>(null);
 const [tab,setTab]=useState("home"); const [error,setError]=useState(""); const [msg,setMsg]=useState(notice||"");
 const load=()=>fetchHome(token).then(setHome).catch(e=>setError(e.message));
 useEffect(()=>{if(token)void load();},[]);
 const act=async(fn:()=>Promise<unknown>,ok:string)=>{try{await fn();setMsg(ok);await load();}catch(e){setError(e instanceof Error?e.message:"حصلت مشكلة.");}};
 return <section className="pt-2" aria-label="بوابة المتطوع">
  <div className="flex flex-wrap items-start justify-between gap-3">
   <div><h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">أهلًا {profile.name}</h3>
   <p className="mt-1 text-sm text-[var(--dim)]">{profile.committee} · حالة الحساب: <strong>{profile.statusLabel}</strong>{home?.unreadCount?` · ${home.unreadCount} إشعار جديد`:""}</p></div>
   <button className={btnGhost} onClick={onLogout}>تسجيل خروج</button>
  </div>
  {profile.status==="pending"&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">طلبك قيد المراجعة عند الإدارة. أول ما يتعتمد هتقدر تقدم في القوافل والفعاليات.</p>}
  {msg&&<p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</p>}
  {error&&<p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
  <div className="mt-4 flex flex-wrap gap-2">
   {[["home","الرئيسية"],["events","القوافل والفعاليات"],["announcements","الإعلانات"],["polls","الاستطلاعات"],["feedback","اقتراح أو شكوى"],["profile","ملفي"]].map(([k,t]:any)=>(
    <button key={k} onClick={()=>setTab(k)} className={tab===k?btnPrimary:btnGhost}>{t}{k==="announcements"&&home?.unreadCount?` (${home.unreadCount})`:""}</button>))}
  </div>
  {!home?<Loading/>:<div className="mt-5 grid max-h-[620px] gap-3 overflow-auto pr-1">
   {(tab==="home"||tab==="announcements")&&home.announcements.map(a=>(
    <article key={a.id} className="rounded-2xl border border-[var(--border)] p-4">
     <strong>{a.title}</strong>{!a.isRead&&<span className="mr-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">جديد</span>}
     <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{a.body}</p>
     {!a.isRead&&<button className={`${btnGhost} mt-2`} onClick={()=>void act(()=>readAnnouncement(token,a.id),"اتعلم كمقروء.")}>علّم كمقروء</button>}
    </article>))}
   {(tab==="home"||tab==="events")&&home.events.map(e=>(
    <article key={e.id} className="rounded-2xl border border-[var(--border)] p-4">
     <div className="flex flex-wrap justify-between gap-2"><strong>{e.title}</strong><span className="text-sm font-bold">{KIND_LABELS[e.kind]??e.kind}</span></div>
     <p className="mt-1 text-sm text-[var(--dim)]">{formatDateAr(e.date)}{e.time?` · ${e.time}`:""}{e.location?` · ${e.location}`:""}</p>
     {e.description&&<p className="mt-1 text-sm text-[var(--dim)]">{e.description}</p>}
     <p className="mt-1 text-sm font-semibold">{e.approvedCount} مقبول{e.capacity?` من ${e.capacity}`:""} · {e.pendingCount} قيد المراجعة</p>
     {e.myStatus?<div className="mt-2 flex items-center gap-2"><span className="font-bold">{e.myStatus==="approved"?"مقبول":e.myStatus==="rejected"?"مرفوض":"قدمت — قيد المراجعة"}</span>
       <button className={btnGhost} onClick={()=>void act(()=>cancelEvent(token,e.id),"اتلغى تقديمك.")}>إلغاء التقديم</button></div>
      :<button className={`${btnPrimary} mt-2`} disabled={profile.status!=="approved"} onClick={()=>void act(()=>applyEvent(token,e.id),"تم التقديم، وطلبك قيد المراجعة.")}>قدّم</button>}
    </article>))}
   {tab==="polls"&&home.polls.map(p=>{const total=p.options.reduce((a,o)=>a+o.votes,0);return(
    <article key={p.id} className="rounded-2xl border border-[var(--border)] p-4"><strong>{p.question}</strong>
     <div className="mt-3 grid gap-2">{p.options.map(o=>(
      <button key={o.id} disabled={p.status!=="open"} onClick={()=>void act(()=>votePoll(token,p.id,o.id),"اتسجل صوتك.")}
       className="rounded-xl border border-[var(--border)] p-3 text-right">
       <span className="flex justify-between"><span>{o.label}{p.myOptionId===o.id?" ✓":""}</span><span>{total?Math.round(o.votes/total*100):0}% ({o.votes})</span></span>
       <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[var(--surface-alt)]"><span className="block h-full bg-[var(--accent)]" style={{width:`${total?o.votes/total*100:0}%`}}/></span>
      </button>))}</div>
     {p.status!=="open"&&<p className="mt-2 text-sm text-[var(--dim)]">الاستطلاع مقفول.</p>}
    </article>);})}
   {tab==="feedback"&&<form className="grid gap-3" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);void act(()=>sendFeedback(token,String(fd.get("kind")),String(fd.get("message"))),"وصلت للإدارة، شكرًا.");e.currentTarget.reset();}}>
     <select name="kind" className={inputCls}><option value="suggestion">اقتراح</option><option value="complaint">شكوى</option></select>
     <textarea name="message" required minLength={3} rows={5} className={inputCls} placeholder="اكتب اقتراحك أو شكواك"/>
     <button className={btnPrimary}>ابعت للإدارة</button></form>}
   {tab==="profile"&&<div className="rounded-2xl border border-[var(--border)] p-4 text-sm leading-loose">
     <p>الاسم: <strong>{profile.name}</strong></p><p>اللجنة: <strong>{profile.committee}</strong></p>
     <p>الموبايل: <span dir="ltr">{profile.phone}</span></p><p>الإيميل: {profile.email}</p>
     <p>حالة الحساب: <strong>{profile.statusLabel}</strong></p>
     <p className="text-[var(--dim)]">سجل تقديمك بيظهر في تبويب القوافل والفعاليات جنب كل فعالية قدمت فيها.</p></div>}
   {tab==="home"&&home.announcements.length===0&&home.events.length===0&&<p className="text-sm text-[var(--dim)]">مفيش إعلانات أو فعاليات معلنة دلوقتي.</p>}
  </div>}
 </section>;
}

function AdminPanel(){
 const [token,setToken]=useState(()=>localStorage.getItem("qwafel-admin-token")||"");
 const [tab,setTab]=useState("volunteers"); const [error,setError]=useState(""); const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
 const [volunteers,setVolunteers]=useState<AdminVolunteer[]>([]); const [status,setStatus]=useState(""); const [q,setQ]=useState("");
 const [content,setContent]=useState<any>({events:[],announcements:[],polls:[]}); const [feedback,setFeedback]=useState<any[]>([]);
 const [apps,setApps]=useState<Record<number,any[]>>({}); const [editEvent,setEditEvent]=useState<any>(null);
 async function load(t=token){if(!t)return;setBusy(true);try{
   const [v,c,f]=await Promise.all([fetchAdminVolunteers(t,status,q),fetchAdminContent(t),fetchFeedback(t)]);
   setVolunteers(v.volunteers);setContent(c);setFeedback(f.feedback);
 }catch(e){setError(e instanceof Error?e.message:"حصلت مشكلة.");}finally{setBusy(false);}}
 useEffect(()=>{if(token)void load(token);},[]);
 const act=async(fn:()=>Promise<unknown>,ok:string)=>{try{await fn();setMsg(ok);await load();}catch(e){setError(e instanceof Error?e.message:"حصلت مشكلة.");}};
 if(!token)return <form className="grid gap-4 pt-6" onSubmit={async e=>{e.preventDefault();setBusy(true);const fd=new FormData(e.currentTarget);
   try{const r=await loginAdmin(String(fd.get("email")),String(fd.get("password")));localStorage.setItem("qwafel-admin-token",r.token);setToken(r.token);await load(r.token);}
   catch(err){setError(err instanceof Error?err.message:"بيانات الدخول مش صحيحة.");}finally{setBusy(false);}}}>
  <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">دخول الأدمنز</h3>
  {error&&<p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
  <div><label className={labelCls} htmlFor="admin-email">الإيميل</label><input id="admin-email" name="email" type="email" required className={inputCls} autoComplete="username"/></div>
  <div><label className={labelCls} htmlFor="admin-password">الباسورد</label><input id="admin-password" name="password" type="password" required className={inputCls} autoComplete="current-password" dir="ltr"/></div>
  <button disabled={busy} className={btnPrimary}>{busy?"بنراجع…":"دخول الأدمن"}</button></form>;
 const download=(name:string,text:string,type:string)=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();};
 return <section className="pt-6" aria-label="لوحة الأدمن">
  <div className="flex flex-wrap justify-between gap-3"><h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">لوحة الإدارة</h3>
   <button className={btnGhost} onClick={()=>{localStorage.removeItem("qwafel-admin-token");setToken("");}}>خروج</button></div>
  {msg&&<p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</p>}
  {error&&<p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
  <div className="mt-4 flex flex-wrap gap-2">
   {[["volunteers",`المتطوعين (${volunteers.length})`],["events","الفعاليات"],["announcements","الإعلانات"],["polls","الاستطلاعات"],["feedback",`الاقتراحات (${feedback.length})`],["export","تصدير"]].map(([k,t]:any)=>(
    <button key={k} onClick={()=>setTab(k)} className={tab===k?btnPrimary:btnGhost}>{t}</button>))}
  </div>
  <div className="mt-5 grid max-h-[640px] gap-3 overflow-auto pr-1">
  {tab==="volunteers"&&<>
   <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
    <input className={inputCls} placeholder="دور بالاسم أو الرقم أو اللجنة" value={q} onChange={e=>setQ(e.target.value)}/>
    <select className={inputCls} value={status} onChange={e=>setStatus(e.target.value)}><option value="">كل الحالات</option><option value="pending">قيد المراجعة</option><option value="approved">مقبول</option><option value="rejected">مرفوض</option></select>
    <button className={btnPrimary} disabled={busy} onClick={()=>void load()}>بحث</button></div>
   {volunteers.map((v:any)=><article key={v.id} className="rounded-2xl border border-[var(--border)] p-4">
    <div className="flex flex-wrap justify-between gap-2"><strong>{v.name}</strong><span className="text-sm font-bold">{v.status==="approved"?"مقبول":v.status==="rejected"?"مرفوض":"قيد المراجعة"}</span></div>
    <p className="mt-1 text-sm text-[var(--dim)]">{v.committee} · <span dir="ltr">{v.phone}</span> · {v.email}</p>
    <p className="text-sm text-[var(--dim)]">{[v.college,v.governorate,v.address,v.birth_date].filter(Boolean).join(" · ")}</p>
    <p className="text-sm text-[var(--dim)]">{[v.availability&&`متاح: ${v.availability}`,v.experience,v.goals,v.wants_to_learn].filter(Boolean).join(" · ")}</p>
    {(v.has_health_issue||v.travel_issue!=="none")&&<p className="text-sm font-semibold text-amber-800">{[v.health_issue_details,v.travel_issue_details].filter(Boolean).join(" · ")}</p>}
    <p className="text-sm text-[var(--dim)]">طوارئ: {v.emergency_name} <span dir="ltr">{v.emergency_phone}</span></p>
    <div className="mt-3 flex flex-wrap gap-2">
     <button className={btnPrimary} onClick={()=>void act(()=>setVolunteerStatus(token,v.id,"approved"),"اتعتمد.")}>اعتماد</button>
     <button className={btnGhost} onClick={()=>void act(()=>setVolunteerStatus(token,v.id,"rejected"),"اترفض.")}>رفض</button>
     <button className={btnGhost} onClick={()=>void act(()=>setVolunteerStatus(token,v.id,"pending"),"رجع قيد المراجعة.")}>قيد المراجعة</button>
     <button className={btnGhost} onClick={()=>{const p=prompt("باسورد مؤقت جديد للمتطوع (6 على الأقل)");if(p)void act(()=>resetVolunteerPassword(token,v.id,p),"اتعمل باسورد مؤقت.");}}>باسورد مؤقت</button>
    </div></article>)}
  </>}
  {tab==="events"&&<>
   <form key={editEvent?.id||"new"} className="grid gap-3 rounded-2xl border border-[var(--border)] p-4 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const d:any=Object.fromEntries(fd.entries());void act(()=>adminSaveEvent(token,{...d,id:editEvent?.id,capacity:d.capacity?Number(d.capacity):null}),"اتحفظت الفعالية.");setEditEvent(null);e.currentTarget.reset();}}>
    <strong className="sm:col-span-2">{editEvent?"تعديل فعالية":"فعالية أو قافلة جديدة"}</strong>
    <input name="title" required defaultValue={editEvent?.title||""} className={inputCls} placeholder="العنوان"/>
    <select name="kind" defaultValue={editEvent?.kind||"convoy"} className={inputCls}>{Object.entries(KIND_LABELS).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
    <input name="date" type="date" required defaultValue={editEvent?.date||""} className={inputCls}/>
    <input name="time" defaultValue={editEvent?.time||""} className={inputCls} placeholder="الوقت"/>
    <input name="location" defaultValue={editEvent?.location||""} className={inputCls} placeholder="المكان"/>
    <input name="capacity" type="number" min="1" defaultValue={editEvent?.capacity||""} className={inputCls} placeholder="العدد المطلوب"/>
    <textarea name="description" defaultValue={editEvent?.description||""} className={`${inputCls} sm:col-span-2`} placeholder="الوصف"/>
    <button className={btnPrimary}>حفظ</button>{editEvent&&<button type="button" className={btnGhost} onClick={()=>setEditEvent(null)}>إلغاء التعديل</button>}
   </form>
   {content.events.map((e:any)=><article key={e.id} className="rounded-2xl border border-[var(--border)] p-4">
    <strong>{e.title}</strong><p className="text-sm text-[var(--dim)]">{formatDateAr(e.date)} · {e.approvedCount} مقبول · {e.pendingCount} قيد المراجعة</p>
    <div className="mt-2 flex flex-wrap gap-2">
     <button className={btnGhost} onClick={()=>setEditEvent(e)}>تعديل</button>
     <button className={btnGhost} onClick={async()=>{const r=await fetchApplications(token,e.id);setApps({...apps,[e.id]:r.applications});}}>المتقدمين</button>
     <button className={btnGhost} onClick={()=>{if(confirm("حذف الفعالية وطلباتها؟"))void act(()=>adminDelete(token,"events",e.id),"اتحذفت.");}}>حذف</button></div>
    {(apps[e.id]||[]).map((a:any)=><div key={a.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm">
      <span>{a.name} · {a.committee} · <span dir="ltr">{a.phone}</span> · {a.status}</span>
      <span className="flex gap-1">{["approved","rejected","pending"].map(st=><button key={st} className={btnGhost} onClick={()=>void act(async()=>{await setApplicationStatus(token,a.id,st);const r=await fetchApplications(token,e.id);setApps({...apps,[e.id]:r.applications});},"اتحدثت الحالة.")}>{st==="approved"?"اعتماد":st==="rejected"?"رفض":"مراجعة"}</button>)}</span></div>)}
   </article>)}
  </>}
  {tab==="announcements"&&<>
   <form className="grid gap-3 rounded-2xl border border-[var(--border)] p-4" onSubmit={e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget).entries());void act(()=>adminCreateAnnouncement(token,d),"اتنشر الإعلان.");e.currentTarget.reset();}}>
    <input name="title" required className={inputCls} placeholder="عنوان الإعلان"/>
    <textarea name="body" required rows={4} className={inputCls} placeholder="نص الإعلان"/>
    <select name="audience" className={inputCls}><option value="all">كل المتطوعين</option>{COMMITTEES.map(c=><option key={c} value={c}>{c}</option>)}</select>
    <button className={btnPrimary}>نشر</button></form>
   {content.announcements.map((a:any)=><article key={a.id} className="rounded-2xl border border-[var(--border)] p-4"><strong>{a.title}</strong>
    <p className="text-sm text-[var(--dim)]">{a.body} · {a.audience==="all"?"الكل":a.audience}</p>
    <button className={`${btnGhost} mt-2`} onClick={()=>void act(()=>adminDelete(token,"announcements",a.id),"اتحذف.")}>حذف</button></article>)}
  </>}
  {tab==="polls"&&<>
   <form className="grid gap-3 rounded-2xl border border-[var(--border)] p-4" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);void act(()=>adminCreatePoll(token,{question:fd.get("question"),options:String(fd.get("options")).split("\n")}),"اتعمل الاستطلاع.");e.currentTarget.reset();}}>
    <input name="question" required className={inputCls} placeholder="سؤال الاستطلاع"/>
    <textarea name="options" required rows={4} className={inputCls} placeholder={"كل اختيار في سطر\nاختيار 1\nاختيار 2"}/>
    <button className={btnPrimary}>إنشاء</button></form>
   {content.polls.map((p:any)=><article key={p.id} className="rounded-2xl border border-[var(--border)] p-4"><strong>{p.question}</strong>
    <p className="text-sm text-[var(--dim)]">{p.options.map((o:any)=>`${o.label}: ${o.votes}`).join(" · ")}</p>
    <div className="mt-2 flex gap-2"><button className={btnGhost} onClick={()=>void act(()=>adminPollStatus(token,p.id,p.status==="open"?"closed":"open"),"اتحدث.")}>{p.status==="open"?"قفل":"فتح"}</button>
    <button className={btnGhost} onClick={()=>void act(()=>adminDelete(token,"polls",p.id),"اتحذف.")}>حذف</button></div></article>)}
  </>}
  {tab==="feedback"&&feedback.map((f:any)=><article key={f.id} className="rounded-2xl border border-[var(--border)] p-4">
    <strong>{f.kind==="complaint"?"شكوى":"اقتراح"} — {f.name}</strong><p className="text-sm text-[var(--dim)]">{f.committee} · <span dir="ltr">{f.phone}</span></p><p className="mt-1">{f.message}</p></article>)}
  {tab==="export"&&<div className="grid gap-3 rounded-2xl border border-[var(--border)] p-4">
    <p className="text-sm text-[var(--dim)]">نسخة احتياطية وقائمة متطوعين، من غير باسوردات أو هاشات أو صور مستندات.</p>
    <button className={btnPrimary} onClick={async()=>download("qwafel-backup.json",JSON.stringify(await fetchExport(token),null,2),"application/json")}>تنزيل نسخة JSON</button>
    <button className={btnGhost} onClick={()=>{const rows=[["الاسم","الموبايل","الإيميل","اللجنة","الحالة"],...volunteers.map((v:any)=>[v.name,v.phone,v.email,v.committee,v.status])];
      download("volunteers.csv","\ufeff"+rows.map(r=>r.map((x:any)=>`"${String(x??"").replaceAll('"','""')}"`).join(",")).join("\n"),"text/csv");}}>تنزيل المتطوعين Excel/CSV</button>
  </div>}
  </div>
 </section>;
}
