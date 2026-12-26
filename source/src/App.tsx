import { useEffect, useState, type ReactNode } from "react";
import { SafeAreaTopScrim } from "./static-ui";
import { adminCreateAnnouncement, adminCreatePoll, adminDelete, adminPollStatus, adminSaveEvent, applyEvent, cancelEvent, deleteCadre, fetchAdminContent, fetchAdminMe, fetchAdminVolunteers, fetchAdminVolunteerPhotos, fetchCadre, saveCadre, fetchApplications, fetchExport, fetchFeedback, fetchHome, fetchMe, fetchPublicHome, fetchPushPublicKey, subscribePush, unsubscribePush, askAi, processEmailOutbox, loginAdmin, mfaSetup, mfaConfirm, mfaDisable, loginVolunteer, logoutApi, readAnnouncement, registerVolunteer, resetVolunteerPassword, sendFeedback, setApplicationAttendance, setApplicationStatus, resetVolunteerPenalty, setVolunteerNote, setVolunteerRating, setVolunteerStatus, setVolunteerInterview, setVolunteerRole, votePoll, type AdminVolunteer, type VolunteerHome, type VolunteerProfile } from "./api";
const sliderDeparture = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/slider-departure.webp?v=1";
const sliderOrganization = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/slider-organization.webp?v=1";
const sliderLab = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/slider-lab.webp?v=1";
const sliderPharmacyWindow = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/slider-pharmacy-window.webp?v=1";
const committeeExplore = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-explore.webp?v=1";
const committeePublicity = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-publicity.webp?v=1";
const committeeClinics = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-clinics.webp?v=1";
const committeeInfection = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-infection.webp?v=1";
const committeeDoctors = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-doctors.webp?v=1";
const committeeOrganization = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-organization.webp?v=1";
const committeeLab = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-lab.webp?v=1";
const committeePharmacy = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-pharmacy.webp?v=1";
const committeeAwareness = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-awareness.webp?v=1";
const committeeMedia = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-media.webp?v=1";
const committeeChildren = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-children.webp?v=1";
const committeeWorkshop = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-workshop.webp?v=1";
const committeeDental = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-dental.webp?v=1";
const committeeHr = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/committee-hr.webp?v=1";
const aboutConvoy = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/about-convoy.webp?v=1";
const helpVolunteer = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/help-volunteer.webp?v=1";
const helpDonate = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/help-donate.webp?v=1";
const helpSponsor = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/help-sponsor.webp?v=1";
const newsCampAila = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/news-camp-aila.webp?v=1";
const newsWadiCamp = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/news-wadi-camp.webp?v=1";
const branchLogo = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/logo.png?v=1";
const sameeLogo = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/img/samee-alqawafel.webp?v=1";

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
  formatDateRangeAr,
  todayCairo,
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
  download: "M12 3v12M7 10l5 5 5-5M4 21h16",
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


function urlBase64ToUint8Array(base64String:string){
 const padding="=".repeat((4-base64String.length%4)%4);
 const base64=(base64String+padding).replace(/-/g,"+").replace(/_/g,"/");
 const raw=atob(base64);const out=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
 return out;
}
function PushButton({token}:{token:string}){
 const [state,setState]=useState<"loading"|"unsupported"|"denied"|"off"|"on"|"busy">("loading");
 const [note,setNote]=useState("");
 useEffect(()=>{void (async()=>{
   if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){setState("unsupported");return;}
   if(Notification.permission==="denied"){setState("denied");return;}
   try{
     const reg=await navigator.serviceWorker.register(new URL("sw.js",window.location.href));
     const sub=await reg.pushManager.getSubscription();
     setState(sub?"on":"off");
   }catch{setState("unsupported");}
 })();},[]);
 const enable=async()=>{
   setState("busy");setNote("");
   try{
     const permission=await Notification.requestPermission();
     if(permission!=="granted"){setState(permission==="denied"?"denied":"off");return;}
     const reg=await navigator.serviceWorker.register(new URL("sw.js",window.location.href));
     await navigator.serviceWorker.ready;
     const {publicKey}=await fetchPushPublicKey();
     let sub=await reg.pushManager.getSubscription();
     if(!sub) sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(publicKey)});
     await subscribePush(token,sub.toJSON());
     setState("on");setNote("الإشعارات شغالة. أي فعالية جديدة هتوصلك على الموبايل.");
   }catch(e){setState("off");setNote(e instanceof Error?e.message:"ما عرفناش نفعّل الإشعارات.");}
 };
 const disable=async()=>{
   setState("busy");
   try{
     const reg=await navigator.serviceWorker.getRegistration(new URL("sw.js",window.location.href));
     const sub=await reg?.pushManager.getSubscription();
     if(sub){await unsubscribePush(token,sub.endpoint);await sub.unsubscribe();}
     setState("off");setNote("الإشعارات اتقفلت على الجهاز ده.");
   }catch{setState("on");}
 };
 if(state==="loading")return null;
 return <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-alt)] p-3 text-sm">
  <div className="flex flex-wrap items-center justify-between gap-2">
   <span><strong>إشعارات الفعاليات الجديدة</strong><span className="block text-[var(--dim)]">{state==="on"?"شغالة على الجهاز ده.":state==="denied"?"الإشعارات محظورة من إعدادات المتصفح.":state==="unsupported"?"المتصفح ده مش بيدعم إشعارات الموبايل. على آيفون ضيف الموقع للشاشة الرئيسية الأول.":"فعّلها عشان أي فعالية جديدة توصلك على موبايلك."}</span></span>
   {state==="on"?<button type="button" className={btnGhost} onClick={()=>void disable()}>قفل الإشعارات</button>
    :(state==="off"||state==="busy")&&<button type="button" disabled={state==="busy"} className={btnPrimary} onClick={()=>void enable()}>{state==="busy"?"بنفعّل…":"تفعيل الإشعارات"}</button>}
  </div>
  {note&&<p className="mt-2 font-semibold">{note}</p>}
 </div>;
}
function AiAssistant(){
 const [open,setOpen]=useState(false);
 const [messages,setMessages]=useState<{role:string;content:string}[]>([{role:"assistant",content:"أهلًا بيك، أنا سميع القوافل 👂🧠 بسمع الخير اللي بيدور في دماغ المتطوعين. اسألني عن القوافل والتطوع واللجان والفرع بس."}]);
 const [input,setInput]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 const send=async()=>{
   const text=input.trim();if(!text||busy)return;
   const next=[...messages,{role:"user",content:text}];
   setMessages(next);setInput("");setBusy(true);setError("");
   try{
     const r=await askAi(next.slice(-6));
     setMessages([...next,{role:"assistant",content:r.reply}]);
   }catch(e){setError(e instanceof Error?e.message:"سميع مش متاح دلوقتي.");}
   finally{setBusy(false);}
 };
 return <>
  {open&&<section aria-label="سميع القوافل، مساعد الذكاء الاصطناعي" className="fixed bottom-40 left-3 z-[70] flex max-h-[65vh] w-[min(92vw,390px)] flex-col overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:left-5">
   <header className="hero-brand flex items-center justify-between p-4 text-white">
    <div className="flex items-center gap-3"><img src={sameeLogo} alt="سميع القوافل" className="h-12 w-12 rounded-full object-cover ring-2 ring-white/70"/><div><strong className="block">سميع القوافل</strong><span className="text-xs text-white/85">بيسمعك ويساعدك في أسئلة القوافل والتطوع واللجان والفرع بس</span></div></div>
    <button type="button" aria-label="قفل سميع القوافل" className="rounded-full bg-white/15 px-3 py-1 font-bold" onClick={()=>setOpen(false)}>×</button>
   </header>
   <div className="grid flex-1 gap-2 overflow-y-auto p-3 text-sm leading-relaxed">
    {messages.map((m,i)=><p key={i} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl p-3 ${m.role==="user"?"justify-self-start bg-[var(--accent)] text-[var(--on-accent)]":"justify-self-end bg-[var(--surface-alt)]"}`}>{m.content}</p>)}
    {busy&&<p className="justify-self-end rounded-2xl bg-[var(--surface-alt)] p-3">بيفكر…</p>}
    {error&&<p className="rounded-2xl bg-red-50 p-3 font-semibold text-red-700">{error}</p>}
   </div>
   <form className="flex gap-2 border-t border-[var(--border)] p-3" onSubmit={e=>{e.preventDefault();void send();}}>
    <input className={inputCls} value={input} maxLength={1000} onChange={e=>setInput(e.target.value)} placeholder="اسأل سميع عن القوافل أو التطوع…"/>
    <button disabled={busy||!input.trim()} className={btnPrimary}>ابعت</button>
   </form>
   <p className="px-3 pb-3 text-[11px] text-[var(--dim)]">إجابات سميع ممكن تغلط. ما تبعتلوش باسورد أو بيانات شخصية أو حساسة، وهو مش للأسئلة الطبية أو الطوارئ — في الطوارئ كلّم الإسعاف 123 فورًا.</p>
  </section>}
  <button type="button" onClick={()=>setOpen(v=>!v)} aria-label={open?"قفل سميع القوافل":"اسأل سميع القوافل"} className="fixed bottom-24 left-3 z-[70] flex items-center gap-2 rounded-full bg-[var(--accent)] py-2 pl-4 pr-2 font-bold text-[var(--on-accent)] shadow-2xl sm:left-5">
   <img src={sameeLogo} alt="" className="h-10 w-10 rounded-full object-cover ring-2 ring-white/70"/>
   {open?"قفل سميع":"اسأل سميع القوافل"}
  </button>
 </>;
}
export function App() {
  const [view, setView] = useState<"public" | "volunteer" | "admin">("public");
  const [profile, setProfile] = useState<VolunteerProfile | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const onAuth = (e: Event) => {
      const d = (e as CustomEvent<any>).detail || {};
      if (d.type === "volunteer") { setProfile(d.profile); setNotice(d.notice || ""); setView("volunteer"); location.hash = "portal-app"; }
      if (d.type === "admin") { setView("admin"); location.hash = "admin-app"; }
      if (d.type === "public") { setView("public"); location.hash = "home"; }
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("qwafel-auth", onAuth);
    const token = localStorage.getItem("qwafel-session-token");
    if (token) {
      fetchMe(token).then((r) => { setProfile(r.profile); setView("volunteer"); })
        .catch(() => localStorage.removeItem("qwafel-session-token"));
    } else if (localStorage.getItem("qwafel-admin-token")) {
      setView("admin");
    }
    return () => window.removeEventListener("qwafel-auth", onAuth);
  }, []);

  const backToSite = () => { setView("public"); location.hash = "home"; window.scrollTo({ top: 0 }); };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      {view === "volunteer" && profile ? (
        <AppShell title="بوابة المتطوعين" subtitle="قوافلك وإعلاناتك وملفك في مكان واحد" onBack={backToSite}>
          <VolunteerPortal profile={profile} notice={notice} onLogout={() => {
            const t = localStorage.getItem("qwafel-session-token") || "";
            void logoutApi(t).catch(() => {});
            localStorage.removeItem("qwafel-session-token");
            setProfile(null); backToSite();
          }} />
        </AppShell>
      ) : view === "admin" ? (
        <AppShell title="لوحة الإدارة" subtitle="المتطوعين والفعاليات والإعلانات والاستطلاعات" onBack={backToSite}>
          <AdminPanel onLogout={backToSite} />
        </AppShell>
      ) : (
        <PublicSite />
      )}
      <AiAssistant />
    </div>
  );
}

function AppShell({ title, subtitle, onBack, children }: { title: string; subtitle: string; onBack: () => void; children: ReactNode }) {
  return (
    <div>
      <header className="sticky top-0 z-30 border-b border-[var(--border)]/60 bg-[var(--surface)]/94 pt-safe backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <Brand />
          <button type="button" onClick={onBack} className={btnGhost}>الموقع الرئيسي</button>
        </div>
      </header>
      <div className="hero-brand text-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold sm:text-4xl">{title}</h1>
          <p className="mt-2 text-white/85">{subtitle}</p>
        </div>
      </div>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-16 sm:py-8">
        <div className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-5 shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)] sm:p-7">
          {children}
        </div>
      </main>
    </div>
  );
}

const arNum = (n: number) => n.toLocaleString("en-US");

const COMMITTEE_LABELS: Record<string,string> = {
  "الدعايا": "الدعاية",
  "الانفكشن": "مكافحة العدوى (الانفكشن)",
  "التوعية والسكريننج": "التوعية والفحص المبدئي",
  "حفلة الأطفال (كيدزينيا)": "حفلة الأطفال (كيدزينيا — أنشطة أطفال)",
  "HR": "الموارد البشرية (HR)",
};
const committeeLabel = (c:string)=>COMMITTEE_LABELS[c]??c;
const COMMITTEE_DESCRIPTIONS: Record<string, string> = {
  "استكشاف وتغذية":
    "بتزور القرية قبل القافلة عشان تعرف احتياجها، وبتتابع تغذية الحالات والأطفال",
  "الدعايا": "بتعرّف أهل القرية بالقافلة وميعادها قبل النزول",
  "العيادات": "بتجهز أماكن الكشف وبتساعد الدكاترة وقت الشغل",
  "الانفكشن": "بتتابع إجراءات منع العدوى وسلامة الشغل جوه القافلة",
  "دكاترة": "بيكشفوا على الحالات في عيادات القافلة وبيتابعوها",
  "تنظيم": "بيستقبلوا الحالات وبينظموا التذاكر وحركة اليوم",
  "المعمل": "بيعمل التحاليل في القافلة وبيطلع نتايجها",
  "الصيدلية": "بتجهز العلاج وبتصرفه للحالات بعد الكشف",
  "التوعية والسكريننج": "بتقدم رسائل صحية وقياسات وفحص مبدئي للأهالي",
  "الميديا": "بتصور اليوم وبتوثقه وبتنشر أخبار الفرع",
  "حفلة الأطفال (كيدزينيا)": "بتعمل أنشطة ولعب وتوعية للأطفال وقت القافلة",
  "الورشة": "بتجهز معدات القافلة قبل النزول وبعده",
  "الأسنان": "بتشغّل عيادة الأسنان في القافلة",
  "HR": "بتتابع المتطوعين الجدد والمقابلات والتنظيم الداخلي",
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
  { href: "#about", label: "عن القوافل" },
  { href: "#committees", label: "اللجان" },
  { href: "#events", label: "الفعاليات" },
  { href: "#portal", label: "بوابة المتطوعين" },
  { href: "#branch", label: "الفرع والتواصل" },
];

function LogoMark({ light = false }: { light?: boolean }) {
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_8px_18px_-10px_rgba(1,58,117,0.8)] ${
        light ? "bg-white/15" : "logo-grad"
      }`}
    >
      <img
        src={branchLogo}
        alt="لوجو قوافل رسالة فيصل"
        className="h-9 w-9 object-contain"
      />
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

const STEPS = [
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
const INSTAGRAM_PAGE = "https://www.instagram.com/qawafel_tebyah_fa/";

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
          fetchPriority={i === 0 ? "high" : "low"}
          decoding="async"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div
        className="absolute inset-0 bg-gradient-to-l from-[#012a55]/96 via-[#013a75]/88 to-[#013a75]/55"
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
            className="flex h-12 min-w-11 shrink-0 items-center justify-center rounded-full px-2"
          >
            <span className={`block h-3.5 rounded-full transition-all ${i === index ? "w-10 bg-white" : "w-3.5 bg-white/60 hover:bg-white/85"}`} />
          </button>
        ))}
      </div>
      <p className="absolute bottom-4 right-4 z-10 hidden rounded-full bg-black/35 px-3.5 py-1 text-sm font-semibold text-white backdrop-blur sm:block">
        {slide.caption} — من قوافلنا
      </p>
    </div>
  );
}

function PublicSite() {
  const [menuOpen,setMenuOpen]=useState(false);
  const [eventFilter, setEventFilter] = useState<string>("all");
  const [selectedEvent,setSelectedEvent]=useState<any>(null);

  const [data, setData] = useState<any>(STATIC_PUBLIC_HOME);
  useEffect(()=>{fetchPublicHome().then(setData).catch(()=>{});},[]);
  useEffect(()=>{
    const events=(data?.upcomingEvents??[]).filter((e:any)=>e?.title&&e?.date);
    let el=document.getElementById("qwafel-events-schema") as HTMLScriptElement|null;
    if(!events.length){el?.remove();return;}
    if(!el){el=document.createElement("script");el.id="qwafel-events-schema";el.type="application/ld+json";document.head.appendChild(el);}
    el.textContent=JSON.stringify({"@context":"https://schema.org","@type":"ItemList","itemListElement":events.map((e:any,i:number)=>({
      "@type":"ListItem","position":i+1,"item":{
        "@type":"Event","name":e.title,
        "startDate":e.time&&/^\d{1,2}:\d{2}/.test(e.time)?`${e.date}T${e.time}`:e.date,
        ...(e.end_date&&e.end_date!==e.date?{"endDate":e.end_date}:{}),
        "eventStatus":"https://schema.org/EventScheduled",
        "eventAttendanceMode":"https://schema.org/OfflineEventAttendanceMode",
        "isAccessibleForFree":true,
        ...(e.description?{"description":e.description}:{}),
        "location":{"@type":"Place","name":e.location||"قوافل طبية رسالة فيصل",...(e.location?{"address":e.location}:{})},
        "organizer":{"@id":"https://qwafeltebyfaisal.dpdns.org/#organization"},
        "url":"https://qwafeltebyfaisal.dpdns.org/"
      }}))});
  },[data]);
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
      date: "الجمعة 25 ديسمبر 2026",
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
      date: "27 – 28 نوفمبر",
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
      date: "28 – 30 يناير 2027",
      title: "كامب الوادي في إجازة نص السنة",
      text: "التحرك الأربعاء 27 يناير مساءً، الشغل 28–30 يناير، والرجوع الأحد 31 يناير صباحًا. التسجيل للمتطوعين من بوابة الفرع.",
      href: "#portal",
      linkLabel: "سجّل من البوابة",
      external: true,
    },
    {
      img: committeeHr,
      alt: "متطوعون بيراجعوا كشوف التسجيل في القافلة",
      chip: "تطوع",
      date: "آخر سبت من كل شهر",
      title: "باب التطوع مفتوح للمتطوعين الجدد",
      text: "سجّل بياناتك دلوقتي. الانترفيو آخر سبت من كل شهر، والجمعة 22 يناير 2027 استثناء مقصود قبل كامب الوادي، ومفيش انترفيو 30 يناير. اختار لجنتك واحضر الانترفيو وابدأ معانا.",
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
            <button type="button" aria-label="قائمة أقسام الموقع" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-[var(--border)] px-3 text-lg font-bold text-[var(--accent)] xl:hidden">{menuOpen?"×":"☰"}</button>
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
        {menuOpen&&<nav aria-label="قائمة الموبايل" className="border-t border-[var(--border)]/60 px-4 py-2 xl:hidden">
          {NAV_LINKS.map(l=><a key={l.href} href={l.href} onClick={()=>setMenuOpen(false)} className="block rounded-xl px-3 py-2.5 font-semibold text-[var(--text)] hover:bg-[var(--brand-50)]">{l.label}</a>)}
          <a href="#privacy" onClick={()=>setMenuOpen(false)} className="block rounded-xl px-3 py-2.5 font-semibold text-[var(--text)] hover:bg-[var(--brand-50)]">سياسة الخصوصية</a>
        </nav>}
      </header>

      {/* الهيرو: سلايدر صور القوافل */}
      <section id="home" className="relative scroll-mt-20 overflow-hidden bg-[#012a55] text-white">
        <HeroSlider />
        <div className="relative z-[5] mx-auto flex min-h-[400px] w-full max-w-6xl flex-col justify-center px-4 py-10 sm:min-h-[440px]">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/30 bg-white/12 px-3.5 py-1 text-sm font-semibold text-white backdrop-blur">
            <Icon d={ICONS.heart} />
            قوافل طبية رسالة فيصل
          </span>
          <h1 className="mt-4 max-w-2xl font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.3] sm:text-5xl">
            مستشفى متنقلة متكاملة ليوم واحد… في قلب القرى المحتاجة
          </h1>
          <p className="mt-3.5 max-w-xl text-lg leading-relaxed text-white">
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
            <span className="rounded-full bg-black/40 px-3.5 py-1.5 backdrop-blur">
              كشف مجاني
            </span>
            <span className="rounded-full bg-black/40 px-3.5 py-1.5 backdrop-blur">
              تحاليل وعلاج مجاني
            </span>
            <span className="rounded-full bg-black/40 px-3.5 py-1.5 backdrop-blur">
              {committees.length} لجنة متخصصة
            </span>
            {nextEvent && (
              <a
                href="#events"
                className="rounded-full bg-white px-3.5 py-1.5 text-[#013a75] transition hover:bg-white/90"
              >
                القافلة الجاية: {nextEvent.title} · {formatDateRangeAr(nextEvent.date,nextEvent.end_date)}
              </a>
            )}
            {data && (data.branchVolunteerRecords ?? 309) > 0 && (
              <span className="rounded-full bg-black/40 px-3.5 py-1.5 backdrop-blur">
                {arNum(data.branchVolunteerRecords ?? 309)} متطوع في سجلات الفرع
              </span>
            )}
          </div>
        </div>
      </section>

      {/* عن القوافل الطبية */}
      <section id="about" className="scroll-mt-20 bg-[var(--surface)] py-9 lg:py-11">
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
                  t: "توعية وفحص مبدئي",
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

      {/* الأنشطة: اللجان بالصور */}
      <section id="committees" className="scroll-mt-20 bg-[var(--surface)] py-9 lg:py-11">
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
                className="committee-card group flex flex-col overflow-hidden rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] shadow-[0_1px_2px_rgba(1,42,85,0.06)] transition hover:-translate-y-0.5 hover:border-[var(--brand-500)]/50 hover:shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]"
              >
                <img
                  src={COMMITTEE_IMAGES[c]}
                  alt={`لجنة ${committeeLabel(c)} في القافلة الطبية`}
                  loading="lazy"
                  className="committee-card__img aspect-[16/9] w-full object-cover"
                />
                <span className="committee-card__body flex flex-1 flex-col p-4">
                  <span className="committee-card__title font-[family-name:var(--font-display)] text-lg font-bold">
                    لجنة {committeeLabel(c)}
                  </span>
                  <span className="committee-card__desc mt-0.5 text-sm leading-relaxed text-[var(--dim)]">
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

      {/* الفعاليات: القوافل الجاية */}
      <section id="events" className="scroll-mt-20 bg-[var(--surface)] py-9 lg:py-11">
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
            selectedEvent ? <div className="mt-7"><EventDetails event={selectedEvent} onBack={()=>setSelectedEvent(null)} actions={<a href="#portal" className={btnPrimary}>قدّم من البوابة</a>}/></div> :
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEvents.map((e:any) => (
                <PublicEventCard key={e.id} event={e} onOpen={()=>{setSelectedEvent(e);window.scrollTo({top:0,behavior:"smooth"});}} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* الفرع + تواصل معنا */}
      <section id="branch" className="scroll-mt-20 bg-[var(--surface)] py-9 lg:py-11">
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
                    التجمع 7:30 صباحًا في الفرع، والتحرك 9:00، والعودة للفرع
                    9:00 بالليل.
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
                  label: "الخط الساخن لجمعية رسالة",
                  value: "19450",
                  href: "tel:19450",
                  dir: "ltr" as const,
                },
                {
                  label: "إيميل الموارد البشرية (HR) — متابعة المتطوعين",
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
                <a
                  href={INSTAGRAM_PAGE}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-bold text-white transition hover:bg-[var(--brand-700)]"
                >
                  إنستجرام
                </a>
                {["يوتيوب", "تيك توك"].map((s) => (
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

      {/* بوابة المتطوعين: دخول بالاسم أو الرقم أو الإيميل + الباسورد / تسجيل 3 خطوات */}
      <section id="portal" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-9 lg:py-11">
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
                  `${committees.length} لجنة متخصصة`,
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


      <section id="privacy" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-9">
        <SectionHeading title="سياسة الخصوصية" sub="بياناتك بتستخدم لتشغيل بوابة المتطوعين وتنظيم القوافل بس." />
        <div className="mt-5 grid gap-3 text-sm leading-relaxed text-[var(--dim)] sm:grid-cols-2">
          <p className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-4"><strong className="text-[var(--text)]">إيه اللي بنجمعه؟</strong><br/>بيانات التسجيل اللي بتكتبها، وصورة البطاقة والصورة الشخصية، وسجل تقديمك وحضورك في الفعاليات.</p>
          <p className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-4"><strong className="text-[var(--text)]">مين بيشوفها؟</strong><br/>إدارة الفرع والكادر المسؤول بس. صورة البطاقة والصورة الشخصية والتقييم وملاحظات الإدارة مش بتظهر للمتطوعين التانيين ولا على الصفحة العامة.</p>
          <p className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-4"><strong className="text-[var(--text)]">الباسورد والمسودة</strong><br/>الباسورد بيتحفظ مشفر ومش بيظهر للإدارة. مسودة التسجيل بتتحفظ على جهازك بس، من غير الباسورد أو الصور، وبتتمسح بعد التسجيل أو بعد 7 أيام.</p>
          <p className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-4"><strong className="text-[var(--text)]">سميع القوافل والإشعارات</strong><br/>ما تبعتش لسميع باسورد أو بيانات حساسة. إشعارات الموبايل اختيارية وتقدر تقفلها في أي وقت. لطلب تصحيح أو حذف بياناتك كلّم الموارد البشرية (HR) على hr.quafeltebyfaisal@gmail.com.</p>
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
              
              <a href="#branch" className="text-white/80 hover:text-white">الفرع</a>
              <a href="#privacy" className="text-white/80 hover:text-white">سياسة الخصوصية</a>
              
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
              </a>{" "}· إنستجرام:{" "}
              <a href={INSTAGRAM_PAGE} target="_blank" rel="noreferrer" dir="ltr" className="text-white/90 underline underline-offset-4">
                @qawafel_tebyah_fa
              </a>
            </p>
            <p>
              إيميل الموارد البشرية (HR):{" "}
              <a href="mailto:hr.quafeltebyfaisal@gmail.com" dir="ltr" className="text-white/90">
                hr.quafeltebyfaisal@gmail.com
              </a>
            </p>
            <p>
              الخط الساخن لجمعية رسالة:{" "}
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
              {" "}· يوتيوب وتيك توك قريبًا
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



const escHtml=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] as string));
function eventStatusLabel(st:string){return st==="approved"?"مقبول":st==="rejected"?"مرفوض":"قيد المراجعة";}

function ageFromBirthDate(v:unknown){const d=new Date(`${String(v||"")}T00:00:00`);if(!v||Number.isNaN(d.getTime()))return "";const now=new Date();let age=now.getFullYear()-d.getFullYear();if(now.getMonth()<d.getMonth()||(now.getMonth()===d.getMonth()&&now.getDate()<d.getDate()))age--;return age>=0&&age<130?age:"";}
const housingOf=(a:any)=>[a.address,a.governorate].filter(Boolean).join("، ");
const ratingLabel=(v:unknown)=>v===null||v===undefined||v===""?"—":`${Number(v).toLocaleString("en-US")} / ٥`;
function AdminRating({value,onRate}:{value:any;onRate:(rating:number|null)=>void}){
 const current=Number(value)||0;
 return <span className="inline-flex items-center gap-1" aria-label="تقييم المتطوع من 5">
  <strong className="text-sm">التقييم:</strong>
  {[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={`تقييم ${n} من 5`} title={`${n} من 5`} onClick={()=>onRate(n)} className={`text-2xl leading-none ${n<=current?"text-amber-500":"text-[var(--dim)]"}`}>★</button>)}
  <span className="text-sm font-bold">{ratingLabel(value)}</span>
  {current>0&&<button type="button" className="text-xs font-bold text-[var(--accent)] underline" onClick={()=>onRate(null)}>مسح</button>}
 </span>;
}
const attendanceLabel=(a:any)=>a.attendance==="present"?"جه":a.attendance==="absent"?"ما جاش":"لسه ما اتسجلش";
const penaltyText=(a:any)=>a.volunteer_status==="suspended"||a.status==="suspended"?"الحساب موقوف بسبب تكرار الغياب":(a.ban_events_remaining||0)>0?`محظور فعاليتين (متبقي ${a.ban_events_remaining})`:"لا يوجد حظر أو إيقاف";
function downloadEventExcel(event:any,applicants:any[]){
 const headers=["الاسم","رقم الفون","السكن","اللجنة","السن","الكلية","عدد المشاركات","التقييم من 5","الحضور","عدد مرات الغياب","الحظر/الإيقاف"];
 const rows=[headers,...applicants.map(a=>[a.name??"",a.phone??"",housingOf(a),a.committee??"",ageFromBirthDate(a.birth_date),a.college??"",a.participation_count??0,a.rating??"",attendanceLabel(a),a.absence_count??0,penaltyText(a)])];
 const col=(i:number)=>String.fromCharCode(65+i);
 const cell=(v:unknown,r:number,c:number)=>typeof v==="number"
  ?`<c r="${col(c)}${r}"><v>${v}</v></c>`
  :`<c r="${col(c)}${r}" t="inlineStr"><is><t xml:space="preserve">${escHtml(v)}</t></is></c>`;
 const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"/></sheetViews><cols>${[24,16,28,18,10,24,16,14,18,16,34].map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((row,r)=>`<row r="${r+1}">${row.map((v,c)=>cell(v,r+1,c)).join("")}</row>`).join("")}</sheetData></worksheet>`;
 const files:[string,string][]=[
  ["[Content_Types].xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`],
  ["_rels/.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ["xl/workbook.xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="المتقدمون" sheetId="1" r:id="rId1"/></sheets></workbook>`],
  ["xl/_rels/workbook.xml.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
  ["xl/worksheets/sheet1.xml",sheet],
 ];
 const enc=new TextEncoder(),crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
 const crc32=(data:Uint8Array)=>{let c=0xffffffff;for(const b of data)c=crcTable[(c^b)&255]!^(c>>>8);return (c^0xffffffff)>>>0;};
 const chunks:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0;
 for(const [name,text] of files){
  const nameBytes=enc.encode(name),data=enc.encode(text),crc=crc32(data);
  const local=new DataView(new ArrayBuffer(30));
  local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint16(6,0x0800,true);
  local.setUint32(14,crc,true);local.setUint32(18,data.length,true);local.setUint32(22,data.length,true);local.setUint16(26,nameBytes.length,true);
  chunks.push(new Uint8Array(local.buffer),nameBytes,data);
  const dir=new DataView(new ArrayBuffer(46));
  dir.setUint32(0,0x02014b50,true);dir.setUint16(4,20,true);dir.setUint16(6,20,true);dir.setUint16(8,0x0800,true);
  dir.setUint32(16,crc,true);dir.setUint32(20,data.length,true);dir.setUint32(24,data.length,true);dir.setUint16(28,nameBytes.length,true);dir.setUint32(42,offset,true);
  central.push(new Uint8Array(dir.buffer),nameBytes);
  offset+=30+nameBytes.length+data.length;
 }
 const centralSize=central.reduce((n,c)=>n+c.length,0),end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,centralSize,true);end.setUint32(16,offset,true);
 const blob=new Blob([...chunks,...central,new Uint8Array(end.buffer)] as BlobPart[],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);
 a.download=`${String(event.title||"الفعالية").replace(/[\\/:*?"<>|]/g,"-")}-المتقدمون.xlsx`;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function downloadEventPdf(event:any,applicants?:any[]){
 const rows=([
  ["النوع",KIND_LABELS[event.kind]??event.kind],
  ["التاريخ",formatDateRangeAr(event.date,event.end_date)],
  ["الوقت",event.time],["المكان",event.location],["الوصف",event.description],
  ["العدد المطلوب",event.capacity],["المقبولون",event.approvedCount],["قيد المراجعة",event.pendingCount],
  ["حالة تقديمي",event.myStatus?eventStatusLabel(event.myStatus):""],
  ["تاريخ الإنشاء",event.created_at],
 ] as [string,unknown][]).filter(([,v])=>v!==undefined&&v!==null&&v!=="");
 const apps=applicants?`<h2>قائمة المتقدمين (${applicants.length})</h2><table><thead><tr><th>الاسم</th><th>رقم الفون</th><th>السكن</th><th>اللجنة</th><th>السن</th><th>الكلية</th><th>عدد المشاركات</th><th>التقييم من 5</th></tr></thead><tbody>${applicants.map(a=>`<tr><td>${escHtml(a.name)}</td><td dir="ltr">${escHtml(a.phone)}</td><td>${escHtml(housingOf(a))}</td><td>${escHtml(a.committee)}</td><td>${escHtml(ageFromBirthDate(a.birth_date))}</td><td>${escHtml(a.college)}</td><td>${escHtml(a.participation_count??0)}</td><td>${escHtml(ratingLabel(a.rating))}</td></tr>`).join("")}</tbody></table>`:"";
 const html=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${escHtml(event.title)} - قوافل رسالة فيصل</title><style>
 @page{size:A4;margin:16mm}body{font-family:Arial,Tahoma,sans-serif;color:#17212b;line-height:1.7}header{background:#013a75;color:#fff;padding:22px;border-radius:14px}h1{margin:0;font-size:28px}header p{margin:4px 0 0;opacity:.9}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}.item{background:#eef5fb;border-radius:12px;padding:14px}.item b{display:block;color:#013a75}.wide{grid-column:1/-1}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #ccd6df;padding:8px;text-align:right}th{background:#013a75;color:#fff}footer{margin-top:24px;color:#667;font-size:12px}</style></head><body>
 <header><h1>${escHtml(event.title)}</h1><p>قوافل طبية رسالة فيصل — جمعية رسالة، فرع فيصل</p></header>
 <div class="grid">${rows.map(([k,v])=>`<div class="item ${k==="الوصف"?"wide":""}"><b>${escHtml(k)}</b>${escHtml(v)}</div>`).join("")}</div>${apps}
 <footer>تم إنشاء هذا الملف من موقع قوافل طبية رسالة فيصل.</footer>
 <script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></body></html>`;
 const w=window.open("","_blank");
 if(!w){alert("المتصفح منع نافذة الـPDF. اسمح بالنوافذ المنبثقة وحاول تاني.");return;}
 w.document.open();w.document.write(html);w.document.close();
}

function downloadCertificate(event:any,profile:any){
 const when=formatDateRangeAr(event.date,event.end_date);
 const html=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>شهادة حضور ${escHtml(event.title)}</title><style>@page{size:A4 landscape;margin:14mm}body{font-family:Arial,Tahoma,sans-serif;color:#17212b}.cert{border:4px solid #013a75;border-radius:22px;padding:48px;text-align:center;background:#fbfdff}h1{color:#013a75;font-size:44px}.name{font-size:36px;font-weight:bold;color:#013a75}.event{font-size:28px;font-weight:bold}.small{color:#667}</style></head><body><div class="cert"><p style="color:#0aa58a;font-weight:bold">جمعية رسالة — فرع فيصل</p><h1>شهادة حضور</h1><p>تشهد قوافل طبية رسالة فيصل بأن</p><p class="name">${escHtml(profile.name)}</p><p>قد حضر/ت فعالية</p><p class="event">${escHtml(event.title)}</p><p>بتاريخ ${escHtml(when)}${event.location?` في ${escHtml(event.location)}`:''}</p><p>شكرًا لمشاركتك وتطوعك معانا.</p><p class="small">تصميم مبدئي قابل للتعديل باتفاق الإدارة.</p></div><script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></body></html>`;
 const w=window.open("","_blank");if(!w){alert("المتصفح منع نافذة الشهادة. اسمح بالنوافذ المنبثقة.");return;}
 w.document.open();w.document.write(html);w.document.close();
}
const emailStatusLabel=(m:any)=>!m?"لسه ما اتجهزش":m.status==="sent"?"اتبعت":m.status==="not_configured"?"مستني تفعيل خدمة الإيميل":m.status==="failed"?"فشل الإرسال وهيتحاول تاني":"في قائمة الإرسال";
function EventDetails({event,onBack,actions,applicants,applicantActions,attendanceActions}:{event:any;onBack:()=>void;actions?:ReactNode;applicants?:any[];applicantActions?:(a:any)=>ReactNode;attendanceActions?:(a:any,started:boolean)=>ReactNode}){
 const rows=([
  ["النوع",KIND_LABELS[event.kind]??event.kind],
  ["التاريخ",formatDateRangeAr(event.date,event.end_date)],
  ["الوقت",event.time],["المكان",event.location],
  ["العدد المطلوب",event.capacity],["المقبولون",event.approvedCount],["قيد المراجعة",event.pendingCount],
  ["حالة تقديمي",event.myStatus?eventStatusLabel(event.myStatus):""],
  ["تاريخ الإنشاء",event.created_at],
 ] as [string,unknown][]).filter(([,v])=>v!==undefined&&v!==null&&v!=="");
 return <section aria-label={`تفاصيل ${event.title}`} className="grid gap-4">
  <div className="flex flex-wrap gap-2">
   <button type="button" className={btnGhost} onClick={onBack}>← رجوع للفعاليات</button>
   {applicants
    ?<button type="button" className={btnPrimary} onClick={()=>downloadEventExcel(event,applicants)}><Icon d={ICONS.download}/> تنزيل Excel</button>
    :<button type="button" className={btnPrimary} onClick={()=>downloadEventPdf(event)}><Icon d={ICONS.download}/> تنزيل PDF</button>}
   {actions}
  </div>
  <article className="overflow-hidden rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]">
   <div className="hero-brand p-6 text-white sm:p-8">
    <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold">{KIND_LABELS[event.kind]??event.kind}</span>
    <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold sm:text-4xl">{event.title}</h2>
    <p className="mt-2 text-white/85">{formatDateRangeAr(event.date,event.end_date)}{event.time?` · ${event.time}`:""}{event.location?` · ${event.location}`:""}</p>
   </div>
   <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-7">
    {rows.map(([k,v])=><div key={k} className="rounded-2xl bg-[var(--surface-alt)] p-4"><strong className="block text-[var(--accent)]">{k}</strong><span>{String(v)}</span></div>)}
    {event.description&&<div className="rounded-2xl bg-[var(--surface-alt)] p-4 sm:col-span-2"><strong className="block text-[var(--accent)]">الوصف</strong><p className="whitespace-pre-wrap leading-relaxed">{event.description}</p></div>}
   </div>
  </article>
  {applicants&&attendanceActions&&(()=>{const approved=applicants.filter((a:any)=>a.status==="approved");const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());const started=today>=event.date;const present=approved.filter((a:any)=>a.attendance==="present").length;const absent=approved.filter((a:any)=>a.attendance==="absent").length;return <article className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-5 sm:p-7">
   <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">حضور الفعالية</h3>
   <p className="mt-1 text-sm font-semibold text-[var(--dim)]">المقبولون: {approved.length} · جه: {present} · ما جاش: {absent} · لسه: {approved.length-present-absent}</p>
   <p className="mt-1 text-sm text-[var(--dim)]">{started?"علّم جنب كل متطوع مقبول جه ولا ما جاش. الغياب أول مرة بيحظر فعاليتين، وتكراره بيوقف الحساب تلقائيًا.":"قائمة الحضور هتتفعّل من يوم الفعالية. الغياب أول مرة بيحظر فعاليتين، وتكراره بيوقف الحساب تلقائيًا."}</p>
   {approved.length===0?<p className="mt-3 text-sm text-[var(--dim)]">مفيش متقدمين مقبولين لسه.</p>:<div className="mt-4 grid gap-2">
    {approved.map((a:any)=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm">
     <span><strong>{a.name}</strong> · {a.committee} · <span dir="ltr">{a.phone}</span><span className="block font-bold">{a.attendance==="present"?"✓ جه":a.attendance==="absent"?"✕ ما جاش":"لسه ما اتسجلش"} · مرات الغياب: {a.absence_count??0} · {penaltyText(a)}</span></span>
     <span className="flex flex-wrap gap-1">{attendanceActions(a,started)}</span>
    </div>)}
   </div>}
  </article>;})()}
  {applicants&&<article className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-5 sm:p-7">
   <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">المتقدمون ({applicants.length})</h3>
   {applicants.length===0?<p className="mt-2 text-sm text-[var(--dim)]">مفيش متقدمين لسه.</p>:<div className="mt-4 grid gap-2">
    {applicants.map((a:any)=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm">
     <span><strong>{a.name}</strong> · {a.committee} · <span dir="ltr">{a.phone}</span> · {eventStatusLabel(a.status)} · الحضور: {attendanceLabel(a)} · المشاركات: {a.participation_count??0} · التقييم: {ratingLabel(a.rating)} · الغياب: {a.absence_count??0} · {penaltyText(a)}<span className="block">إيميل الموافقة: {emailStatusLabel(a.approval_email)} · إيميل الشهادة: {emailStatusLabel(a.certificate_email)}</span></span>
     {applicantActions&&<span className="flex gap-1">{applicantActions(a)}</span>}
    </div>)}
   </div>}
  </article>}
 </section>;
}


function PublicEventCard({ event,onOpen }: { event: PublicEvent;onOpen?:()=>void }) {
  const full = event.capacity != null && event.approvedCount >= event.capacity;
  return (
    <article role="button" tabIndex={0} onClick={onOpen} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onOpen?.();}}} className="flex cursor-pointer flex-col rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(1,42,85,0.06)] transition hover:-translate-y-0.5 hover:border-[var(--brand-500)]/50 hover:shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]">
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
          {formatDateRangeAr(event.date,event.end_date)}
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
      {event.capacity != null && event.capacity > 0 && (
        <div className="mt-3.5">
          <div className="goal-progress" role="progressbar" aria-label={`اكتمال أماكن ${event.title}`} aria-valuemin={0} aria-valuemax={event.capacity} aria-valuenow={Math.min(event.approvedCount, event.capacity)}>
            <div className="goal-progress__fill" style={{ ["--value" as any]: Math.min(event.approvedCount, event.capacity), ["--max" as any]: event.capacity }} />
          </div>
          <p className="mt-1 text-xs font-bold text-[var(--dim)]">{arNum(Math.round(Math.min(100, (event.approvedCount / event.capacity) * 100)))}٪ من الأماكن اكتملت{event.approvedCount < event.capacity ? ` · فاضل ${arNum(event.capacity - event.approvedCount)} مكان` : ""}</p>
        </div>
      )}
      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <span className="flex items-center gap-1.5 text-sm font-bold text-[var(--brand-700)]">
          <Icon d={ICONS.users} />
          {event.capacity != null
            ? `${arNum(event.approvedCount)} / ${arNum(event.capacity)} مقبولين`
            : `${arNum(event.approvedCount)} مقبولين`}
        </span>
        <button type="button" onClick={e=>{e.stopPropagation();onOpen?.();}} className={`${btnGhost} !min-h-10 !px-4 !py-1.5 text-sm`}>التفاصيل</button>
        <a
          href="#portal"
          onClick={e=>e.stopPropagation()}
          className={`${btnPrimary} !min-h-10 !px-4 !py-1.5 text-sm`}
        >
          قدّم من البوابة
          <Icon d={ICONS.arrow} />
        </a>
      </div>
    </article>
  );
}


async function compressPhoto(file:File,maxSide:number,targetBytes=170000):Promise<string>{
 if(!file.type.startsWith("image/")) throw new Error("اختار صورة صحيحة.");
 const bitmap=await createImageBitmap(file).catch(async()=>{
  const url=URL.createObjectURL(file); const img=new Image();
  await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url;});
  return img;
 });
 let side=maxSide, quality=.82, out="";
 for(let i=0;i<10;i++){
  const scale=Math.min(1,side/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d"); if(!ctx) throw new Error("المتصفح مش قادر يضغط الصورة.");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap as CanvasImageSource,0,0,canvas.width,canvas.height);
  out=canvas.toDataURL("image/jpeg",quality);
  if(out.length<=targetBytes*1.37) break;
  if(quality>.45) quality-=.12; else side=Math.round(side*.8);
 }
 if(out.length>380000) throw new Error("الصورة لسه كبيرة بعد الضغط. جرّب صورة أصغر.");
 return out;
}


const REG_DRAFT_KEY = "qwafel-register-draft";
type RegDraft = { fields: Record<string, string>; committee?: string; step?: number; savedAt: number };
function loadRegDraft(): RegDraft | null {
  try {
    const raw = localStorage.getItem(REG_DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as RegDraft;
    if (!d?.fields || Date.now() - (d.savedAt || 0) > 7 * 24 * 60 * 60 * 1000) { localStorage.removeItem(REG_DRAFT_KEY); return null; }
    return d;
  } catch { return null; }
}

function PortalAccess() {
  const [draft, setDraft] = useState<RegDraft | null>(() => loadRegDraft());
  const [formKey, setFormKey] = useState(0);
  const [draftRestored, setDraftRestored] = useState(() => !!draft && Object.keys(draft.fields).length > 0);
  const [mode, setMode] = useState<"login" | "register" | "admin">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [profile, setProfile] = useState<VolunteerProfile | null>(null);
  const [regStep, setRegStep] = useState(() => Math.min(3, Math.max(1, draft?.step || 1)));
  const [idPhoto,setIdPhoto]=useState(""); const [personalPhoto,setPersonalPhoto]=useState(""); const [photoBusy,setPhotoBusy]=useState("");
  const [committee, setCommittee] = useState(
    () => draft?.committee || localStorage.getItem("qwafel-selected-committee") || (COMMITTEES[0] ?? "تنظيم"),
  );

  useEffect(() => {
    if (profile) window.dispatchEvent(new CustomEvent("qwafel-auth", { detail: { type: "volunteer", profile, notice } }));
  }, [profile, notice]);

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
      const birthDate=`${get("birthYear")}-${get("birthMonth")}-${get("birthDay")}`;
      const bdCheck=new Date(`${birthDate}T00:00:00Z`);
      if(!get("birthYear")||isNaN(bdCheck.getTime())||bdCheck.toISOString().slice(0,10)!==birthDate||bdCheck.getTime()>Date.now()) throw new Error("تاريخ الميلاد مش صحيح، راجع اليوم والشهر والسنة.");
      if (get("password") !== get("passwordConfirm")) throw new Error("الباسورد وتأكيده مش زي بعض.");
      if(!idPhoto||!personalPhoto) throw new Error("ارفع صورة البطاقة والصورة الشخصية.");
      const r = await registerVolunteer({
        name: get("name"), birthDate, phone: get("phone"),
        email: get("email"), password: get("password"), nationality: get("nationality"),
        governorate: get("governorate"), address: get("address"), college: get("college"),
        committee, experience: get("experience"), tshirt: get("tshirt"),
        wantsToLearn: get("wantsToLearn"), heardFrom: get("heardFrom"),
        emergencyName: get("emergencyName"), emergencyRelation: get("emergencyRelation"),
        emergencyPhone: get("emergencyPhone"), availability: get("availability"),
        hasHealthIssue: String(get("hasHealthIssue")==="yes"), healthIssueDetails: get("healthIssueDetails"),
        travelIssue: get("travelIssue"), travelIssueDetails: get("travelIssueDetails"), goals: get("goals"), isReturningVolunteer: get("isReturningVolunteer"), idPhoto, personalPhoto,
      });
      localStorage.removeItem(REG_DRAFT_KEY); setDraft(null);
      if ((r as any).token) localStorage.setItem("qwafel-session-token", (r as any).token);
      setNotice(r.profile.interviewStatus==="skip_pending" ? "تم التسجيل. طلبت تخطي الانترفيو كمتطوع قديم، والتخطي مستني اعتماد الأدمن، ولحد ما يتعتمد مش هتقدر تقدم على قافلة أو كامب أو إيفنت." : `تم التسجيل. لازم تسجل في انترفيو المتطوعين الجدد وتحضره، وهو آخر سبت من كل شهر${r.profile.nextInterviewDate?` والجاي ${formatDateAr(r.profile.nextInterviewDate)}`:""}. قبل حضور الانترفيو مش هتقدر تقدم على أي قافلة أو كامب أو إيفنت.`);
      setProfile(r.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة، جرّب تاني.");
    } finally { setBusy(false); }
  }

  if (profile) {
    return <Loading text="بنفتح بوابة المتطوعين…" />;
  }

  const saveDraft = (form: HTMLFormElement, step = regStep, comm = committee) => {
    const fields: Record<string, string> = {};
    new FormData(form).forEach((v, k) => {
      if (k === "password" || k === "passwordConfirm") return; // never store passwords
      if (typeof v === "string" && v) fields[k] = v;
    });
    if (fields.birthYear && fields.birthMonth && fields.birthDay) fields.birthDate = `${fields.birthYear}-${fields.birthMonth}-${fields.birthDay}`;
    delete fields.birthYear; delete fields.birthMonth; delete fields.birthDay;
    const d: RegDraft = { fields, committee: comm, step, savedAt: Date.now() };
    try { localStorage.setItem(REG_DRAFT_KEY, JSON.stringify(d)); } catch {}
    setDraft(d);
  };

  const field = (label: string, name: string, props: Record<string, unknown> = {}) => (
    <div>
      <label htmlFor={`reg-${name}`} className={labelCls}>{label}</label>
      <input id={`reg-${name}`} name={name} className={inputCls} defaultValue={draft?.fields?.[name] || ""} {...props} />
    </div>
  );

  const photoField=(label:string,key:"id"|"personal",value:string,setter:(v:string)=>void,maxSide:number)=>(
    <div className="rounded-2xl border border-[var(--border)] p-3">
      <label htmlFor={`reg-${key}-photo`} className={labelCls}>{label} *</label>
      <input id={`reg-${key}-photo`} type="file" accept="image/*" required={regStep===3&&!value} className={inputCls}
        onChange={async e=>{const f=e.target.files?.[0]; if(!f)return; setPhotoBusy(key); setError("");
          try{setter(await compressPhoto(f,maxSide));}catch(err){setter("");setError(err instanceof Error?err.message:"الصورة مش صحيحة.");}
          finally{setPhotoBusy("");}}} />
      <p className="mt-1 text-xs text-[var(--dim)]">{photoBusy===key?"بنضغط الصورة…":value?"اترفعت واتضغطت ✓":"هتتضغط في متصفحك قبل الإرسال، وتظهر للإدارة بس."}</p>
      {value&&<img src={value} alt={label} className="mt-2 max-h-44 w-full rounded-xl object-contain bg-[var(--surface-alt)]"/>}
    </div>
  );

  return (
    <div>
      <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--surface-alt)] p-1" role="group" aria-label="دخول المتطوعين أو تسجيل جديد أو دخول الإدارة">
        {(["login", "register", "admin"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setError(""); }}
            className={`min-h-11 rounded-full px-4 py-2 text-sm font-bold transition ${mode === m ? "bg-[var(--surface)] text-[var(--accent)] shadow" : "text-[var(--dim)]"}`}>
            {m === "login" ? "دخول المتطوعين" : m === "register" ? "تسجيل جديد" : "الإدارة"}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      {mode === "admin" ? <AdminPanel /> : mode === "login" ? (
        <form className="pt-6" onSubmit={submitLogin}>
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">أهلًا بيك من جديد</h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">ادخل برقم تليفونك أو اسمك بالكامل أو إيميلك، ومعاهم الباسورد.</p>
          <label htmlFor="login-identifier" className={`${labelCls} mt-5`}>رقم التليفون أو الاسم أو الإيميل</label>
          <input id="login-identifier" name="identifier" {...FIELDS.loginWithPassword.identifier} className={inputCls} autoComplete="username" placeholder="رقمك أو اسمك أو إيميلك" />
          <label htmlFor="login-password" className={`${labelCls} mt-4`}>الباسورد</label>
          <div className="relative">
            <input id="login-password" name="password" {...FIELDS.loginWithPassword.password} type={showPassword ? "text" : "password"} autoComplete="current-password" dir="ltr" className={`${inputCls} pl-20 text-left`} placeholder="••••••••" />
            <button type="button" className="absolute left-2 top-1/2 min-h-9 -translate-y-1/2 rounded-full px-3 text-sm font-bold text-[var(--accent)]" onClick={() => setShowPassword((v) => !v)}>{showPassword ? "إخفاء" : "إظهار"}</button>
          </div>
          <button type="submit" disabled={busy} className={`${btnPrimary} mt-5 w-full`}>{busy ? "بنراجع…" : "دخول"}</button>
          <p className="mt-3 text-center text-sm text-[var(--dim)]">نسيت الباسورد؟ <a className="font-bold text-[var(--accent)]" target="_blank" rel="noreferrer" href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("أهلًا، أنا متطوع في قوافل طبية فيصل ونسيت باسورد بوابة المتطوعين.")}`}>كلمنا واتساب على 01125437834</a></p>
        </form>
      ) : (
        <form key={formKey} className="pt-6" onSubmit={submitRegister} onChange={(e) => saveDraft(e.currentTarget)}>
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">تسجيل متطوع جديد</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">بياناتك بتروح للإدارة للمراجعة قبل الاعتماد، ومسودتك بتتحفظ تلقائيًا على جهازك لو قفلت الصفحة.</p>
          <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">المتطوع الجديد لازم يسجل في انترفيو آخر سبت من كل شهر ويحضره قبل ما يقدر يقدم على أي قافلة أو كامب أو إيفنت، وبعد الحضور حسابه بيتعتمد.</p>
          <p className="mt-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm font-bold">الخانات اللي عليها * إجبارية والباقي اختياري. <a href="#privacy" className="text-[var(--accent)] underline">سياسة الخصوصية</a></p>
          <p className="mt-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm font-semibold">في آخر خطوة هتعمل باسورد للدخول: لازم يكون 6 حروف أو أرقام على الأقل، وهتكتبه مرتين للتأكيد.</p>
          {draftRestored && (
            <p className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm font-semibold text-[var(--accent)]">
              رجّعنا مسودة تسجيلك اللي كنت بدأتها.
              <button type="button" className="font-bold underline" onClick={() => { localStorage.removeItem(REG_DRAFT_KEY); setDraft(null); setDraftRestored(false); setRegStep(1); setFormKey((k) => k + 1); }}>امسحها وابدأ من جديد</button>
            </p>
          )}
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm font-bold">
            {["البيانات الشخصية","اللجنة والتفاصيل","الطوارئ والتأكيد"].map((t,i)=>(
              <div key={t} className={`rounded-xl px-2 py-2 ${regStep===i+1?"bg-[var(--accent)] text-white":"bg-[var(--surface-alt)] text-[var(--dim)]"}`}>{i+1}. {t}</div>
            ))}
          </div>

          <div className={regStep===1?"mt-5 grid gap-4 sm:grid-cols-2":"hidden"}>
            {field("الاسم بالكامل *", "name", { required: regStep===1, minLength: 3, placeholder: "مثال: أحمد محمد علي" })}
            <div>
              <span className={labelCls}>تاريخ الميلاد * (يوم / شهر / سنة)</span>
              {(()=>{const bd=(draft?.fields?.birthDate||"").split("-");const y=bd[0]||"",mo=bd[1]||"",d=bd[2]||"";const nowY=new Date().getFullYear();return (
              <div className="grid grid-cols-3 gap-2" dir="rtl">
                <select aria-label="يوم الميلاد" name="birthDay" required={regStep===1} className={inputCls} defaultValue={d}><option value="" disabled>اليوم</option>{Array.from({length:31},(_,i)=>String(i+1).padStart(2,"0")).map(v=><option key={v} value={v}>{Number(v)}</option>)}</select>
                <select aria-label="شهر الميلاد" name="birthMonth" required={regStep===1} className={inputCls} defaultValue={mo}><option value="" disabled>الشهر</option>{["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"].map((n,i)=>{const v=String(i+1).padStart(2,"0");return <option key={v} value={v}>{i+1} — {n}</option>;})}</select>
                <select aria-label="سنة الميلاد" name="birthYear" required={regStep===1} className={inputCls} defaultValue={y}><option value="" disabled>السنة</option>{Array.from({length:90},(_,i)=>String(nowY-i)).map(v=><option key={v} value={v}>{v}</option>)}</select>
              </div>);})()}
              <p className="mt-1 text-xs font-semibold text-[var(--dim)]">اختار اليوم الأول، وبعده الشهر، وبعده السنة.</p>
            </div>
            {field("رقم الموبايل *", "phone", { required: regStep===1, inputMode: "tel", placeholder: "01xxxxxxxxx" })}
            {field("الإيميل *", "email", { required: regStep===1, type: "email", placeholder: "example@email.com" })}
            {field("الجنسية", "nationality", { placeholder: "مصرية" })}
            <div>
              <label htmlFor="reg-governorate" className={labelCls}>المحافظة *</label>
              <select id="reg-governorate" name="governorate" required={regStep===1} className={inputCls} defaultValue={draft?.fields?.governorate || ""}>
                <option value="" disabled>اختار محافظتك</option><option>القاهرة</option><option>الجيزة</option>
              </select>
            </div>
            {field("العنوان بالتفصيل", "address", { placeholder: "الحي / المنطقة / الشارع" })}
            {field("الكلية والفرقة", "college", { placeholder: "مثال: طب بشري — الفرقة الرابعة" })}
          </div>

          <div className={regStep===2?"mt-5 grid gap-4 sm:grid-cols-2":"hidden"}>
            <div>
              <label htmlFor="reg-committee" className={labelCls}>اللجنة *</label>
              <select id="reg-committee" value={committee} onChange={(e) => { setCommittee(e.target.value); if (e.currentTarget.form) saveDraft(e.currentTarget.form, regStep, e.target.value); }} className={inputCls}>
                {COMMITTEES.map((c) => <option key={c} value={c}>{committeeLabel(c)}</option>)}
              </select>
            </div>
            {field("متاح إمتى؟ *", "availability", { required: regStep===2, placeholder: "مثال: الجمعة والسبت / بعد الجامعة" })}
            <div>
              <label htmlFor="reg-returning" className={labelCls}>إنت متطوع قديم وحضرت معانا قبل كده؟ *</label>
              <select id="reg-returning" name="isReturningVolunteer" className={inputCls} defaultValue={draft?.fields?.isReturningVolunteer || "no"}>
                <option value="no">لأ، أنا متطوع جديد</option>
                <option value="yes">أيوه، حضرت قبل كده وبطلب تخطي الانترفيو</option>
              </select>
              <p className="mt-1 text-xs font-semibold text-[var(--dim)]">الجديد بيحضر انترفيو آخر سبت من الشهر قبل أي تقديم. تخطي الانترفيو للقديم بيتم باعتماد الأدمن بس، مش تلقائي.</p>
            </div>
            {field("خبرة سابقة", "experience", { placeholder: "شاركت معانا أو في عمل تطوعي قبل كده؟" })}
            <div>
              <label htmlFor="reg-tshirt" className={labelCls}>معاك تي شيرت النشاط؟</label>
              <select id="reg-tshirt" name="tshirt" className={inputCls} defaultValue={draft?.fields?.tshirt || "لأ"}><option>لأ</option><option>أيوه</option></select>
            </div>
            {field("عايز تتعلم إيه؟", "wantsToLearn", { placeholder: "مهارة أو لجنة عايز تطور نفسك فيها" })}
            {field("أهدافك من التطوع", "goals", { placeholder: "عايز تحقق إيه معانا؟" })}
            {field("عرفت عننا منين؟", "heardFrom", { placeholder: "فيسبوك / صاحب / الجامعة…" })}
            <div>
              <label htmlFor="reg-health" className={labelCls}>عندك مشكلة صحية الإدارة لازم تعرفها؟ *</label>
              <select id="reg-health" name="hasHealthIssue" className={inputCls} defaultValue={draft?.fields?.hasHealthIssue || "no"}><option value="no">لأ</option><option value="yes">أيوه</option></select>
            </div>
            {field("تفاصيل المشكلة الصحية إن وجدت", "healthIssueDetails", { placeholder: "اكتبها باختصار" })}
            <div>
              <label htmlFor="reg-travel" className={labelCls}>عندك مشكلة في السفر للقوافل أو الكامبات؟ *</label>
              <select id="reg-travel" name="travelIssue" className={inputCls} defaultValue={draft?.fields?.travelIssue || "none"}>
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
            {photoField("صورة البطاقة","id",idPhoto,setIdPhoto,1200)}
            {photoField("الصورة الشخصية","personal",personalPhoto,setPersonalPhoto,800)}
            <div>{field("الباسورد *", "password", { required: regStep===3, type: "password", minLength: 6, maxLength: 128, autoComplete: "new-password", dir: "ltr", placeholder: "6 حروف أو أرقام على الأقل" })}<p className="mt-1 text-xs font-semibold text-[var(--dim)]">الباسورد لازم يكون 6 حروف أو أرقام على الأقل، واكتبه زي ما هو في التأكيد.</p></div>
            {field("تأكيد الباسورد *", "passwordConfirm", { required: regStep===3, type: "password", minLength: 6, autoComplete: "new-password" })}
          </div>

          <div className="mt-5 flex gap-3">
            {regStep>1 && <button type="button" className={btnGhost} onClick={(e)=>{const n=regStep-1; setRegStep(n); if(e.currentTarget.form) saveDraft(e.currentTarget.form,n);}}>رجوع</button>}
            {regStep<3
              ? <button type="button" className={`${btnPrimary} flex-1`} onClick={(e)=>{const f=e.currentTarget.form; if(f?.reportValidity()){const n=regStep+1; setRegStep(n); if(f) saveDraft(f,n);}}}>التالي</button>
              : <button type="submit" disabled={busy||!!photoBusy} className={`${btnPrimary} flex-1`}>{busy ? "بنبعت…" : photoBusy ? "بنضغط الصورة…" : "سجّل"}</button>}
          </div>
        </form>
      )}
    </div>
  );
}

function BottomNav({items,tab,onChange}:{items:[string,string,string,(number|string)?][];tab:string;onChange:(k:string)=>void}){
 return <nav aria-label="التنقل" className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--border)] bg-[var(--surface)]/96 shadow-[0_-10px_30px_-18px_rgba(1,42,85,0.45)] backdrop-blur" style={{paddingBottom:"env(safe-area-inset-bottom)"}}>
  <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
   {items.map(([k,t,icon,badge])=>(
    <button key={k} type="button" aria-current={tab===k?"page":undefined} onClick={()=>{onChange(k);window.scrollTo({top:0,behavior:"smooth"});}}
     className={`relative flex min-w-[72px] flex-1 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-bold leading-tight transition ${tab===k?"bg-[var(--accent)] text-[var(--on-accent)]":"text-[var(--dim)] hover:bg-[var(--surface-alt)] hover:text-[var(--accent)]"}`}>
     <Icon d={icon}/><span className="whitespace-nowrap">{t}</span>
     {badge!==undefined&&badge!==0&&badge!==""&&<span className="absolute left-2 top-1 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{badge}</span>}
    </button>))}
  </div>
 </nav>;
}

function VolunteerPortal({profile,notice,onLogout}:{profile:VolunteerProfile;notice:string;onLogout:()=>void}){
 const token=localStorage.getItem("qwafel-session-token")||"";
 const [home,setHome]=useState<VolunteerHome|null>(null);
 const [tab,setTab]=useState("home"); const [error,setError]=useState(""); const [msg,setMsg]=useState(notice||""); const [selectedEventId,setSelectedEventId]=useState<number|null>(null); const [selectedPhotos,setSelectedPhotos]=useState<any>(null);
 const load=()=>fetchHome(token).then(setHome).catch(e=>setError(e.message));
 useEffect(()=>{if(token)void load();},[]);
 const act=async(fn:()=>Promise<unknown>,ok:string)=>{try{await fn();setMsg(ok);await load();}catch(e){setError(e instanceof Error?e.message:"حصلت مشكلة.");}};
 return <section className="pb-28 pt-2" aria-label="بوابة المتطوع">
  <div className="flex flex-wrap items-start justify-between gap-3">
   <div><h2 className="font-[family-name:var(--font-display)] text-3xl font-bold">أهلًا {profile.name}</h2>
   <p className="mt-1 text-sm text-[var(--dim)]">{(home?.profile||profile).committee} · حالة الحساب: <strong>{(home?.profile||profile).statusLabel}</strong>{home?.unreadCount?` · ${home.unreadCount} إشعار جديد`:""}</p></div>
   <button className={btnGhost} onClick={onLogout}>تسجيل خروج</button>
  </div>
  {(()=>{const me=home?.profile||profile;const iv=(home?.events||[]).find(e=>e.kind==="interview"&&(e.end_date||e.date)>=todayCairo());if(me.interviewStatus==="skip_pending")return <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">طلبت تخطي الانترفيو كمتطوع قديم، والتخطي مستني اعتماد الأدمن. لحد ما يتعتمد مش هتقدر تقدم على أي قافلة أو كامب أو إيفنت.</p>;if(me.interviewRequired)return <div className="mt-3 rounded-xl bg-amber-50 p-4 text-sm font-bold text-amber-900"><p>لازم تسجل في انترفيو المتطوعين الجدد وتحضره الأول. الانترفيو آخر سبت من كل شهر{me.nextInterviewDate?`، والجاي ${formatDateAr(me.nextInterviewDate)}`:""} في فرع فيصل. قبل حضور الانترفيو مش هتقدر تقدم على أي قافلة أو كامب أو إيفنت، وبعد الحضور حسابك هيتعتمد.</p>{iv?(iv.myStatus?<p className="mt-2">إنت مسجل في الانترفيو الجاي ✓ متنساش تحضر.</p>:<button className={`${btnPrimary} mt-3`} onClick={()=>void act(()=>applyEvent(token,iv.id),"اتسجلت في الانترفيو. مستنيينك آخر سبت من الشهر في فرع فيصل.")}>سجّل في الانترفيو الجاي</button>):null}</div>;return null;})()}
  {profile.status==="pending"&&!(home?.profile||profile).interviewRequired&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">طلبك قيد المراجعة عند الإدارة. أول ما يتعتمد هتقدر تقدم في القوافل والفعاليات.</p>}
  {(home?.profile||profile).status==="suspended"&&<p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">حسابك موقوف بسبب تكرار الغياب بعد القبول في فعالية. مش هتقدر تقدم في فعاليات، كلّم الإدارة.</p>}
  {(home?.profile||profile).status!=="suspended"&&((home?.profile||profile).banEventsRemaining||0)>0&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">إنت محظور من التقديم في {(home?.profile||profile).banEventsRemaining===1?"فعالية واحدة جاية":"فعاليتين جايين"} بسبب الغياب{((home?.profile||profile).bannedEvents||[]).length?`: ${((home?.profile||profile).bannedEvents||[]).map((e:any)=>`${e.title} (${formatDateRangeAr(e.date,e.end_date)})`).join("، ")}`:""}. لو الغياب اتكرر حسابك هيتوقف تلقائيًا.</p>}
  <PushButton token={token}/>
  {msg&&<p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</p>}
  {error&&<p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
  <BottomNav tab={tab} onChange={k=>{setTab(k);setSelectedEventId(null);}} items={[["home","الرئيسية",ICONS.home],["events","الفعاليات",ICONS.calendar],["announcements","الإعلانات",ICONS.bell,home?.unreadCount||0],["polls","الاستطلاعات",ICONS.chart],["feedback","اقتراح",ICONS.message],["profile","ملفي",ICONS.user]]}/>
  {!home?<Loading/>:<>
  {tab==="home"&&<div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
    {[[home.events.length,"قافلة وفعالية"],[home.announcements.length,"إعلان"],[home.polls.length,"استطلاع"],[home.unreadCount,"إشعار جديد"]].map(([n,t]:any)=>(
      <div key={t} className="rounded-2xl bg-[var(--surface-alt)] p-4 text-center">
        <p className="font-[family-name:var(--font-display)] text-3xl font-bold text-[var(--accent)]">{n}</p>
        <p className="mt-1 text-sm font-semibold text-[var(--dim)]">{t}</p>
      </div>))}
  </div>}
  <div className="mt-5 grid gap-3">
   {(tab==="home"||tab==="announcements")&&home.announcements.map(a=>(
    <article key={a.id} className="rounded-2xl border border-[var(--border)] p-4">
     <strong>{a.title}</strong>{!a.isRead&&<span className="mr-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">جديد</span>}
     <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{a.body}</p>
     {!a.isRead&&<button className={`${btnGhost} mt-2`} onClick={()=>void act(()=>readAnnouncement(token,a.id),"اتعلم كمقروء.")}>علّم كمقروء</button>}
    </article>))}
   {(tab==="home"||tab==="events")&&selectedEventId!==null&&(()=>{const e=home.events.find(x=>x.id===selectedEventId);return e?<EventDetails event={e} onBack={()=>setSelectedEventId(null)} actions={e.myStatus?<><span className="font-bold">{e.myStatus==="approved"?"مقبول":e.myStatus==="rejected"?"مرفوض":"قدمت — قيد المراجعة"}</span><button className={btnGhost} onClick={()=>void act(()=>cancelEvent(token,e.id),"اتلغى تقديمك.")}>إلغاء التقديم</button>{e.myAttendance==="present"&&<button className={btnPrimary} onClick={()=>downloadCertificate(e,home?.profile||profile)}>شهادة الحضور</button>}</>:<button className={btnPrimary} disabled={e.kind==="interview"?profile.status==="rejected"||profile.status==="suspended":profile.status!=="approved"||!!(home?.profile||profile).interviewRequired} onClick={()=>void act(()=>applyEvent(token,e.id),e.kind==="interview"?"اتسجلت في الانترفيو. مستنيينك آخر سبت من الشهر في فرع فيصل.":"تم التقديم، وطلبك قيد المراجعة.")}>{e.kind==="interview"?"سجّل في الانترفيو":"قدّم"}</button>}/>:null;})()}
   {(tab==="home"||tab==="events")&&selectedEventId===null&&home.events.map(e=>(
    <article key={e.id} role="button" tabIndex={0} onClick={()=>{setSelectedEventId(e.id);window.scrollTo({top:0,behavior:"smooth"});}} onKeyDown={ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();setSelectedEventId(e.id);}}} className="cursor-pointer rounded-2xl border border-[var(--border)] p-4 transition hover:border-[var(--brand-500)]/60 hover:bg-[var(--surface-alt)]">
     <div className="flex flex-wrap justify-between gap-2"><strong>{e.title}</strong><span className="text-sm font-bold">{KIND_LABELS[e.kind]??e.kind}</span></div>
     <p className="mt-1 text-sm text-[var(--dim)]">{formatDateRangeAr(e.date,e.end_date)}{e.time?` · ${e.time}`:""}{e.location?` · ${e.location}`:""}</p>
     {e.description&&<p className="mt-1 text-sm text-[var(--dim)]">{e.description}</p>}
     <p className="mt-1 text-sm font-semibold">{e.approvedCount} مقبول{e.capacity?` من ${e.capacity}`:""} · {e.pendingCount} قيد المراجعة</p>
     {e.myStatus?<div className="mt-2 flex items-center gap-2"><span className="font-bold">{e.myStatus==="approved"?"مقبول":e.myStatus==="rejected"?"مرفوض":"قدمت — قيد المراجعة"}</span>
       <button className={btnGhost} onClick={ev=>{ev.stopPropagation();void act(()=>cancelEvent(token,e.id),"اتلغى تقديمك.");}}>إلغاء التقديم</button></div>
      :<button className={`${btnPrimary} mt-2`} disabled={e.kind==="interview"?profile.status==="rejected"||profile.status==="suspended":profile.status!=="approved"||!!(home?.profile||profile).interviewRequired} onClick={ev=>{ev.stopPropagation();void act(()=>applyEvent(token,e.id),e.kind==="interview"?"اتسجلت في الانترفيو. مستنيينك آخر سبت من الشهر في فرع فيصل.":"تم التقديم، وطلبك قيد المراجعة.");}}>{e.kind==="interview"?"سجّل في الانترفيو":"قدّم"}</button>}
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
   {tab==="profile"&&<div className="grid gap-3">
     {[
      ["البيانات الشخصية",[["الاسم",profile.name],["تاريخ الميلاد",profile.birthDate],["الجنسية",profile.nationality],["المحافظة",profile.governorate],["العنوان",profile.address],["الكلية والفرقة",profile.college]]],
      ["التواصل والحساب",[["الموبايل",profile.phone],["الإيميل",profile.email],["اللجنة",profile.committee],["حالة الحساب",(home?.profile||profile).statusLabel],["الانترفيو",(home?.profile||profile).interviewStatus==="attended"?"حضر الانترفيو ✓":(home?.profile||profile).interviewStatus==="skip_approved"?"اتخطى باعتماد الأدمن ✓":(home?.profile||profile).interviewStatus==="skip_pending"?"طلب تخطي مستني اعتماد الأدمن":(home?.profile||profile).interviewRequired?`لازم يحضر انترفيو آخر سبت من الشهر${(home?.profile||profile).nextInterviewDate?` — الجاي ${formatDateAr((home?.profile||profile).nextInterviewDate!)}`:""}`:"مش مطلوب"],["عدد مرات الغياب",(home?.profile||profile).absenceCount??0],["الحظر/الإيقاف",(home?.profile||profile).penaltyLabel||"لا يوجد"],["تاريخ التسجيل",profile.createdAt?formatDateAr(profile.createdAt.slice(0,10)):""]]],
      ["التطوع",[["الإتاحة",profile.availability],["الخبرة السابقة",profile.experience],["مقاس التيشيرت",profile.tshirt],["عايز يتعلم",profile.wantsToLearn],["الأهداف",profile.goals],["عرف عننا منين",profile.heardFrom]]],
      ["الصحة والسفر",[["مشكلة صحية",profile.hasHealthIssue?"أيوه":"لا"],["تفاصيل المشكلة الصحية",profile.healthIssueDetails],["مشكلة سفر للقوافل/الكامبات",profile.travelIssue==="none"?"مفيش":profile.travelIssue],["تفاصيل مشكلة السفر",profile.travelIssueDetails]]],
      ["الطوارئ",[["اسم قريب الطوارئ",profile.emergencyName],["صلة القرابة",profile.emergencyRelation],["رقم الطوارئ",profile.emergencyPhone]]],
     ].map(([title,rows]:any)=>(
      <div key={title} className="rounded-2xl border border-[var(--border)] p-4 text-sm leading-loose">
       <h3 className="mb-2 font-bold text-[var(--accent)]">{title}</h3>
       {rows.filter(([,v]:any)=>v).map(([k,v]:any)=><p key={k}>{k}: <strong>{v}</strong></p>)}
      </div>))}
     <p className="text-sm text-[var(--dim)]">سجل تقديمك بيظهر في تبويب القوافل والفعاليات جنب كل فعالية قدمت فيها.</p></div>}
   {tab==="home"&&home.announcements.length===0&&home.events.length===0&&<p className="text-sm text-[var(--dim)]">مفيش إعلانات أو فعاليات معلنة دلوقتي.</p>}
  </div></>}
 </section>;
}

function MfaCard({token,admin,onChange}:{token:string;admin:any;onChange:()=>void}){
 const [setup,setSetup]=useState<any>(null);const [code,setCode]=useState("");const [recovery,setRecovery]=useState<string[]>([]);const [err,setErr]=useState("");const [password,setPassword]=useState("");
 const run=async(fn:()=>Promise<void>)=>{try{setErr("");await fn();}catch(e){setErr(e instanceof Error?e.message:"حصلت مشكلة.");}};
 return <div className="grid gap-3 rounded-2xl border border-[var(--border)] p-4">
  <strong>التحقق بخطوتين لحسابك {admin?.mfaEnabled?"✅ مفعّل":""}</strong>
  <p className="text-sm text-[var(--dim)]">طبقة حماية تانية: حتى لو الباسورد اتسرق، الدخول محتاج كود من تطبيق المصادقة على موبايلك (Google Authenticator أو أي تطبيق TOTP).</p>
  {err&&<p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{err}</p>}
  {!admin?.mfaEnabled&&!setup&&<button className={btnPrimary} onClick={()=>void run(async()=>setSetup(await mfaSetup(token)))}>فعّل التحقق بخطوتين</button>}
  {setup&&!recovery.length&&<>
   <p className="text-sm">افتح تطبيق المصادقة وضيف حساب يدوي بالمفتاح ده، وبعدين اكتب الكود اللي هيظهر:</p>
   <code dir="ltr" className="break-all rounded-xl bg-black/5 p-3 text-center font-bold">{setup.secret}</code>
   <a dir="ltr" className="break-all text-sm underline" href={setup.otpauth}>فتح في تطبيق المصادقة</a>
   <input value={code} onChange={e=>setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" dir="ltr" className={inputCls} placeholder="123456"/>
   <button className={btnPrimary} onClick={()=>void run(async()=>{const r=await mfaConfirm(token,code);setRecovery(r.recoveryCodes);onChange();})}>تأكيد التفعيل</button>
  </>}
  {recovery.length>0&&<div className="grid gap-2"><strong>أكواد الاسترداد — احفظها في مكان آمن، كل كود بيشتغل مرة واحدة:</strong>
   <code dir="ltr" className="grid gap-1 rounded-xl bg-black/5 p-3 text-center font-bold">{recovery.map(c=><span key={c}>{c}</span>)}</code></div>}
  {admin?.mfaEnabled&&<div className="grid gap-2">
   <input value={password} onChange={e=>setPassword(e.target.value)} type="password" dir="ltr" className={inputCls} placeholder="الباسورد الحالي"/>
   <input value={code} onChange={e=>setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" dir="ltr" className={inputCls} placeholder="كود التحقق"/>
   <button className={btnGhost} onClick={()=>{if(confirm("إيقاف التحقق بخطوتين؟"))void run(async()=>{await mfaDisable(token,password,code);onChange();});}}>إيقاف التحقق بخطوتين</button>
  </div>}
 </div>;
}

function AdminPanel({ onLogout }: { onLogout?: () => void } = {}){
 const [token,setToken]=useState(()=>localStorage.getItem("qwafel-admin-token")||"");
 const [tab,setTab]=useState("volunteers"); const [error,setError]=useState(""); const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
 const [volunteers,setVolunteers]=useState<AdminVolunteer[]>([]); const [status,setStatus]=useState(""); const [q,setQ]=useState(""); const [committee,setCommittee]=useState(""); const [committeeCounts,setCommitteeCounts]=useState<Record<string,number>>({}); const [admin,setAdmin]=useState<any>(()=>{try{return JSON.parse(localStorage.getItem("qwafel-admin-profile")||"null")}catch{return null}}); const [cadre,setCadre]=useState<any[]>([]); const [editCadre,setEditCadre]=useState<any>(null);
 const [content,setContent]=useState<any>({events:[],announcements:[],polls:[]}); const [feedback,setFeedback]=useState<any[]>([]);
 const [apps,setApps]=useState<Record<number,any[]>>({}); const [editEvent,setEditEvent]=useState<any>(null); const [selectedVolunteerId,setSelectedVolunteerId]=useState<number|null>(null); const [selectedEventId,setSelectedEventId]=useState<number|null>(null); const [selectedPhotos,setSelectedPhotos]=useState<any>(null);
 const [statusChoice,setStatusChoice]=useState<Record<number,string>>(()=>{try{return JSON.parse(localStorage.getItem("qwafel-admin-status-choice")||"{}")}catch{return {}}});
 async function load(t=token){if(!t)return;setBusy(true);try{
   const me=await fetchAdminMe(t); setAdmin(me.admin); localStorage.setItem('qwafel-admin-profile',JSON.stringify(me.admin));
   const [v,c,f]=await Promise.all([fetchAdminVolunteers(t,status,q,committee),fetchAdminContent(t),fetchFeedback(t)]);
   setVolunteers(v.volunteers);setCommitteeCounts(v.committeeCounts||{});setContent(c);setFeedback(f.feedback);
   if(me.admin.role==='board'){const cd=await fetchCadre(t);setCadre(cd.cadre);}else setCadre([]);
 }catch(e){setError(e instanceof Error?e.message:"حصلت مشكلة.");}finally{setBusy(false);}}
 useEffect(()=>{if(token)void load(token);},[]);
 const act=async(fn:()=>Promise<unknown>,ok:string)=>{try{await fn();setMsg(ok);await load();}catch(e){setError(e instanceof Error?e.message:"حصلت مشكلة.");}};
 if(!token)return <form className="grid gap-4 pt-6" onSubmit={async e=>{e.preventDefault();setBusy(true);const fd=new FormData(e.currentTarget);
   try{const r=await loginAdmin(String(fd.get("email")),String(fd.get("password")),String(fd.get("mfaCode")||""));localStorage.setItem("qwafel-admin-token",r.token);localStorage.setItem("qwafel-admin-profile",JSON.stringify(r.admin));setAdmin(r.admin);setToken(r.token);window.dispatchEvent(new CustomEvent("qwafel-auth",{detail:{type:"admin"}}));await load(r.token);}
   catch(err){setError(err instanceof Error?err.message:"بيانات الدخول مش صحيحة.");}finally{setBusy(false);}}}>
  <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">دخول الإدارة</h3>
  <p className="mt-1 text-sm text-[var(--dim)]">للإدارة ومسؤولي البورد والمشروع بس، مش للمتطوعين.</p>
  {error&&<p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
  <div><label className={labelCls} htmlFor="admin-email">الإيميل</label><input id="admin-email" name="email" type="email" required className={inputCls} autoComplete="username"/></div>
  <div><label className={labelCls} htmlFor="admin-password">الباسورد</label><input id="admin-password" name="password" type="password" required className={inputCls} autoComplete="current-password" dir="ltr"/></div>
  <div><label className={labelCls} htmlFor="admin-mfa">كود التحقق بخطوتين (لو مفعّله)</label><input id="admin-mfa" name="mfaCode" inputMode="numeric" autoComplete="one-time-code" className={inputCls} dir="ltr" placeholder="123456"/></div>
  <button disabled={busy} className={btnPrimary}>{busy?"بنراجع…":"دخول الأدمن"}</button></form>;
 const download=(name:string,text:string,type:string)=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();};
 return <section className="pb-28 pt-6" aria-label="لوحة الأدمن">
  <div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-[family-name:var(--font-display)] text-3xl font-bold">لوحة الإدارة</h2>{admin&&<p className="mt-1 text-sm font-bold text-[var(--dim)]">{admin.name} · {admin.roleLabel}{admin.committee?` · ${admin.committee}`:""}</p>}</div>
   <button className={btnGhost} onClick={()=>{localStorage.removeItem("qwafel-admin-token");localStorage.removeItem("qwafel-admin-profile");setAdmin(null);setToken("");onLogout?.();}}>خروج</button></div>
  {msg&&<p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</p>}
  {error&&<p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
  <BottomNav tab={tab} onChange={(k)=>{setTab(k);setSelectedVolunteerId(null);setSelectedEventId(null);setSelectedPhotos(null);}} items={[["volunteers","المتطوعين",ICONS.users,volunteers.length],["events","الفعاليات",ICONS.calendar],["announcements","الإعلانات",ICONS.bell],["polls","الاستطلاعات",ICONS.chart],["feedback","الاقتراحات",ICONS.message,feedback.length],...(admin?.role==="board"?[["cadre","الكادر",ICONS.shield,cadre.length] as [string,string,string,number]]:[]),["export","تصدير",ICONS.download]]}/>
  <div className="mt-5 grid gap-3">
  {tab==="volunteers"&&(()=>{const selected=volunteers.find((v:any)=>v.id===selectedVolunteerId); const decided=selected?(statusChoice[selected.id]||(selected.status==="approved"||selected.status==="rejected"?selected.status:null)):null; const rememberChoice=(st:string)=>{if(!selected)return;const next={...statusChoice,[selected.id]:st};setStatusChoice(next);try{localStorage.setItem("qwafel-admin-status-choice",JSON.stringify(next));}catch{}}; const chooseStatus=(st:string,ok:string)=>{if(!selected)return;void act(async()=>{await setVolunteerStatus(token,selected.id,st);rememberChoice(st);},ok);}; return selected?<>
   <button className={btnGhost} onClick={()=>{setSelectedVolunteerId(null);setSelectedPhotos(null);}}>← رجوع لقائمة المتطوعين</button>
   <article className="rounded-2xl border border-[var(--border)] p-5">
    <div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">{selected.name}</h3>
    <p className="mt-1 text-sm text-[var(--dim)]">{selected.committee} · <span dir="ltr">{selected.phone}</span></p></div>
    <span className="text-sm font-bold">{selected.status==="approved"?"مقبول":selected.status==="suspended"?"موقوف":selected.status==="rejected"?"مرفوض":"قيد المراجعة"}</span></div>
    <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">{[["الإيميل",selected.email],["تاريخ الميلاد",selected.birth_date],["الجنسية",selected.nationality],["المحافظة",selected.governorate],["العنوان",selected.address],["الكلية والفرقة",selected.college],["التيشيرت",selected.tshirt],["الإتاحة",selected.availability],["الخبرة",selected.experience],["عايز يتعلم",selected.wants_to_learn],["الأهداف",selected.goals],["عرف عننا منين",selected.heard_from],["مشكلة صحية",selected.has_health_issue?"أيوه":"لا"],["تفاصيل الصحة",selected.health_issue_details],["مشكلة سفر",selected.travel_issue],["تفاصيل السفر",selected.travel_issue_details],["قريب الطوارئ",selected.emergency_name],["صلة القرابة",selected.emergency_relation],["رقم الطوارئ",selected.emergency_phone],["تاريخ التسجيل",selected.created_at]].filter(([,x]:any)=>x).map(([k,x]:any)=><p key={k} className="rounded-xl bg-[var(--surface-alt)] p-3"><strong>{k}:</strong> {String(x)}</p>)}</div>
    <div className="mt-4 grid gap-3 rounded-2xl bg-[var(--surface-alt)] p-4">
     <div className="flex flex-wrap items-center gap-3"><AdminRating value={selected.rating} onRate={rating=>void act(()=>setVolunteerRating(token,selected.id,rating),"اتحفظ التقييم.")}/><span className="text-sm font-bold">عدد المشاركات: {selected.participation_count??0}</span></div>
     <form key={`${selected.id}-${selected.admin_note||""}`} className="grid gap-2" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);void act(()=>setVolunteerNote(token,selected.id,String(fd.get("note")||"")),"اتحفظ الموقف.");}}>
      <label className={labelCls} htmlFor="admin-volunteer-note">موقف</label>
      <textarea id="admin-volunteer-note" name="note" rows={3} defaultValue={selected.admin_note||""} className={inputCls} placeholder="اكتب موقف عن المتطوع…"/>
      <button className={btnPrimary}>حفظ الموقف</button>
     </form>
     <div className="rounded-xl bg-[var(--surface)] p-3 text-sm"><strong>الحضور والعقوبة:</strong> مرات الغياب {selected.absence_count??0} · {penaltyText(selected)}{selected.bannedEvents?.length?` · الفعاليات المحظورة: ${selected.bannedEvents.map((e:any)=>e.title).join("، ")}`:""}
      {((selected.absence_count||0)>0||selected.status==="suspended"||(selected.ban_events_remaining||0)>0)&&<button type="button" className={`${btnGhost} mr-2`} onClick={()=>{if(confirm("رفع الحظر/الإيقاف وتصفير عدّاد الغياب؟"))void act(()=>resetVolunteerPenalty(token,selected.id),"اترفع الحظر/الإيقاف واتصفّر عدّاد الغياب.");}}>رفع الحظر/الإيقاف</button>}
     </div>
     <p className="text-xs text-[var(--dim)]">التقييم والموقف للإدارة بس، ومش بيظهروا للمتطوع. الحظر والإيقاف بيظهروا للمتطوع.</p>
    </div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
     {[["صورة البطاقة",selectedPhotos?.idPhoto],["الصورة الشخصية",selectedPhotos?.personalPhoto]].map(([label,src]:any)=>(
      <div key={label} className="rounded-2xl border border-[var(--border)] p-3">
       <strong className="mb-2 block">{label}</strong>
       {src?<img src={src} alt={label} className="max-h-80 w-full rounded-xl object-contain bg-[var(--surface-alt)]"/>:<p className="text-sm text-[var(--dim)]">{selectedPhotos?"مفيش صورة مرفوعة.":"بنحمّل الصور…"}</p>}
      </div>))}
    </div>
    <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm font-bold text-amber-900">
     الانترفيو: {selected.interview_status==="attended"?"حضر الانترفيو ✓":selected.interview_status==="skip_approved"?"اتخطى باعتماد الأدمن ✓":selected.interview_status==="skip_pending"?"متطوع قديم طالب تخطي — مستني اعتمادك":selected.interview_status==="required"?"متطوع جديد — لازم يسجل في انترفيو آخر سبت من الشهر ويحضره قبل أي تقديم":"مش مطلوب (متطوع من قبل النظام)"}
     {selected.is_returning_volunteer?" · علّم في التسجيل إنه متطوع قديم وحضر قبل كده":""}
     <div className="mt-3 flex flex-wrap gap-2">
      {selected.interview_status==="skip_pending"&&<button className={btnPrimary} onClick={()=>void act(()=>setVolunteerInterview(token,selected.id,"skip_approve"),"اتعتمد تخطي الانترفيو والحساب اتعتمد.")}>اعتماد تخطي الانترفيو</button>}
      {selected.interview_status!=="attended"&&<button className={btnGhost} onClick={()=>void act(()=>setVolunteerInterview(token,selected.id,"attended"),"اتسجل حضور الانترفيو والحساب اتعتمد.")}>حضر الانترفيو</button>}
      {selected.interview_status!=="required"&&<button className={btnGhost} onClick={()=>void act(()=>setVolunteerInterview(token,selected.id,"required"),"بقى مطلوب منه يحضر الانترفيو.")}>طلب الانترفيو</button>}
     </div>
    </div>
    {admin?.role==="board"&&<div className="mt-4 rounded-2xl border border-[var(--border)] p-4 text-sm font-bold">
     دور المتطوع: {selected.admin_role==="board"?"مسؤول بورد 🛡️":selected.admin_role==="project"?"مسؤول مشروع 🛡️":"متطوع عادي"}
     <div className="mt-3 flex flex-wrap gap-2">
      {selected.admin_role!=="project"&&<button className={btnPrimary} onClick={()=>{if(confirm(`تخلي ${selected.name} مسؤول مشروع؟ هيدخل لوحة الإدارة بنفس إيميله وباسورده.`))void act(()=>setVolunteerRole(token,selected.id,"project"),"بقى مسؤول مشروع، يدخل لوحة الإدارة بنفس إيميله وباسورده.");}}>خليه مسؤول مشروع</button>}
      {selected.admin_role!=="board"&&<button className={btnGhost} onClick={()=>{if(confirm(`تخلي ${selected.name} مسؤول بورد؟ دي أعلى صلاحية ويدير الكادر كمان.`))void act(()=>setVolunteerRole(token,selected.id,"board"),"بقى مسؤول بورد، يدخل لوحة الإدارة بنفس إيميله وباسورده.");}}>خليه مسؤول بورد</button>}
      {selected.admin_role&&<button className={btnGhost} onClick={()=>{if(confirm(`تشيل المسؤولية من ${selected.name} ويرجع متطوع عادي؟`))void act(()=>setVolunteerRole(token,selected.id,null),"اتشالت المسؤولية ورجع متطوع عادي.");}}>شيل المسؤولية</button>}
     </div>
     <p className="mt-2 text-xs font-normal text-[var(--dim)]">المسؤول بيدخل لوحة الإدارة بنفس إيميله وباسورد حسابه كمتطوع. تغيير الدور صلاحية مسؤول البورد بس.</p>
    </div>}
    <div className="mt-4 flex flex-wrap gap-2">
     {(!decided||decided==="approved")&&<button className={btnPrimary} disabled={decided==="approved"} onClick={()=>chooseStatus("approved","اتعتمد.")}>اعتماد{decided==="approved"?" ✓":""}</button>}
     {(!decided||decided==="rejected")&&<button className={btnGhost} disabled={decided==="rejected"} onClick={()=>chooseStatus("rejected","اترفض.")}>رفض{decided==="rejected"?" ✓":""}</button>}
     {(!decided||decided==="pending")&&<button className={btnGhost} disabled={decided==="pending"} onClick={()=>chooseStatus("pending","رجع قيد المراجعة.")}>قيد المراجعة{decided==="pending"?" ✓":""}</button>}
     <button className={btnGhost} onClick={()=>void act(async()=>{await setVolunteerStatus(token,selected.id,"suspended");if(decided)rememberChoice(decided);},"اتوقف الحساب.")}>إيقاف الحساب</button>
     <button className={btnGhost} onClick={()=>{const p=prompt("باسورد مؤقت جديد للمتطوع (6 على الأقل)");if(p)void act(()=>resetVolunteerPassword(token,selected.id,p),"اتعمل باسورد مؤقت.");}}>باسورد مؤقت</button>
    </div>
   </article>
  </>:<>
   <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
    <input className={inputCls} placeholder="دور بالاسم أو الرقم أو اللجنة" value={q} onChange={e=>setQ(e.target.value)}/>
    <select className={inputCls} value={status} onChange={e=>setStatus(e.target.value)}><option value="">كل الحالات</option><option value="pending">قيد المراجعة</option><option value="approved">مقبول</option><option value="rejected">مرفوض</option><option value="suspended">موقوف</option></select>
    <select className={inputCls} value={committee} onChange={e=>setCommittee(e.target.value)}><option value="">كل اللجان</option>{COMMITTEES.map(c=><option key={c} value={c}>{c} ({committeeCounts[c]||0})</option>)}</select>
    <button className={btnPrimary} disabled={busy} onClick={()=>void load()}>بحث</button></div>
   <div className="flex gap-2 overflow-x-auto pb-1"><button className={!committee?btnPrimary:btnGhost} onClick={()=>setCommittee("")}>كل اللجان</button>{COMMITTEES.filter(c=>c!=="أخرى").map(c=><button key={c} className={`${committee===c?btnPrimary:btnGhost} shrink-0 whitespace-nowrap`} onClick={()=>setCommittee(c)}>{c} ({committeeCounts[c]||0})</button>)}</div>
   {volunteers.map((v:any)=><button key={v.id} type="button" onClick={async()=>{setSelectedVolunteerId(v.id);setSelectedPhotos(null);try{setSelectedPhotos(await fetchAdminVolunteerPhotos(token,v.id));}catch{setSelectedPhotos({});}}} className="w-full rounded-2xl border border-[var(--border)] p-4 text-right transition hover:border-[var(--brand-500)]/60 hover:bg-[var(--surface-alt)]">
    <strong className="block">{v.name}</strong>
    <span className="mt-1 block text-sm text-[var(--dim)]">{v.committee} · <span dir="ltr">{v.phone}</span>{v.admin_role?" · 🛡️ مسؤول":""}{v.interview_status==="required"?" · ⏳ مستني الانترفيو":v.interview_status==="skip_pending"?" · ⏳ طلب تخطي انترفيو":""}</span>
   </button>)}
  </>;})()}
  {tab==="events"&&selectedEventId!==null&&(()=>{const e=content.events.find((x:any)=>x.id===selectedEventId);return e?<EventDetails event={e} applicants={apps[e.id]||[]} onBack={()=>setSelectedEventId(null)}
    actions={<><button className={btnPrimary} onClick={()=>{setEditEvent(e);setSelectedEventId(null);window.scrollTo({top:0,behavior:"smooth"});}}>✏️ تعديل الفعالية</button><button className={btnGhost} onClick={()=>{if(confirm("حذف الفعالية وطلباتها؟"))void act(async()=>{await adminDelete(token,"events",e.id);setSelectedEventId(null);},"اتحذفت.");}}>حذف</button></>}
    attendanceActions={(a:any,started:boolean)=><>
      <button disabled={!started} className={a.attendance==="present"?btnPrimary:btnGhost} onClick={()=>void act(async()=>{await setApplicationAttendance(token,a.id,"present");const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},"اتسجل إنه جه.")}>✓ جه</button>
      <button disabled={!started} className={a.attendance==="absent"?btnPrimary:btnGhost} onClick={()=>{if(confirm("تسجيل غياب؟ أول غياب بيحظر فعاليتين، وتكراره بيوقف الحساب."))void act(async()=>{await setApplicationAttendance(token,a.id,"absent");const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},"اتسجل إنه ما جاش واتطبقت القاعدة.");}}>✕ ما جاش</button>
      {a.attendance&&<button disabled={!started} className={btnGhost} onClick={()=>void act(async()=>{await setApplicationAttendance(token,a.id,null);const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},"اتمسح تسجيل الحضور.")}>مسح</button>}
    </>}
    applicantActions={(a:any)=><><AdminRating value={a.rating} onRate={rating=>void act(async()=>{await setVolunteerRating(token,a.volunteer_id,rating);const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},"اتحفظ التقييم.")}/>{["approved","rejected","pending"].map(st=><button key={st} className={btnGhost} onClick={()=>void act(async()=>{await setApplicationStatus(token,a.id,st);const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},"اتحدثت الحالة.")}>{st==="approved"?"اعتماد":st==="rejected"?"رفض":"مراجعة"}</button>)}</>}
   />:null;})()}
  {tab==="events"&&selectedEventId===null&&<>
   <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] p-4 text-sm"><span><strong>إيميلات الموافقة والشهادات</strong><span className="block text-[var(--dim)]">بتتجهز تلقائيًا. الإرسال الفعلي محتاج مفتاح Brevo المجاني محفوظ سرًا في Cloudflare باسم BREVO_API_KEY.</span></span>
   <button className={btnGhost} onClick={()=>void act(async()=>{const r:any=await processEmailOutbox(token);if(!r.configured)throw new Error("خدمة الإيميل لسه مش مفعلة: ضيف BREVO_API_KEY في أسرار Cloudflare.");},"اتعالجت قائمة الإيميلات.")}>معالجة الإيميلات دلوقتي</button></div>
   <form key={editEvent?.id||"new"} className="grid gap-3 rounded-2xl border border-[var(--border)] p-4 sm:grid-cols-2" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;const fd=new FormData(form);const d:any=Object.fromEntries(fd.entries());try{await adminSaveEvent(token,{...d,id:editEvent?.id,capacity:d.capacity?Number(d.capacity):null});setMsg(editEvent?"اتعدلت الفعالية ✓":"اتحفظت الفعالية ✓");setError("");setEditEvent(null);form.reset();await load();}catch(err){setError(err instanceof Error?err.message:"حصلت مشكلة في حفظ الفعالية.");}}}>
    <strong className="sm:col-span-2">{editEvent?`✏️ تعديل فعالية: ${editEvent.title}`:"فعالية أو قافلة جديدة"}</strong>
    <input name="title" required defaultValue={editEvent?.title||""} className={inputCls} placeholder="العنوان"/>
    <select name="kind" defaultValue={editEvent?.kind||"convoy"} className={inputCls}>{Object.entries(KIND_LABELS).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
    <label className="grid gap-1 text-sm font-semibold">تاريخ البداية<input name="date" type="date" required defaultValue={editEvent?.date||""} className={inputCls}/></label>
    <label className="grid gap-1 text-sm font-semibold">تاريخ النهاية (لو أكتر من يوم)<input name="end_date" type="date" defaultValue={editEvent?.end_date||editEvent?.date||""} className={inputCls}/></label>
    <input name="time" defaultValue={editEvent?.time||""} className={inputCls} placeholder="الوقت"/>
    <input name="location" defaultValue={editEvent?.location||""} className={inputCls} placeholder="المكان"/>
    <input name="capacity" type="number" min="1" defaultValue={editEvent?.capacity||""} className={inputCls} placeholder="العدد المطلوب"/>
    <textarea name="description" defaultValue={editEvent?.description||""} className={`${inputCls} sm:col-span-2`} placeholder="الوصف"/>
    <button className={btnPrimary}>{editEvent?"حفظ التعديل":"حفظ"}</button>{editEvent&&<button type="button" className={btnGhost} onClick={()=>setEditEvent(null)}>إلغاء التعديل</button>}
   </form>
   {content.events.map((e:any)=><article key={e.id} role="button" tabIndex={0} onClick={async()=>{const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));setSelectedEventId(e.id);window.scrollTo({top:0,behavior:"smooth"});}} onKeyDown={ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();(ev.currentTarget as HTMLElement).click();}}} className="cursor-pointer rounded-2xl border border-[var(--border)] p-4 transition hover:border-[var(--brand-500)]/60 hover:bg-[var(--surface-alt)]">
    <strong>{e.title}</strong><p className="text-sm text-[var(--dim)]">{KIND_LABELS[e.kind]??e.kind} · {formatDateRangeAr(e.date,e.end_date)} · {e.approvedCount} مقبول · {e.pendingCount} قيد المراجعة</p>
    <div className="mt-2 flex flex-wrap gap-2">
     <button className={btnPrimary} onClick={ev=>{ev.stopPropagation();setEditEvent(e);window.scrollTo({top:0,behavior:"smooth"});}}>✏️ تعديل الفعالية</button>
     <button className={btnGhost} onClick={async ev=>{ev.stopPropagation();const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));setSelectedEventId(e.id);}}>المتقدمين</button>
     <button className={btnGhost} onClick={ev=>{ev.stopPropagation();if(confirm("حذف الفعالية وطلباتها؟"))void act(()=>adminDelete(token,"events",e.id),"اتحذفت.");}}>حذف</button></div>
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
  {tab==="cadre"&&admin?.role==="board"&&<>
   <p className="text-sm text-[var(--dim)]">مسؤول البورد يقدر يدير الكادر. مسؤول المشروع والبورد الاتنين يشوفوا كل بيانات المتطوعين ويفلتروا باللجنة ويديروا الشغل اليومي.</p>
   <form key={editCadre?.id||"new"} className="grid gap-3 rounded-2xl border border-[var(--border)] p-4 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();const d:any=Object.fromEntries(new FormData(e.currentTarget).entries());void act(()=>saveCadre(token,{...d,id:editCadre?.id}),"اتحفظ الكادر.");setEditCadre(null);e.currentTarget.reset();}}>
    <strong className="sm:col-span-2">{editCadre?"تعديل كادر":"إضافة كادر"}</strong>
    <input name="name" required defaultValue={editCadre?.name||""} className={inputCls} placeholder="الاسم"/>
    <input name="email" type="email" required defaultValue={editCadre?.email||""} className={inputCls} placeholder="الإيميل"/>
    <select name="role" defaultValue={editCadre?.role||"project"} className={inputCls}><option value="project">مسؤول مشروع</option><option value="board">مسؤول بورد</option></select>
    <select name="committee" defaultValue={editCadre?.committee||""} className={inputCls}><option value="">كل اللجان</option>{COMMITTEES.map(c=><option key={c} value={c}>{c}</option>)}</select>
    <input name="password" type="password" className={inputCls} placeholder={editCadre?"باسورد جديد (اختياري)":"الباسورد"} dir="ltr"/>
    <button className={btnPrimary}>{editEvent?"حفظ التعديل":"حفظ"}</button>{editCadre&&<button type="button" className={btnGhost} onClick={()=>setEditCadre(null)}>إلغاء التعديل</button>}
   </form>
   {cadre.map((c:any)=><article key={c.id} className="rounded-2xl border border-[var(--border)] p-4">
    <div className="flex flex-wrap justify-between gap-2"><strong>{c.name}</strong><span className="text-sm font-bold">{c.roleLabel}</span></div>
    <p className="text-sm text-[var(--dim)]">{c.email}{c.committee?` · ${c.committee}`:" · كل اللجان"}</p>
    <div className="mt-2 flex flex-wrap gap-2"><button className={btnGhost} onClick={()=>setEditCadre(c)}>تعديل</button>
    <button className={btnGhost} onClick={()=>{if(confirm("حذف الكادر ده؟"))void act(()=>deleteCadre(token,c.id),"اتحذف الكادر.");}}>حذف</button></div>
   </article>)}
  </>}
  {tab==="export"&&<><MfaCard token={token} admin={admin} onChange={()=>void load()}/><div className="grid gap-3 rounded-2xl border border-[var(--border)] p-4">
    <p className="text-sm text-[var(--dim)]">نسخة احتياطية وقائمة متطوعين، من غير باسوردات أو هاشات أو صور مستندات.</p>
    <button className={btnPrimary} onClick={async()=>download("qwafel-backup.json",JSON.stringify(await fetchExport(token),null,2),"application/json")}>تنزيل نسخة JSON</button>
    <button className={btnGhost} onClick={()=>{const rows=[["الاسم","الموبايل","الإيميل","اللجنة","الحالة"],...volunteers.map((v:any)=>[v.name,v.phone,v.email,v.committee,v.status])];
      download("volunteers.csv","\ufeff"+rows.map(r=>r.map((x:any)=>`"${String(x??"").replaceAll('"','""')}"`).join(",")).join("\n"),"text/csv");}}>تنزيل المتطوعين Excel/CSV</button>
  </div></>}
  </div>
 </section>;
}
