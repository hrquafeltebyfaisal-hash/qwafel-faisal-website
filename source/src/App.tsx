import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { sliderDeparture, sliderOrganization, committeeHr, aboutConvoy, newsRemontada, branchLogo, sameeLogo, ICONS, committeeLabel, COMMITTEE_DESCRIPTIONS, NAV_LINKS, SLIDES, COMMITTEE_IMAGES, WHATSAPP_NUMBER, donateHref, FACEBOOK_PAGE, INSTAGRAM_PAGE, BRANCH_MAP_URL, imgSrcSet } from "./site-data";
import { SafeAreaTopScrim } from "./static-ui";
import { usePrefs } from "./prefs";
import { tr, trf, isEn, dateLabel, dateRangeLabel } from "./i18n";
import { adminCreateAnnouncement, adminCreatePoll, adminDelete, adminPollStatus, adminSaveEvent, applyEvent, cancelEvent, deleteCadre, fetchAdminContent, fetchAdminMe, fetchAdminVolunteers, fetchAdminVolunteerPhotos, fetchCadre, saveCadre, fetchApplications, fetchExport, fetchFeedback, fetchProfileEditRequests, decideProfileEdit, fetchHome, fetchMe, fetchMyPhoto, fetchMyCommitteeVolunteers, updateMyProfile, fetchPublicHome, fetchPushPublicKey, subscribePush, unsubscribePush, subscribePublicPush, unsubscribePublicPush, askAi, processEmailOutbox, fetchPushStats, sendPushBroadcast, loginAdmin, mfaSetup, mfaConfirm, mfaDisable, loginVolunteer, logoutApi, exchangeSessionCookie, switchSession, readAnnouncement, registerVolunteer, trackMetric, resetVolunteerPassword, sendFeedback, setApplicationAttendance, setApplicationStatus, setApplicationEventRole, resetVolunteerPenalty, setVolunteerNote, setVolunteerRating, setVolunteerStatus, deleteVolunteer, setVolunteerInterview, setVolunteerRole, votePoll, type AdminVolunteer, type VolunteerHome, type VolunteerProfile } from "./api";

import {
  COMMITTEES,
  FULL_COMMITTEES,
  FIELDS,
  KIND_LABELS,
  PUBLIC_EVENT_KINDS,
  STATIC_PUBLIC_HOME,
  btnAmber,
  btnGhost,
  btnPrimary,
  cardCls,
  chipCls,
  formatDateRangeAr,
  todayCairo,
  inputCls,
  labelCls,
  type PublicEvent,
} from "./shared";

// Session token lives in memory + httpOnly cookie (set by Worker).
// localStorage is only a fallback where the browser blocks cross-site cookies.
type Row = Record<string, any>;
type Pair = any[];
type SessionWindow = Window & { __qwafelToken?: string; __qwafelAdminToken?: string };
const sessionWindow = () => window as SessionWindow;
// localStorage JSON is untrusted (old versions / manual edits): never throw, fall back.
function safeStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return (v ?? fallback) as T;
  } catch { return fallback; }
}
const isPlainObject = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);
async function persistSession(token: string, kind: "volunteer" | "admin") {
  if (kind === "admin") sessionWindow().__qwafelAdminToken = token; else sessionWindow().__qwafelToken = token;
  const key = kind === "admin" ? "qwafel-admin-token" : "qwafel-session-token";
  try {
    if (kind === "admin") await fetchAdminMe(""); else await fetchMe("", true);
    localStorage.removeItem(key); // cookie works: no token in localStorage
  } catch {
    localStorage.setItem(key, token); // cookie blocked (e.g. Safari cross-site): keep session
  }
}
const currentToken = (kind: "volunteer" | "admin") =>
  (kind === "admin" ? sessionWindow().__qwafelAdminToken : sessionWindow().__qwafelToken) ||
  localStorage.getItem(kind === "admin" ? "qwafel-admin-token" : "qwafel-session-token") || "";

// ---------------------------------------------------------------------------
// Icons (inline stroke SVGs)
// ---------------------------------------------------------------------------

function Icon({ d, children, size = 22 }: { d?: string; children?: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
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

function Loading({ text = tr("بنحمّل…") }: { text?: string }) {
  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-10" role="status" aria-label={tr(text)}>
      <div className="qw-skeleton h-8 w-2/5" />
      <div className="qw-skeleton mt-4 h-28 w-full" />
      <div className="qw-skeleton mt-3 h-28 w-full" />
      <p className="mt-4 text-center text-sm text-[var(--dim)]">{tr(text)}</p>
    </div>
  );
}


// Keep the reader exactly where they are across data reloads: anchor to the
// element in the middle of the viewport and restore its offset afterwards,
// so actions/searches never restart the scroll.
async function keepScroll<T>(fn: () => Promise<T>): Promise<T> {
  const y = window.scrollY;
  const anchor = document.elementFromPoint(window.innerWidth / 2, Math.min(window.innerHeight / 2, 320)) as HTMLElement | null;
  const top = anchor?.getBoundingClientRect().top ?? 0;
  try { return await fn(); } finally {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (anchor && anchor.isConnected) {
        const dy = anchor.getBoundingClientRect().top - top;
        if (Math.abs(dy) > 1) window.scrollTo({ top: window.scrollY + dy, behavior: "instant" as ScrollBehavior });
      } else if (Math.abs(window.scrollY - y) > 1 && y > 0) {
        window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      }
    }));
  }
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
const PUSH_DECISION_KEY="qwafel-push-decision";
function usePush(){
 const [state,setState]=useState<"loading"|"unsupported"|"denied"|"off"|"on"|"busy">("loading");
 const [note,setNote]=useState("");
 useEffect(()=>{void (async()=>{
   if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){setState("unsupported");return;}
   if(Notification.permission==="denied"){setState("denied");return;}
   try{
     const reg=await navigator.serviceWorker.register(new URL("sw.js",window.location.href));
     const sub=await reg.pushManager.getSubscription();
     setState(sub&&Notification.permission==="granted"?"on":"off");
   }catch{setState("unsupported");}
 })();},[]);
 const enable=async()=>{
   setState("busy");setNote("");
   try{
     const permission=await Notification.requestPermission();
     if(permission!=="granted"){setState(permission==="denied"?"denied":"off");return permission;}
     const reg=await navigator.serviceWorker.register(new URL("sw.js",window.location.href));
     await navigator.serviceWorker.ready;
     const {publicKey}=await fetchPushPublicKey();
     let sub=await reg.pushManager.getSubscription();
     if(!sub) sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(publicKey)});
     await subscribePublicPush(sub.toJSON());
     // لو مسجل متطوع، اربط نفس الجهاز بحسابه كمان عشان إشعارات الفعاليات
     try{await subscribePush(currentToken("volunteer"),sub.toJSON());}catch{}
     localStorage.setItem(PUSH_DECISION_KEY,"on");
     setState("on");setNote(tr("الإشعارات شغالة على الجهاز ده."));
     return "granted";
   }catch(e){setState("off");setNote(e instanceof Error?e.message:tr("ما عرفناش نفعّل الإشعارات."));return "error";}
 };
 const disable=async()=>{
   setState("busy");
   try{
     const reg=await navigator.serviceWorker.getRegistration(new URL("sw.js",window.location.href));
     const sub=await reg?.pushManager.getSubscription();
     if(sub){await unsubscribePublicPush(sub.endpoint).catch(()=>{});try{await unsubscribePush(currentToken("volunteer"),sub.endpoint);}catch{}await sub.unsubscribe();}
     localStorage.setItem(PUSH_DECISION_KEY,"off");
     setState("off");setNote(tr("الإشعارات اتقفلت على الجهاز ده."));
   }catch{setState("on");}
 };
 const refresh=async()=>{
   if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){setState("unsupported");return "unsupported";}
   if(Notification.permission==="denied"){setState("denied");return "denied";}
   try{const reg=await navigator.serviceWorker.register(new URL("sw.js",window.location.href));const sub=await reg.pushManager.getSubscription();const st=sub&&Notification.permission==="granted"?"on":"off";setState(st);return st;}catch{setState("unsupported");return "unsupported";}
 };
 return {state,note,enable,disable,refresh};
}
// رسالة الإشعارات: اختيارية للزائر أول مرة، وإجبارية للمتطوع المسجل جوه البوابة
function PushPrompt({mandatory=false}:{mandatory?:boolean}){
 const {state,note,enable,refresh}=usePush();
 const [show,setShow]=useState(false);
 const [decided,setDecided]=useState(()=>{try{const d=localStorage.getItem(PUSH_DECISION_KEY);return mandatory?(d==="on"||d==="unsupported"):!!d;}catch{return true;}});
 useEffect(()=>{
   if(decided||state==="loading"||state==="on")return;
   if(state==="unsupported"&&!mandatory)return;
   const t=setTimeout(()=>setShow(true),mandatory?400:1500);
   return ()=>clearTimeout(t);
 },[decided,state,mandatory]);
 if(!show||decided||state==="on")return null;
 const close=(decision:string)=>{try{localStorage.setItem(PUSH_DECISION_KEY,decision);}catch{}setDecided(true);setShow(false);};
 return <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={tr("تفعيل الإشعارات")}>
  <div className="w-full max-w-md rounded-3xl bg-[var(--surface)] p-5 shadow-xl">
   <p className="text-[var(--accent)]" aria-hidden><Icon d={ICONS.bell} size={32} /></p>
   <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold">{mandatory?tr("فعّل إشعارات الفعاليات"):tr("فعّل الإشعارات")}</h3>
   <p className="mt-2 leading-relaxed text-[var(--dim)]">{mandatory
     ?tr("تفعيل الإشعارات إجباري للمتطوعين عشان توصلك الفعاليات الجديدة ومواعيد القوافل والكامبات أول ما تنزل، وما يفوتكش تقديم. فعّلها عشان تكمل استخدام البوابة.")
     :tr("عشان توصلك الحكايات الجديدة من القوافل، وحملات التبرع، والفعاليات الجاية أول ما تنزل. تقدر تقفلها في أي وقت من تحت في الموقع أو من ملفك.")}</p>
   {state==="unsupported"
    ?<><p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">{tr("جهازك أو متصفحك مش بيدعم إشعارات الموقع. على آيفون ضيف الموقع للشاشة الرئيسية الأول وبعدين افتحه منها. تقدر تكمل دلوقتي، بس خليك متابع الفعاليات من البوابة بنفسك.")}</p>
      <button type="button" className={`${btnPrimary} mt-4 w-full`} onClick={()=>close("unsupported")}>{tr("أكمل من غير إشعارات")}</button></>
    :state==="denied"
    ?<><div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold leading-relaxed text-amber-900">
       {tr("الإشعارات محظورة من المتصفح. عشان تسمح بيها:")}
       <ol className="mt-1 list-decimal pr-5">
        <li>{tr("دوس أيقونة القفل أو الإعدادات جنب عنوان الموقع فوق.")}</li>
        <li>{tr("اختار «الإشعارات» وخليها «سماح».")}</li>
        <li>{tr("ارجع هنا ودوس إعادة المحاولة.")}</li>
       </ol></div>
      <div className="mt-4 flex gap-2">
       <button type="button" className={`${btnPrimary} flex-1`} onClick={async()=>{const st=await refresh();if(st==="off"){const r=await enable();if(r==="granted")close("on");}}}>{tr("إعادة المحاولة")}</button>
       {!mandatory&&<button type="button" className={`${btnGhost} flex-1`} onClick={()=>close("denied")}>{tr("مش دلوقتي")}</button>}
      </div></>
    :<div className="mt-4 flex gap-2">
      <button type="button" disabled={state==="busy"} className={`${btnPrimary} flex-1`} onClick={async()=>{const r=await enable();if(r==="granted")close("on");}}>{state==="busy"?tr("بنفعّل…"):tr("فعّل الإشعارات")}</button>
      {!mandatory&&<button type="button" className={`${btnGhost} flex-1`} onClick={()=>close("later")}>{tr("مش دلوقتي")}</button>}
     </div>}
   {note&&state!=="denied"&&<p className="mt-3 text-sm font-semibold">{tr(note)}</p>}
  </div>
 </div>;
}
// زر صغير لفتح/قفل الإشعارات بعد كده، من غير كارت كبير
function PushToggle({light=false}:{light?:boolean}){
 const {state,note,enable,disable}=usePush();
 if(state==="loading"||state==="unsupported")return null;
 return <span className="inline-flex flex-wrap items-center gap-2">
  <button type="button" role="switch" aria-checked={state==="on"} disabled={state==="busy"} className={`inline-flex items-center gap-2 ${light?"text-white/80 hover:text-white":"text-sm font-bold text-[var(--accent)]"}`}
   onClick={()=>void (state==="on"?disable():enable())}>
   <span className="qw-switch" aria-hidden="true"><span className="qw-switch__knob" /></span>
   <Icon d={ICONS.bell} size={18} />{tr("الإشعارات")} {state==="on"?tr("شغالة — اقفلها"):state==="denied"?tr("محظورة من المتصفح"):tr("مقفولة — فعّلها")}
  </button>
  {note&&<span className="text-xs font-semibold">{tr(note)}</span>}
 </span>;
}
function linkify(text:string){
 return text.split(/(https?:\/\/[^\s]+)/g).map((part,i)=>/^https?:\/\//.test(part)
  ? <a key={i} href={part} target="_blank" rel="noreferrer" dir="ltr" className="font-bold text-[var(--accent)] underline underline-offset-2">{part}</a>
  : part);
}
function AiAssistant(){
 const [open,setOpen]=useState(false);
 const [messages,setMessages]=useState<{role:string;content:string}[]>([{role:"assistant",content:"أهلًا بيك، أنا سميع القوافل 👂🧠 بسمع الخير اللي بيدور في دماغ المتطوعين. اسألني عن القوافل والتطوع واللجان والفرع بس."}]);
 const [input,setInput]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 const [pos,setPos]=useState<{x:number;y:number}|null>(()=>{const v=safeStoredJson<{x:number;y:number}|null>("qwafel-samee-pos",null);return v&&Number.isFinite(v.x)&&Number.isFinite(v.y)?{x:v.x,y:v.y}:null;});
 const [dragging,setDragging]=useState(false);
 const suppressClickUntil=useRef(0);
 const dragRef=useRef<{timer:number;active:boolean;moved:boolean;startX:number;startY:number;offsetX:number;offsetY:number}|null>(null);
 const clampPos=(x:number,y:number)=>({x:Math.min(Math.max(8,x),window.innerWidth-64),y:Math.min(Math.max(8,y),window.innerHeight-160)});
 const onPointerDown=(e:React.PointerEvent<HTMLButtonElement>)=>{
   const rect=e.currentTarget.getBoundingClientRect();
   const state={timer:0,active:false,moved:false,startX:e.clientX,startY:e.clientY,offsetX:e.clientX-rect.left,offsetY:e.clientY-rect.top};
   dragRef.current=state;
   state.timer=window.setTimeout(()=>{state.active=true;setDragging(true);try{navigator.vibrate?.(30);}catch{}},250);
   e.currentTarget.setPointerCapture?.(e.pointerId);
 };
 const onPointerMove=(e:React.PointerEvent<HTMLButtonElement>)=>{
   const state=dragRef.current;if(!state)return;
   if(!state.active){if(Math.hypot(e.clientX-state.startX,e.clientY-state.startY)>10){window.clearTimeout(state.timer);}return;}
   state.moved=true;
   setPos(clampPos(e.clientX-state.offsetX,e.clientY-state.offsetY));
 };
 const onPointerUp=()=>{
   const state=dragRef.current;dragRef.current=null;
   if(!state)return;
   window.clearTimeout(state.timer);
   if(state.active){
     suppressClickUntil.current=Date.now()+400;
     setDragging(false);
     setPos((current)=>{if(current){try{localStorage.setItem("qwafel-samee-pos",JSON.stringify(current));}catch{}}return current;});
   }
 };
 const onButtonClick=()=>{
   // A long-press/drag ends with a click event too; only plain taps toggle chat.
   if(dragging||Date.now()<suppressClickUntil.current)return;
   setOpen(v=>!v);
 };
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
    <div className="flex items-center gap-3"><img src={sameeLogo} alt="سميع القوافل" width="48" height="48" decoding="async" className="h-12 w-12 rounded-full object-cover ring-2 ring-white/70"/><div><strong className="block">سميع القوافل</strong><span className="text-xs text-white/85">بيسمعك ويساعدك في أسئلة القوافل والتطوع واللجان والفرع بس</span></div></div>
    <button type="button" aria-label="قفل سميع القوافل" className="rounded-full bg-white/15 px-3 py-1 font-bold" onClick={()=>setOpen(false)}>×</button>
   </header>
   <div className="grid flex-1 gap-2 overflow-y-auto p-3 text-sm leading-relaxed">
    {messages.map((m,i)=><p key={i} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl p-3 ${m.role==="user"?"justify-self-start bg-[var(--accent)] text-[var(--on-accent)]":"justify-self-end bg-[var(--surface-alt)]"}`}>{linkify(m.content)}</p>)}
    {busy&&<p role="status" className="justify-self-end rounded-2xl bg-[var(--surface-alt)] p-3">بيفكر…</p>}
    {error&&<p role="alert" className="rounded-2xl bg-red-50 p-3 font-semibold text-red-700">⚠ {tr(error)}</p>}
   </div>
   <form className="flex gap-2 border-t border-[var(--border)] p-3" onSubmit={e=>{e.preventDefault();void send();}}>
    <input className={inputCls} value={input} maxLength={1000} aria-label="سؤالك لسميع القوافل" onChange={e=>setInput(e.target.value)} placeholder="اسأل سميع عن القوافل أو التطوع…"/>
    <button disabled={busy||!input.trim()} aria-busy={busy} className={btnPrimary}>{busy?"بيبعت…":"ابعت"}</button>
   </form>
   <p className="px-3 pb-3 text-[11px] text-[var(--dim)]">إجابات سميع ممكن تغلط. ما تبعتلوش باسورد أو بيانات شخصية أو حساسة، وهو مش للأسئلة الطبية أو الطوارئ — في الطوارئ كلّم الإسعاف 123 فورًا.</p>
  </section>}
  <button type="button" onClick={onButtonClick} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onContextMenu={(e)=>e.preventDefault()} aria-label={open?"قفل سميع القوافل":"اسأل سميع القوافل"} title="اسأل سميع القوافل — دوس مطولًا عشان تحركه" style={pos?{left:pos.x,top:pos.y,bottom:"auto"}:undefined} className={`fixed bottom-24 left-3 z-[70] flex h-14 w-14 touch-none select-none items-center justify-center rounded-full bg-[var(--accent)] p-1 shadow-2xl ring-2 ring-white/80 sm:left-5 ${dragging?"scale-110 ring-4 ring-[var(--teal)]":"transition hover:scale-105"}`}>
   <img src={sameeLogo} alt="" width="48" height="48" decoding="async" draggable={false} className="pointer-events-none h-12 w-12 rounded-full object-cover"/>
  </button>
 </>;
}
export function App() {
  const [view, setView] = useState<"public" | "volunteer" | "admin">("public");
  const [profile, setProfile] = useState<VolunteerProfile | null>(null);
  const [notice, setNotice] = useState("");
  const [canSwitch, setCanSwitch] = useState(false);

  useEffect(() => {
    const onAuth = (e: Event) => {
      const d = (e as CustomEvent<Row>).detail || {};
      if (d.type === "volunteer") { setProfile(d.profile); setCanSwitch(!!d.profile?.isBoard); setNotice(d.notice || ""); setView("volunteer"); location.hash = "portal-app"; }
      if (d.type === "admin") { setView("admin"); location.hash = "admin-app"; fetchAdminMe(currentToken("admin")).then(r=>setCanSwitch(!!r.admin.hasVolunteer)).catch(()=>setCanSwitch(false)); }
      if (d.type === "public") { setView("public"); location.hash = "home"; }
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("qwafel-auth", onAuth);
    void (async () => {
      try { const r = await fetchMe(""); setProfile(r.profile); setCanSwitch(!!r.profile.isBoard); setView("volunteer"); return; } catch {}
      const legacy = localStorage.getItem("qwafel-session-token");
      if (legacy) {
        try {
          await exchangeSessionCookie(legacy);
          const r = await fetchMe("");
          localStorage.removeItem("qwafel-session-token");
          sessionWindow().__qwafelToken = legacy;
          setProfile(r.profile); setCanSwitch(!!r.profile.isBoard); setView("volunteer"); return;
        } catch { /* cookie blocked: keep legacy token as fallback */ 
          try { const r = await fetchMe(legacy); sessionWindow().__qwafelToken = legacy; setProfile(r.profile); setCanSwitch(!!r.profile.isBoard); setView("volunteer"); return; }
          catch { localStorage.removeItem("qwafel-session-token"); }
        }
      }
      try { const r = await fetchAdminMe(""); setCanSwitch(!!r.admin.hasVolunteer); setView("admin"); return; } catch {}
      const legacyAdmin = localStorage.getItem("qwafel-admin-token");
      if (legacyAdmin) {
        try { await exchangeSessionCookie(legacyAdmin); const r = await fetchAdminMe(""); setCanSwitch(!!r.admin.hasVolunteer); localStorage.removeItem("qwafel-admin-token"); sessionWindow().__qwafelAdminToken = legacyAdmin; }
        catch { sessionWindow().__qwafelAdminToken = legacyAdmin; }
        setView("admin");
      }
    })();
    return () => window.removeEventListener("qwafel-auth", onAuth);
  }, []);

  const backToSite = () => { setView("public"); location.hash = "home"; window.scrollTo({ top: 0 }); };
  const switchView = async (to: "admin" | "volunteer") => {
    try {
      const r = await switchSession(currentToken(to === "admin" ? "volunteer" : "admin"), to);
      if (to === "admin") { sessionWindow().__qwafelAdminToken = r.token; setCanSwitch(!!r.admin?.hasVolunteer); setView("admin"); location.hash = "admin-app"; }
      else { sessionWindow().__qwafelToken = r.token; if (r.profile) { setProfile(r.profile); setCanSwitch(!!r.profile.isBoard); } setView("volunteer"); location.hash = "portal-app"; }
      window.scrollTo({ top: 0 });
    } catch (e) { alert(e instanceof Error ? e.message : tr("حصلت مشكلة، جرّب تاني.")); }
  };

  const { lang } = usePrefs();
  useEffect(()=>{
    const en = lang==="en";
    document.documentElement.lang = en ? "en" : "ar";
    document.documentElement.dir = en ? "ltr" : "rtl";
  },[view,lang]);
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      {view === "volunteer" && profile ? (
        <AppShell title={tr("بوابة المتطوعين")} subtitle={tr("قوافلك وإعلاماتك وملفك في مكان واحد")} onBack={backToSite} hideHero switchLabel={canSwitch ? tr("لوحة الإدارة") : undefined} onSwitch={() => void switchView("admin")}>
          <VolunteerPortal profile={profile} notice={notice} onLogout={() => {
            const t = currentToken("volunteer");
            void logoutApi(t).catch(() => {});
            localStorage.removeItem("qwafel-session-token");
            sessionWindow().__qwafelToken = "";
            setProfile(null); backToSite();
          }} />
        </AppShell>
      ) : view === "admin" ? (
        <AppShell title={tr("لوحة الإدارة")} subtitle={tr("المتطوعين والفعاليات والإعلانات والاستطلاعات")} onBack={backToSite} hideHero switchLabel={canSwitch ? tr("بوابة المتطوعين") : undefined} onSwitch={() => void switchView("volunteer")}>
          <AdminPanel onLogout={backToSite} />
        </AppShell>
      ) : (
        <PublicSite />
      )}
      {view!=="admin"&&<PushPrompt mandatory={view==="volunteer"} />}
      <AiAssistant />
    </div>
  );
}

function AppShell({ title, subtitle, onBack, hideHero, switchLabel, onSwitch, children }: { title: string; subtitle: string; onBack: () => void; hideHero?: boolean; switchLabel?: string; onSwitch?: () => void; children: ReactNode }) {
  const { theme, lang, toggleTheme, toggleLang } = usePrefs();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);
  const menuItem = "flex w-full min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-bold text-[var(--text)] transition hover:bg-[var(--brand-50)]";
  return (
    <div>
      <header className="sticky top-0 z-30 border-b border-[var(--border)]/60 bg-[var(--surface)]/94 pt-safe backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-3 sm:px-4 py-2.5">
          <Brand />
          <span ref={menuRef} className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="hidden items-center gap-2 sm:flex">
              <PrefToggles className="flex" />
              {switchLabel && <button type="button" onClick={onSwitch} className="inline-flex min-h-10 items-center rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-bold text-[var(--on-accent)] shadow-sm transition hover:opacity-90">{switchLabel}</button>}
              <button type="button" onClick={onBack} className={`${btnGhost} !px-4`}>{tr("الموقع الرئيسي")}</button>
            </span>
            <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-haspopup="menu" aria-expanded={menuOpen} aria-label={tr("القائمة")} title={tr("القائمة")} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 text-lg font-extrabold text-[var(--accent)] transition hover:bg-[var(--brand-50)] sm:hidden">☰</button>
            {menuOpen && (
              <div role="menu" className="qw-origin-menu absolute end-0 top-[calc(100%+8px)] z-40 w-56 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[0_18px_40px_-16px_rgba(1,42,85,0.45)] sm:hidden">
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onBack(); }} className={menuItem}><Icon d={ICONS.home} size={18} />{tr("الموقع الرئيسي")}</button>
                {switchLabel && <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onSwitch?.(); }} className={menuItem}>{switchLabel}</button>}
                <button type="button" role="menuitem" aria-pressed={theme === "dark"} onClick={() => { toggleTheme(); setMenuOpen(false); }} className={menuItem}><span aria-hidden="true"><Icon d={theme === "dark" ? ICONS.sun : ICONS.moon} size={20} /></span>{theme === "dark" ? tr("الوضع النهاري") : tr("الوضع الليلي")}</button>
                <button type="button" role="menuitem" onClick={() => { toggleLang(); setMenuOpen(false); }} className={menuItem}><TranslateIcon className="h-5 w-5 shrink-0" />{lang === "en" ? tr("العربية") : "English"}</button>
              </div>
            )}
          </span>
        </div>
      </header>
      {!hideHero && (
      <div className="hero-brand text-white">
        <div className="mx-auto w-full max-w-6xl px-3 sm:px-4 py-8 sm:py-10">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold sm:text-4xl">{title}</h1>
          <p className="mt-2 text-white/85">{subtitle}</p>
        </div>
      </div>
      )}
      <main className="mx-auto w-full max-w-6xl px-3 sm:px-4 py-6 pb-16 sm:py-8">
        <div className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-3 shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)] sm:p-7">
          {children}
        </div>
      </main>
    </div>
  );
}

const arNum = (n: number) => n.toLocaleString("en-US");
const KIND_LABELS_EN: Record<string,string> = { convoy:"Medical convoy", camp:"Camp", training:"Training", activity:"Activity", meeting:"Meeting", interview:"Interview" };
const kindLabel = (kind:string, en:boolean) => (en ? KIND_LABELS_EN[kind] : KIND_LABELS[kind]) ?? kind;
function formatDateRangeEn(start:string, end?:string|null){
  const fmt=(iso:string)=>{const d=new Date(`${iso}T00:00:00`);return Number.isNaN(d.getTime())?iso:new Intl.DateTimeFormat("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(d);};
  return !end||end===start?fmt(start):`${fmt(start)} – ${fmt(end)}`;
}
function TranslateIcon({className="h-5 w-5"}:{className?:string}){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d="M4 5h9"/><path d="M8.5 3v2c0 3.5-2 6.8-4.5 8.5"/><path d="M5.5 8.5c1.2 2.3 3.4 4.3 6 5.5"/><path d="m12.5 21 4.5-10 4.5 10"/><path d="M14.2 17.5h5.6"/></svg>;
}
function PrefToggles({className=""}:{className?:string}){
  const {theme,lang,toggleTheme,toggleLang}=usePrefs();
  const en=lang==="en";
  const btn="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm font-extrabold text-[var(--accent)] transition hover:bg-[var(--brand-50)]";
  return <span className={`items-center gap-1.5 ${className}`}>
    <button type="button" onClick={toggleTheme} aria-pressed={theme==="dark"} aria-label={en?(theme==="dark"?"Switch to light mode":"Switch to dark mode"):(theme==="dark"?tr("الوضع النهاري"):tr("الوضع الليلي"))} title={en?(theme==="dark"?"Light mode":"Dark mode"):(theme==="dark"?tr("الوضع النهاري"):tr("الوضع الليلي"))} className={`${btn} qw-squash`}><Icon d={theme==="dark"?ICONS.sun:ICONS.moon} size={20} /></button>
    <button type="button" onClick={toggleLang} aria-label={en?tr("التبديل للعربية"):"Switch to English"} title={en?tr("العربية"):"English"} className={btn}><TranslateIcon/></button>
  </span>;
}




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
        width="36"
        height="36"
        decoding="async"
        className="h-9 w-9 object-contain"
      />
    </span>
  );
}

function Brand({ light = false }: { light?: boolean }) {
  const { lang } = usePrefs();
  const en = lang === "en";
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <LogoMark light={light} />
      <span className="leading-tight">
        <span
          className={`block whitespace-nowrap font-[family-name:var(--font-display)] text-[13px] font-bold sm:text-base ${
            light ? "text-white" : "text-[var(--accent-deep)] dark:text-[var(--text)]"
          }`}
        >
          {en ? "Resala Faisal" : "قوافل رسالة فيصل"}
        </span>
        <span
          className={`hidden whitespace-nowrap text-xs sm:block ${
            light ? "text-white/70" : "text-[var(--dim)]"
          }`}
        >
          {en ? "Resala Charity — Faisal Branch" : "جمعية رسالة — فرع فيصل"}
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






function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(
      () => setIndex((i) => (i + 1) % SLIDES.length),
      5000,
    );
    return () => window.clearInterval(t);
  }, [paused, index]);

  const slide = SLIDES[index] ?? SLIDES[0]!;

  return (
    <div
      ref={rootRef}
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
          srcSet={imgSrcSet(s.src)}
          sizes="100vw"
          alt={i === index ? s.alt : ""}
          aria-hidden={i !== index}
          loading={i === 0 ? "eager" : "lazy"}
          fetchPriority={i === 0 ? "high" : "low"}
          decoding="async"
          style={{ objectPosition: s.pos }}
          width="1600"
          height="900"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div
        className="absolute inset-0 bg-gradient-to-l from-[#012a55]/96 via-[#013a75]/88 to-[#013a75]/55"
        aria-hidden
      />
      {/* Small visuals, full 44px touch targets: the buttons are transparent
          and only the tiny dot / circle inside is painted. */}
      <div className="absolute bottom-0.5 right-1 z-10 flex items-center sm:bottom-2 sm:left-4 sm:right-auto">
        {SLIDES.map((s, i) => (
          <button type="button"
            key={s.caption}
            aria-label={`صورة ${i + 1}: ${s.caption}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className="flex h-11 w-7 shrink-0 items-center justify-center rounded-full sm:w-9"
          >
            <span className={`block h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-white" : "w-1.5 bg-white/55 hover:bg-white/85"}`} />
          </button>
        ))}
        <button type="button" aria-pressed={paused} aria-label={paused ? "تشغيل صور الهيرو" : "إيقاف صور الهيرو"} onClick={() => setPaused(v => !v)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/35 text-[10px] font-bold text-white backdrop-blur">{paused ? "▶" : "⏸"}</span>
        </button>
      </div>
      <p className="absolute bottom-4 right-4 z-10 hidden rounded-full bg-black/35 px-3.5 py-1 text-sm font-semibold text-white backdrop-blur sm:block">
        {slide.caption} — من قوافلنا
      </p>
    </div>
  );
}


// ---------------------------------------------------------------------------
// حكايات القوافل — مدونة تجريبية بمحتوى ثابت (حقائق مؤكدة فقط)
// ---------------------------------------------------------------------------
const BLOG_POSTS = [
  {
    id: "remontada-camp",
    img: newsRemontada,
    alt: "متطوعو قوافل طبية رسالة فيصل في كامب ريمونتادا",
    title: "كامب ريمونتادا",
    date: "23 ديسمبر 2022",
    excerpt: "فيديو كامب ريمونتادا من صفحة قوافل طبية رسالة فيصل.",
    video: "https://www.facebook.com/QwafTbytRsaltFysl/videos/600877708470911/",
    body: [
      "مساء الإنجازات العظيمة 🤩 إليكم فيديو كامب ريمونتادا 🔥⚽ تمت بفضل الله ..",
      "#ريمونتادا ⚽ #في_عبق_التاريخ 🔥 #أسوان_لمطروح 🚆",
    ],
  },
  {
    id: "kafr-elzayat",
    img: sliderDeparture,
    alt: "تجمع متطوعي الفرع قبل تحرك قافلة",
    title: "السطر الأخير: قافلة كفر الزيات",
    date: "الجمعة 25 ديسمبر 2026",
    excerpt: "آخر قافلة في السنة، وختام هدف «البنيان» اللي اشتغلنا عليه طول السنة.",
    body: [
      "يوم الجمعة 25 ديسمبر 2026 طلعت قافلة قوافل طبية رسالة فيصل لكفر الزيات، والشغل كان في المعهد الأزهري بنين بمنشأة سليمان.",
      "القافلة دي ماكانتش قافلة عادية: كانت آخر قافلة في السنة، والسطر الأخير في هدف «البنيان» اللي الفريق اشتغل عليه طول السنة.",
      "زي كل قافلة، اليوم كان مستشفى متنقلة متكاملة ليوم واحد: عيادات ومعمل وصيدلية وتوعية، بمتطوعين من كل اللجان، وكشف وتحاليل وعلاج مجانًا لأهالينا.",
      "شكرًا لكل متطوع طلع واشتغل، ولكل حد ساهم إن اليوم يطلع بالشكل ده. اللي جاي أكتر بإذن الله.",
    ],
  },
  {
    id: "mahattet-amal",
    img: sliderOrganization,
    alt: "متطوعو لجنة التنظيم في قافلة طبية",
    title: "محطة أمل في منيل هاني",
    date: "الجمعة 11 ديسمبر 2026",
    excerpt: "قافلة «محطة أمل» وصلت منيل هاني، وكل لجنة كانت في مكانها من أول اليوم.",
    body: [
      "يوم الجمعة 11 ديسمبر 2026 كانت قافلة «محطة أمل» في منيل هاني.",
      "اسم القافلة بيقول الفكرة: محطة أمل صغيرة بتقف عند أهالينا ليوم واحد، تقدم كشف وتحاليل وعلاج مجانًا، وبعدين تكمل طريقها لقرية تانية.",
      "من الاستكشاف والتغذية للعيادات والمعمل والصيدلية والتنظيم، كل لجنة ليها دور بيكمّل التانية عشان اليوم يمشي بهدوء وكرامة لكل مستفيد.",
    ],
  },
  {
    id: "choose-committee",
    img: committeeHr,
    alt: "متطوعون بيراجعوا كشوف التسجيل في القافلة",
    title: "إزاي تختار لجنتك؟ دليل المتطوع الجديد",
    date: "دليل للمتطوعين الجدد",
    excerpt: "14 لجنة، وكل واحدة ليها شغلها. اختار اللي شبهك وابدأ من الانترفيو.",
    body: [
      "عندنا 14 لجنة: الاستكشاف والتغذية، الدعايا، العيادات، الانفكشن كنترول، الدكاترة، التنظيم، المعمل، الصيدلية، التوعية والفحص، الميديا، KidZenia، الورشة الفنية، الأسنان، وHR والمتابعة.",
      "مش لازم تكون دكتور عشان تتطوع. بتحب التنظيم والحركة؟ لجنة التنظيم. بتحب التصوير والمونتاج؟ الميديا. بتحب التعامل مع الأطفال؟ KidZenia. ولو تخصصك طبي، العيادات والمعمل والصيدلية والأسنان والدكاترة مكانك.",
      "قبل ما تطلع أي قافلة أو كامب، لازم تحضر انترفيو المتطوعين الجدد. الانترفيو بيكون آخر سبت من كل شهر، والاستثناء الجاي الجمعة 22 يناير 2027 من 1 لـ5 مساءً في فرع فيصل، وبعده السبت 27 فبراير 2027.",
      "سجّل من الموقع، اختار لجنتك، واحضر الانترفيو… ومكانك مستنيك.",
    ],
  },
];

function BlogOverlay({ onClose }: { onClose: () => void }) {
  const { lang } = usePrefs(); const en = lang === "en";
  const [postId, setPostId] = useState<string | null>(null);
  const blogTouch=useRef<{x:number;y:number;skip:boolean}|null>(null);
  const skipSwipe=(target:HTMLElement)=>Boolean(target.closest("input,textarea,select,[data-no-swipe]"))||(()=>{let el:HTMLElement|null=target;while(el){const st=getComputedStyle(el);if((st.overflowX==="auto"||st.overflowX==="scroll")&&el.scrollWidth>el.clientWidth+4)return true;el=el.parentElement;}return false;})();
  const onBlogTouchStart=(e:React.TouchEvent)=>{const t=e.touches[0];if(!t)return;blogTouch.current={x:t.clientX,y:t.clientY,skip:skipSwipe(e.target as HTMLElement)};};
  const onBlogTouchEnd=(e:React.TouchEvent)=>{const start=blogTouch.current;blogTouch.current=null;if(!start||start.skip)return;const t=e.changedTouches[0];if(!t)return;const dx=t.clientX-start.x;const dy=t.clientY-start.y;if(dx>70&&Math.abs(dy)<60)onClose();};
  const post = BLOG_POSTS.find((b) => b.id === postId) || null;
  return (
    <div onTouchStart={onBlogTouchStart} onTouchEnd={onBlogTouchEnd} className="fixed inset-0 z-40 overflow-y-auto bg-[var(--bg,#f4f7fb)]" role="dialog" dir="rtl" lang="ar" aria-label="حكايات القوافل">
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 py-6 pb-28">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--accent-deep)] dark:text-[var(--text)]">{en ? "Convoy Stories" : "حكايات القوافل"}</h2>
          <button type="button" onClick={post ? () => setPostId(null) : onClose} className="inline-flex min-h-10 items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm font-bold text-[var(--accent)]">
            {post ? (en ? "→ All stories" : "→ كل الحكايات") : (en ? "✕ Back to site" : "✕ رجوع للموقع")}
          </button>
        </div>
        {!post && (
          <>
            <p className="mt-2 text-sm text-[var(--dim)]">حكايات من قوافلنا ومتطوعينا — نسخة تجريبية.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {BLOG_POSTS.map((b) => (
                <button key={b.id} type="button" onClick={() => setPostId(b.id)} className="overflow-hidden rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] text-start shadow-[0_10px_28px_-18px_rgba(1,42,85,0.35)] transition hover:border-[var(--brand-500)]/50">
                  <img src={b.img} srcSet={imgSrcSet(b.img)} sizes="(max-width:640px) 100vw, 400px" alt={b.alt} loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />
                  <span className="block p-4">
                    <span className="block text-xs font-semibold text-[var(--dim)]">{b.date}</span>
                    <span className="mt-1 block text-lg font-extrabold leading-snug text-[var(--text)]">{b.title}</span>
                    <span className="mt-1.5 block text-sm leading-relaxed text-[var(--dim)]">{b.excerpt}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
        {post && (
          <article className="mt-5 overflow-hidden rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)]">
            {"video" in post && post.video ? (
              <a href={post.video} target="_blank" rel="noreferrer" className="relative block" aria-label={`شاهد فيديو ${post.title} على فيسبوك`}>
                <img src={post.img} srcSet={imgSrcSet(post.img)} sizes="(max-width:640px) 100vw, 800px" alt={post.alt} loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />
                <span className="absolute inset-0 grid place-items-center bg-black/25">
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-[var(--brand-600)] text-2xl text-white shadow-lg">▶</span>
                </span>
                <span className="absolute bottom-3 start-3 rounded-full bg-black/65 px-3 py-1 text-xs font-bold text-white">شاهد الفيديو على فيسبوك</span>
              </a>
            ) : (
              <img src={post.img} srcSet={imgSrcSet(post.img)} sizes="(max-width:640px) 100vw, 800px" alt={post.alt} loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />
            )}
            <div className="p-4 sm:p-7">
              <p className="text-sm font-semibold text-[var(--dim)]">{post.date}</p>
              <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold leading-snug text-[var(--text)]">{post.title}</h3>
              {post.body.map((para, i) => (
                <p key={i} className="mt-4 leading-loose text-[var(--text)]">{para}</p>
              ))}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}

function PublicSite() {
  const { lang, theme, toggleTheme, toggleLang } = usePrefs();
  const en = lang === "en";
  const L = (ar: string, enText: string) => (en ? enText : ar);
  const [menuOpen,setMenuOpen]=useState(false);
  const [portalOpen,setPortalOpen]=useState(()=>typeof window!=="undefined"&&window.location.hash==="#portal");
  const [heroCtaVisible,setHeroCtaVisible]=useState(true);
  const [blogOpen,setBlogOpen]=useState(false);
  const touchStart=useRef<{x:number;y:number;skip:boolean}|null>(null);
  const onTouchStart=(e:React.TouchEvent)=>{const t=e.touches[0];if(!t)return;const target=e.target as HTMLElement;touchStart.current={x:t.clientX,y:t.clientY,skip:Boolean(target.closest("input,textarea,select,[data-no-swipe]"))||(()=>{let el:HTMLElement|null=target;while(el){const st=getComputedStyle(el);if((st.overflowX==="auto"||st.overflowX==="scroll")&&el.scrollWidth>el.clientWidth+4)return true;el=el.parentElement;}return false;})()};};
  const onTouchEnd=(e:React.TouchEvent)=>{const start=touchStart.current;touchStart.current=null;if(!start||start.skip||blogOpen)return;const t=e.changedTouches[0];if(!t)return;const dx=t.clientX-start.x;const dy=t.clientY-start.y;if(dx<-70&&Math.abs(dy)<60)setBlogOpen(true);};
  const heroCtaRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=heroCtaRef.current;
    if(!el||typeof IntersectionObserver==="undefined"){setHeroCtaVisible(false);return;}
    const obs=new IntersectionObserver(([entry])=>setHeroCtaVisible(Boolean(entry?.isIntersecting)),{threshold:0.15});
    obs.observe(el);
    return ()=>obs.disconnect();
  },[]);
  const openPortal=()=>{setPortalOpen(true);try{history.replaceState(null,"","#portal");}catch{}};
  const closePortal=()=>{setPortalOpen(false);try{history.replaceState(null,"",window.location.pathname+window.location.search);}catch{}};
  const openDonate=()=>{window.setTimeout(()=>document.getElementById("athar")?.scrollIntoView({behavior:"smooth",block:"start"}),60);};
  const [eventFilter, setEventFilter] = useState<string>("all");
  const [selectedEvent,setSelectedEvent]=useState<Row|null>(null);

  const [data, setData] = useState<Row>(STATIC_PUBLIC_HOME as Row);
  useEffect(()=>{fetchPublicHome().then(d=>setData(d as Row)).catch(()=>{});},[]);
  useEffect(()=>{
    const events=(data?.upcomingEvents??[]).filter((e:Row)=>e?.title&&e?.date&&PUBLIC_EVENT_KINDS.includes(e.kind));
    let el=document.getElementById("qwafel-events-schema") as HTMLScriptElement|null;
    if(!events.length){el?.remove();return;}
    if(!el){el=document.createElement("script");el.id="qwafel-events-schema";el.type="application/ld+json";document.head.appendChild(el);}
    el.textContent=JSON.stringify({"@context":"https://schema.org","@type":"ItemList","itemListElement":events.map((e:Row,i:number)=>({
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
  const upcoming = (data?.upcomingEvents ?? []).filter((e: Row) => PUBLIC_EVENT_KINDS.includes(e.kind));
  const nextEvent = upcoming[0];
  const eventKinds = [...new Set(upcoming.map((e:Row) => e.kind))];
  const visibleEvents =
    eventFilter === "all"
      ? upcoming
      : upcoming.filter((e:Row) => e.kind === eventFilter);
  const committees = COMMITTEES.filter((c) => c !== "أخرى");


  return (
    <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {blogOpen&&<BlogOverlay onClose={()=>setBlogOpen(false)} />}
      {/* الهيدر */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)]/60 bg-[var(--surface)]/94 pt-safe backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-3 sm:px-4 py-2.5">
          <a href="#home" aria-label={L("الرئيسية","Home")}>
            <Brand />
          </a>
          <nav aria-label={L("أقسام الموقع","Site sections")} className="hidden items-center gap-0.5 xl:flex">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={l.href==="#portal"?(e)=>{e.preventDefault();openPortal();}:undefined}
                className="whitespace-nowrap rounded-full px-3 py-2 text-sm text-[var(--dim)] transition hover:bg-[var(--brand-50)] hover:text-[var(--accent)]"
              >
                {en ? ({"#about":"About","#events":"Events","#athar":"Donate","#portal":"Volunteer Portal","#branch":"Branch & Contact"} as Record<string,string>)[l.href] ?? l.label : l.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <PrefToggles className="hidden sm:flex" />
            <button type="button" aria-label={L("قائمة أقسام الموقع","Site menu")} aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-[var(--border)] px-3 text-lg font-bold text-[var(--accent)] xl:hidden">{menuOpen?"×":"☰"}</button>
            <a
              href="#portal" onClick={(e)=>{e.preventDefault();openPortal();}}
              className="hidden min-h-10 items-center rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--brand-50)] sm:inline-flex"
            >
              {L("دخول","Log in")}
            </a>
            <span aria-hidden={heroCtaVisible} className={`flex items-center gap-2 overflow-hidden transition-all duration-300 ${heroCtaVisible?"pointer-events-none max-w-0 -translate-y-1 opacity-0 sm:max-w-[220px]":"max-w-[220px] translate-y-0 opacity-100"}`}>
              <a
                href="#athar" tabIndex={heroCtaVisible?-1:undefined}
                onClick={(e)=>{e.preventDefault();openDonate();}}
                aria-label={L("تبرع","Donate")}
                data-magnetic
                className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--teal)] px-3 py-1.5 text-[13px] font-semibold text-[var(--teal-dark)] transition hover:bg-[var(--teal-soft)] sm:px-4 sm:text-sm"
              >
                <span className="qw-liquid-heart"><Icon d={ICONS.heart} /></span>
                <span className="hidden sm:inline">{L("تبرع","Donate")}</span>
              </a>
              <a
                href="#portal" tabIndex={heroCtaVisible?-1:undefined} onClick={(e)=>{e.preventDefault();openPortal();}}
                className={`${btnPrimary} !min-h-10 whitespace-nowrap !px-3 !py-1.5 text-[13px] sm:!px-4 sm:text-sm`}
              >
                {L("تطوع","Volunteer")}
              </a>
            </span>
          </div>
        </div>
        {menuOpen&&<nav aria-label={L("قائمة الموبايل","Mobile menu")} className="qw-origin-menu border-t border-[var(--border)]/60 px-4 py-2 xl:hidden">
          {NAV_LINKS.map(l=><a key={l.href} href={l.href} onClick={(e)=>{setMenuOpen(false);if(l.href==="#portal"){e.preventDefault();openPortal();}}} className="block rounded-xl px-3 py-2.5 font-semibold text-[var(--text)] hover:bg-[var(--brand-50)]">{en ? ({"#about":"About","#events":"Events","#athar":"Donate","#portal":"Volunteer Portal","#branch":"Branch & Contact"} as Record<string,string>)[l.href] ?? l.label : l.label}</a>)}
          <button type="button" onClick={()=>{setMenuOpen(false);setBlogOpen(true);}} className="block w-full rounded-xl px-3 py-2.5 text-start font-semibold text-[var(--text)] hover:bg-[var(--brand-50)]">{L("حكايات القوافل","Convoy Stories")}</button>
          <a href="#privacy" onClick={()=>setMenuOpen(false)} className="block rounded-xl px-3 py-2.5 font-semibold text-[var(--text)] hover:bg-[var(--brand-50)]">{L("سياسة الخصوصية","Privacy Policy")}</a>
          <div className="flex gap-2 px-3 py-2.5">
            <button type="button" onClick={toggleTheme} aria-pressed={theme==="dark"} aria-label={en?(theme==="dark"?"Switch to light mode":"Switch to dark mode"):(theme==="dark"?"الوضع النهاري":"الوضع الليلي")} title={en?(theme==="dark"?"Light mode":"Dark mode"):(theme==="dark"?"الوضع النهاري":"الوضع الليلي")} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-[var(--border)] px-3 text-xl"><Icon d={theme==="dark"?ICONS.sun:ICONS.moon} size={20} /></button>
            <button type="button" onClick={toggleLang} aria-label={en?"التبديل إلى العربية":"Switch to English"} title={en?"العربية":"English"} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-[var(--border)] px-3 text-[var(--accent)]"><TranslateIcon className="h-6 w-6"/></button>
          </div>
        </nav>}
      </header>

      {/* الهيرو: سلايدر صور القوافل */}
      <section id="home" className="relative scroll-mt-20 overflow-hidden bg-[#012a55] text-white">
        <HeroSlider />
        <div className="relative z-[5] mx-auto flex min-h-[360px] w-full max-w-6xl flex-col justify-center px-3 sm:px-4 pb-12 pt-8 sm:min-h-[400px] sm:pb-10">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/30 bg-white/12 px-3.5 py-1 text-sm font-semibold text-white backdrop-blur">
            <Icon d={ICONS.heart} />
            {L("قوافل طبية رسالة فيصل","Resala Faisal Medical Convoys")}
          </span>
          <h1 className="mt-4 max-w-2xl font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.3] sm:text-5xl">
            {L("مستشفى متنقلة ليوم واحد في قلب القرى","A one-day mobile hospital in the heart of villages")}
          </h1>
          <p className="mt-3.5 max-w-xl text-lg leading-relaxed text-white">
            {L("كشف وتحاليل وعلاج مجانًا لأهالينا في القرى المحتاجة، بعيادات ومعمل وصيدلية وتوعية ومتطوعين من كل التخصصات.","Free examinations, lab tests and treatment for people in underserved villages — clinics, a lab, a pharmacy, health awareness, and volunteers from every specialty.")}
          </p>
          <div ref={heroCtaRef} className="mt-7 flex flex-wrap gap-3">
            <a
              href="#portal" onClick={(e)=>{e.preventDefault();openPortal();}}
              data-magnetic
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 py-3 text-base font-bold text-[#013a75] transition hover:bg-white/90"
            >
              {L("تطوع معانا","Volunteer with us")}
              <Icon d={ICONS.arrow} />
            </a>
            <a
              href={donateHref}
              target="_blank"
              rel="noreferrer"
              data-magnetic
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-7 py-3 text-base font-semibold text-white backdrop-blur transition hover:bg-white/10"
            >
              <span className="qw-liquid-heart"><Icon d={ICONS.heart} /></span>
              {L("تبرع","Donate")}
            </a>
            <a
              href="#portal" onClick={(e)=>{e.preventDefault();openPortal();}}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-6 py-3 text-base font-semibold text-white backdrop-blur transition hover:bg-white/10"
            >
              {L("دخول المتطوعين","Volunteer log in")}
            </a>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl bg-black/40 px-4 py-2.5 text-sm font-semibold backdrop-blur w-fit max-w-full">
            <span>{committees.length} {L("لجنة متخصصة","specialized committees")}</span>
            <span aria-hidden="true" className="text-white/50">·</span>
            <span>{L("كشف وعلاج مجاني","Free examination & treatment")}</span>
            {nextEvent && (<>
              <span aria-hidden="true" className="text-white/50">·</span>
              <a href="#events" className="text-white underline-offset-4 hover:underline">
                {L("الجاية:","Next:")} {nextEvent.title} · {en?formatDateRangeEn(nextEvent.date,nextEvent.end_date):formatDateRangeAr(nextEvent.date,nextEvent.end_date)}
              </a>
              {(()=>{const days=Math.ceil((new Date(`${nextEvent.date}T00:00:00`).getTime()-new Date(new Date().toDateString()).getTime())/86400000);return days>0?<span className="rounded-full bg-[var(--teal)] px-2.5 py-0.5 text-[13px] font-bold text-white">{en?`${days} ${days===1?"day":"days"} left`:`فاضل ${days} ${days===1?"يوم":"يومًا"}`}</span>:days===0?<span className="rounded-full bg-[var(--teal)] px-2.5 py-0.5 text-[13px] font-bold text-white">{L("النهاردة","Today")}</span>:null;})()}
            </>)}
          </div>
        </div>
      </section>

      {/* عن القوافل الطبية */}
      <section id="about" className="scroll-mt-20 bg-[var(--surface)] py-9 lg:py-11">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-3 sm:px-4 lg:grid-cols-2">
          <div className="relative">
            <img
              src={aboutConvoy}
              srcSet={imgSrcSet(aboutConvoy)}
              sizes="(max-width:1024px) 100vw, 600px"
              alt="أهالي القرية متجمعين في انتظار الكشف في قافلة طبية"
              loading="lazy"
              decoding="async"
              width="1200"
              height="900"
              className="aspect-[4/3] w-full rounded-[18px] object-cover shadow-[0_22px_48px_-26px_rgba(1,42,85,0.5)]"
            />
            <p className="absolute bottom-4 right-4 rounded-full bg-[#013a75]/90 px-4 py-1.5 text-sm font-bold text-white">
              {L("كشف وتحاليل وعلاج… مجانًا","Examinations, tests & treatment… free")}
            </p>
          </div>
          <div>
            <SectionHeading
              title={L("عن القوافل الطبية","About the Medical Convoys")}
              sub={L("القافلة الطبية مستشفى متنقلة طبية متكاملة بتتنقل للقرية ليوم واحد: بنساعد الناس اللي في القرى الضعيفة اللي مفيهاش خدمات طبية، وبنقدم لهم كشف في عيادات تخصصات مختلفة، ومعمل تحاليل، وصيدلية بتصرف العلاج، وفرق توعية وتنظيم بتستقبل الأهالي من أول اليوم لآخره.","A medical convoy is a complete mobile hospital that travels to a village for one day: we serve people in underserved villages with little access to medical care, offering specialist clinics, a laboratory, a pharmacy that dispenses treatment, and awareness and organization teams who welcome residents from start to finish.")}
            />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                {
                  t: L("عيادات ودكاترة","Clinics & doctors"),
                  s: L("كشف في تخصصات مختلفة، منها الأسنان والأطفال والباطنة.","Examinations across specialties, including dentistry, pediatrics and internal medicine."),
                },
                {
                  t: L("معمل وصيدلية","Lab & pharmacy"),
                  s: L("تحاليل بتتعمل في نفس اليوم، والعلاج بيتصرف بعد الكشف.","Tests done the same day, and treatment dispensed after the examination."),
                },
                {
                  t: L("توعية وفحص مبدئي","Awareness & screening"),
                  s: L("قياسات وفحص مبدئي ورسائل صحية للأهالي والأطفال.","Vital-sign checks, initial screening and health messages for residents and children."),
                },
                {
                  t: L("كامبات للأماكن البعيدة","Camps for remote areas"),
                  s: L("قافلة اليوم الواحد للمحافظات القريبة، والكامب تلات أيام للأماكن البعيدة.","One-day convoys for nearby governorates, and three-day camps for remote areas."),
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

      {/* الفعاليات: القوافل الجاية */}
      <section id="events" className="scroll-mt-20 bg-[var(--surface)] py-9 lg:py-11">
        <div className="mx-auto w-full max-w-6xl px-3 sm:px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              title={L("الفعاليات والقوافل الجاية","Upcoming Events & Convoys")}
              sub={L("دي القوافل والفعاليات المعلنة دلوقتي من إدارة الفرع. التقديم من بوابة المتطوعين بعد اعتماد حسابك.","These are the convoys and events currently announced by the branch. Apply through the volunteer portal once your account is approved.")}
            />
            {data && upcoming.length > 0 && (
              <p className="text-sm font-semibold text-[var(--dim)]">
                {en?`We have ${arNum(upcoming.length)} upcoming events`:`عندنا ${arNum(upcoming.length)} فعاليات جاية`}
              </p>
            )}
          </div>

          {eventKinds.length > 1 && (
            <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={L("تصفية حسب النوع","Filter by type")}>
              {(["all", ...eventKinds] as string[]).map((k) => (
                <button type="button"
                  key={k}
                  aria-pressed={eventFilter === k}
                  onClick={() => setEventFilter(k)}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    eventFilter === k
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:border-[var(--brand-500)] hover:text-[var(--accent)]"
                  }`}
                >
                  {k === "all" ? L("الكل","All") : kindLabel(k, en)}
                </button>
              ))}
            </div>
          )}

          {visibleEvents.length === 0 ? (
            <div className={`${cardCls} mt-7 text-center`}>
              <p className="font-[family-name:var(--font-display)] text-xl font-bold">
                {L("مفيش قوافل معلنة دلوقتي","No convoys announced right now")}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--dim)]">
                {L("القوافل بتتعلن أول ما تتحدد القرية والميعاد. سجّل كمتطوع وادخل البوابة، وأول ما تنزل قافلة هتلاقيها هنا وتقدر تقدم عليها.","Convoys are announced once the village and date are set. Register as a volunteer and join the portal — when a convoy is posted, you will find it here and can apply.")}
              </p>
              <a
                href="#portal" onClick={(e)=>{e.preventDefault();openPortal();}}
                className={`${btnPrimary} mt-4`}
              >
                {L("سجّل كمتطوع","Register as a volunteer")}
              </a>
            </div>
          ) : (
            selectedEvent ? <div className="mt-7"><EventDetails event={selectedEvent} onBack={()=>setSelectedEvent(null)} actions={<a href="#portal" onClick={(e)=>{e.preventDefault();openPortal();}} className={btnPrimary}>{L("قدّم من البوابة","Apply via the portal")}</a>}/></div> :
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEvents.map((e:Row) => (
                <PublicEventCard key={e.id} event={e as never} onApply={openPortal} onOpen={()=>{setSelectedEvent(e);window.scrollTo({top:0,behavior:"smooth"});}} />
              ))}
            </div>
          )}
        </div>
      </section>


      {/* التبرع: حملة أثر نرى تمت الحمد لله */}
      <section id="athar" className="scroll-mt-20 bg-[var(--surface)] py-6 lg:py-8">
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-3 sm:px-4">
          <div className={`${cardCls} !p-4 sm:!p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">{L("حملة أثر نرى","Athar Nara Campaign")}</h2>
              <span className="rounded-full bg-[var(--teal)] px-2.5 py-0.5 text-[13px] font-bold text-white">{L("تمت الحمد لله ✓","Completed, thank God ✓")}</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              {L("حملة عمليات العيون اتقفلت وتمت الحمد لله. شكرًا لكل من ساهم وشارك.","The eye-surgery campaign is now complete, thank God. Thank you to everyone who contributed.")}
            </p>
          </div>
        </div>
      </section>

      {/* الفرع + تواصل معنا */}
      <section id="branch" className="scroll-mt-20 bg-[var(--surface)] py-9 lg:py-11">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-3 sm:px-4 lg:grid-cols-2">
          <div>
            <SectionHeading
              title={L("الفرع","The Branch")}
              sub={L("فرع فيصل هو نقطة تجمعنا وانطلاق قوافلنا. بنتجمع فيه صباح يوم القافلة ونرجع له بالليل.","The Faisal branch is our meeting and departure point. We gather there on convoy mornings and return at night.")}
            />
            <div className="mt-6 grid gap-3">
              <div className="flex items-start gap-3 rounded-[18px] border border-[var(--border)]/70 bg-[var(--brand-50)]/60 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[var(--surface)] text-[var(--brand-700)]">
                  <PinIcon />
                </span>
                <div>
                  <h3 className="font-bold">{L("العنوان","Address")}</h3>
                  <p className="text-sm leading-relaxed text-[var(--dim)]">
                    {L("جمعية رسالة — فرع فيصل، شارع فيصل، الطوابق، قدام بنزينة غازتك.","Resala Charity — Faisal Branch, Faisal Street, El Tawabek, in front of Ghaztek petrol station.")}
                  </p>
                  <a
                    href={BRANCH_MAP_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand-700)]"
                  >
                    {L("افتح الخريطة","Open map")}
                    <Icon d={ICONS.arrow} />
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div id="contact" className="scroll-mt-24">
            <SectionHeading
              title={L("تواصل معنا","Contact Us")}
              sub={L("للتطوع أو التبرع أو رعاية قافلة، كلّمنا على أي وسيلة من دول.","For volunteering, donations or sponsoring a convoy, reach us through any of these channels.")}
            />
            <div className="mt-4 grid gap-2 text-sm">
              {[
                { label: L("واتساب الفرع","Branch WhatsApp"), value: "01125437834", href: `https://wa.me/${WHATSAPP_NUMBER}` },
                { label: L("الخط الساخن لجمعية رسالة","Resala hotline"), value: "19450", href: "tel:19450" },
                { label: L("إيميل الموارد البشرية (HR)","HR email"), value: "hr.quafeltebyfaisal@gmail.com", href: "mailto:hr.quafeltebyfaisal@gmail.com" },
              ].map((row) => (
                <a
                  key={row.label}
                  href={row.href}
                  {...(row.href.startsWith("https://") ? { target: "_blank", rel: "noreferrer" } : {})}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-[14px] border border-[var(--border)]/70 bg-[var(--surface)] px-3.5 py-2.5 transition hover:border-[var(--brand-500)]/50"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="text-[var(--brand-700)]"><Icon d={ICONS.phone} /></span>
                    {row.label}
                  </span>
                  <span dir="ltr" className="break-all font-bold text-[var(--brand-700)]">{row.value}</span>
                </a>
              ))}
              <div className="flex items-center gap-2.5 pt-1.5">
                <a href={FACEBOOK_PAGE} target="_blank" rel="noreferrer" aria-label={L("صفحتنا على فيسبوك","Our Facebook page")} title={L("فيسبوك","Facebook")} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1877f2] text-white transition hover:brightness-110">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z"/></svg>
                </a>
                <a href={INSTAGRAM_PAGE} target="_blank" rel="noreferrer" aria-label={L("حسابنا على إنستجرام","Our Instagram account")} title={L("إنستجرام","Instagram")} className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white transition hover:brightness-110">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>
                </a>
                <span aria-disabled="true" aria-label={L("يوتيوب — قريبًا","YouTube — coming soon")} title={L("يوتيوب — قريبًا","YouTube — coming soon")} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ff0000]/35 text-white/80">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12z"/></svg>
                </span>
                <span aria-disabled="true" aria-label={L("تيك توك — قريبًا","TikTok — coming soon")} title={L("تيك توك — قريبًا","TikTok — coming soon")} className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35 text-white/80">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.5 0-2.9-.5-3.9-1.3v6.6c0 3.4-2.4 5.8-5.6 5.8A5.5 5.5 0 0 1 5.5 15c0-3.2 2.6-5.7 6-5.5v3.1c-1.6-.3-3 .8-3 2.4 0 1.4 1.1 2.5 2.5 2.5 1.5 0 2.6-1.1 2.6-2.9V3h3z"/></svg>
                </span>
                <span className="text-xs text-[var(--dim)]">{L("يوتيوب وتيك توك قريبًا","YouTube & TikTok coming soon")}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* بوابة المتطوعين: دخول بالاسم أو الرقم أو الإيميل + الباسورد / تسجيل 3 خطوات */}
      {portalOpen&&(
      <div id="portal" role="dialog" dir={en?"ltr":"rtl"} lang={en?"en":"ar"} aria-label={L("بوابة المتطوعين","Volunteer Portal")} className="fixed inset-0 z-40 overflow-y-auto bg-[var(--bg,#f4f7fb)]">
        <div className="mx-auto w-full max-w-2xl px-3 sm:px-4 py-6 pb-28">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--accent-deep)] dark:text-[var(--text)]">{L("بوابة المتطوعين","Volunteer Portal")}</h2>
            <button type="button" onClick={closePortal} className="inline-flex min-h-10 items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm font-bold text-[var(--accent)]">{L("✕ رجوع للرئيسية","✕ Back to home")}</button>
          </div>
          <div className="grid overflow-hidden rounded-[18px] border border-[var(--border)]/70 shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]">
            <div className="bg-[var(--surface)] p-6 sm:p-8">
              <PortalAccess />
            </div>
          </div>
        </div>
      </div>)}


      <section id="faq" className="mx-auto w-full max-w-6xl scroll-mt-20 px-3 sm:px-4 py-6">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">{L("أسئلة شائعة","Frequently Asked Questions")}</h2>
        <div className="mt-3 grid gap-2">
          {[
            { q: L("إزاي أتطوع مع قوافل طبية رسالة فيصل؟","How do I volunteer with Resala Faisal Medical Convoys?"), a: L("سجّل بياناتك من الموقع واختار لجنتك، وبعدين احضر الانترفيو الإلزامي للمتطوعين الجدد قبل ما تقدم على القوافل والكامبات.","Register on the website and choose your committee, then attend the mandatory new-volunteer interview before applying for convoys and camps.") },
            { q: L("الانترفيو إمتى؟","When is the interview?"), a: L("الانترفيو آخر سبت من كل شهر، والجمعة 22 يناير 2027 استثناء من 1 لـ5 مساءً في فرع فيصل، ومفيش انترفيو 30 يناير 2027، واللي بعده السبت 27 فبراير 2027.","The interview is on the last Saturday of each month. Friday 22 January 2027 is an exception, from 1 to 5 pm at the Faisal branch; there is no interview on 30 January 2027, and the next one is Saturday 27 February 2027.") },
            { q: L("كام لجنة في قوافل فيصل؟","How many committees are there?"), a: L("عندنا 14 لجنة، منها التنظيم والعيادات والمعمل والصيدلية والدكاترة والأسنان والتوعية والفحص المبدئي والميديا.","We have 14 committees, including Organization, Clinics, Lab, Pharmacy, Doctors, Dentistry, Awareness & Screening, and Media.") },
          ].map((f) => (
            <details key={f.q} className="rounded-[14px] border border-[var(--border)]/70 bg-[var(--surface)] px-4 py-3">
              <summary className="cursor-pointer font-bold">{f.q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="privacy" className="mx-auto w-full max-w-6xl scroll-mt-20 px-3 sm:px-4 py-6">
        <details className="group rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] px-4 py-4 sm:px-5">
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-2 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="block text-lg font-extrabold text-[var(--text)]">{L("سياسة الخصوصية","Privacy Policy")}</span>
              <span className="mt-0.5 block text-sm text-[var(--dim)]">{L("بياناتك لتشغيل بوابة المتطوعين وتنظيم القوافل بس · آخر تحديث: 28 ديسمبر 2026","Your data is used only to run the volunteer portal and organize convoys · Last updated: 28 December 2026")}</span>
            </span>
            <span className="inline-flex min-h-10 items-center rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-bold text-white">
              <span className="group-open:hidden">{L("اقرأ سياسة الخصوصية","Read the privacy policy")}</span>
              <span className="hidden group-open:inline">{L("اقفل السياسة","Close")}</span>
            </span>
          </summary>
          <div className="mt-4 grid gap-3 text-sm leading-relaxed text-[var(--dim)] sm:grid-cols-2">
            <p className="rounded-[14px] border border-[var(--border)]/70 bg-[var(--brand-50)]/50 p-4"><strong className="text-[var(--text)]">{L("إيه اللي بنجمعه؟","What do we collect?")}</strong><br/>{L("بيانات التسجيل اللي بتكتبها، وصورة البطاقة والصورة الشخصية، وسجل تقديمك وحضورك في الفعاليات.","The registration details you enter, your ID and personal photos, and your event application and attendance record.")}</p>
            <p className="rounded-[14px] border border-[var(--border)]/70 bg-[var(--brand-50)]/50 p-4"><strong className="text-[var(--text)]">{L("مين بيشوفها؟","Who can see it?")}</strong><br/>{L("إدارة الفرع والكادر المسؤول بس. صورة البطاقة والصورة الشخصية والتقييم وملاحظات الإدارة مش بتظهر للمتطوعين التانيين ولا على الصفحة العامة.","Only branch management and responsible staff. Your ID photo, personal photo, rating and admin notes are never shown to other volunteers or on the public page.")}</p>
            <p className="rounded-[14px] border border-[var(--border)]/70 bg-[var(--brand-50)]/50 p-4"><strong className="text-[var(--text)]">{L("الباسورد والمسودة","Password & draft")}</strong><br/>{L("الباسورد بيتحفظ مشفر ومش بيظهر للإدارة. مسودة التسجيل بتتحفظ على جهازك بس (بما فيها الصور وموافقة اللايحة، ومن غير الباسورد)، وبتتمسح بعد التسجيل أو بعد 7 أيام.","Your password is stored encrypted and never shown to management. The registration draft is kept only on your device (including photos and rules approval, without your password) and is deleted after registration or after 7 days.")}</p>
            <p className="rounded-[14px] border border-[var(--border)]/70 bg-[var(--brand-50)]/50 p-4"><strong className="text-[var(--text)]">{L("سميع القوافل والإشعارات","Samee assistant & notifications")}</strong><br/>{L("ما تبعتش لسميع باسورد أو بيانات حساسة. إشعارات الموبايل اختيارية وتقدر تقفلها في أي وقت. لطلب تصحيح أو حذف بياناتك كلّم الموارد البشرية (HR) على hr.quafeltebyfaisal@gmail.com.","Never send Samee your password or sensitive data. Mobile notifications are optional and can be turned off anytime. To correct or delete your data, contact HR at hr.quafeltebyfaisal@gmail.com.")}</p>
          </div>
        </details>
      </section>

      {/* الفوتر */}
      <footer className="bg-[var(--accent-deep)] pt-5 pb-24 text-[13px] leading-relaxed text-white/72">
        <div className="mx-auto grid w-full max-w-6xl gap-2 px-3 sm:px-4 pb-safe">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Brand light />
            <nav aria-label={L("روابط الفوتر","Footer links")} className="flex flex-wrap gap-x-4 gap-y-1">
              <a href="#about" className="text-white/80 hover:text-white">{L("عن القوافل","About")}</a>
              <a href="#events" className="text-white/80 hover:text-white">{L("الفعاليات","Events")}</a>
              <a href="#branch" className="text-white/80 hover:text-white">{L("الفرع","Branch")}</a>
              <button type="button" onClick={()=>setBlogOpen(true)} className="text-white/80 hover:text-white">{L("حكايات القوافل","Convoy Stories")}</button>
              <a href="#privacy" className="text-white/80 hover:text-white">{L("سياسة الخصوصية","Privacy Policy")}</a>
              <a href={FACEBOOK_PAGE} target="_blank" rel="noreferrer" className="text-white/80 hover:text-white">{L("فيسبوك","Facebook")}</a>
              <span aria-disabled="true" className="text-white/45">{L("يوتيوب — قريبًا","YouTube — coming soon")}</span>
            </nav>
          </div>
          <p>
            {L("شارع فيصل، الطوابق — قدام بنزينة غازتك","Faisal Street, El Tawabek — in front of Ghaztek petrol station")}{" "}
            <a href={BRANCH_MAP_URL} target="_blank" rel="noreferrer" className="font-semibold text-white/90 underline underline-offset-4">{L("الخريطة","Map")}</a>
          </p>
          <p className="flex flex-wrap gap-x-2">
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" className="text-white/90">{L("واتساب","WhatsApp")} <span dir="ltr">01125437834</span></a>
            <span aria-hidden="true">·</span>
            <a href={INSTAGRAM_PAGE} target="_blank" rel="noreferrer" dir="ltr" className="text-white/90">@qawafel_tebyah_fa</a>
            <span aria-hidden="true">·</span>
            <a href="mailto:hr.quafeltebyfaisal@gmail.com" dir="ltr" className="break-all text-white/90">hr.quafeltebyfaisal@gmail.com</a>
            <span aria-hidden="true">·</span>
            <span>{L("الخط الساخن","Hotline")} <a href="tel:19450" dir="ltr" className="text-white/90">19450</a></span>
          </p>
          <p className="text-white/55">{L("قوافل طبية رسالة فيصل — كشف وتحاليل وعلاج مجانًا لأهالينا في القرى.","Resala Faisal Medical Convoys — free examinations, tests and treatment for village communities.")}</p>
          <p><PrefToggles className="flex" /></p>
          <p><PushToggle light /></p>
        </div>
      </footer>
    </div>
  );
}



const escHtml=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] as string));
function eventStatusLabel(st:string){return st==="approved"?tr("مقبول"):st==="rejected"?tr("مرفوض"):tr("قيد المراجعة");}

function ageFromBirthDate(v:unknown){const d=new Date(`${String(v||"")}T00:00:00`);if(!v||Number.isNaN(d.getTime()))return "";const now=new Date();let age=now.getFullYear()-d.getFullYear();if(now.getMonth()<d.getMonth()||(now.getMonth()===d.getMonth()&&now.getDate()<d.getDate()))age--;return age>=0&&age<130?age:"";}
const housingOf=(a:Row)=>[a.address,a.governorate].filter(Boolean).join(tr("، "));
const ratingLabel=(v:unknown)=>v===null||v===undefined||v===""?"—":trf("{0} / ٥", Number(v).toLocaleString("en-US"));
function AdminRating({value,onRate}:{value:number|null|undefined;onRate:(rating:number|null)=>void}){
 const current=Number(value)||0;
 return <span className="inline-flex items-center gap-1" aria-label={tr("تقييم المتطوع من 5")}>
  <strong className="text-sm">{tr("التقييم:")}</strong>
  {[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={trf("تقييم {0} من 5", n)} title={trf("{0} من 5", n)} onClick={()=>onRate(n)} className={`text-2xl leading-none ${n<=current?"text-amber-500":"text-[var(--dim)]"}`}>★</button>)}
  <span className="text-sm font-bold">{ratingLabel(value)}</span>
  {current>0&&<button type="button" className="text-xs font-bold text-[var(--accent)] underline" onClick={()=>onRate(null)}>{tr("مسح")}</button>}
 </span>;
}
const attendanceLabel=(a:Row)=>a.attendance==="present"?tr("جه"):a.attendance==="absent"?tr("ما جاش"):tr("لسه ما اتسجلش");
const penaltyText=(a:Row)=>a.volunteer_status==="suspended"||a.status==="suspended"?tr("الحساب موقوف بسبب تكرار الغياب"):(a.ban_events_remaining||0)>0?trf("محظور فعاليتين (متبقي {0})", a.ban_events_remaining):tr("لا يوجد حظر أو إيقاف");
function downloadEventExcel(event:Row,applicants:Row[]){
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
function downloadEventPdf(event:Row,applicants?:Row[]){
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

function downloadCertificate(event:Row,profile:Row){
 const when=formatDateRangeAr(event.date,event.end_date);
 const html=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>شهادة حضور ${escHtml(event.title)}</title><style>@page{size:A4 landscape;margin:14mm}body{font-family:Arial,Tahoma,sans-serif;color:#17212b}.cert{border:4px solid #013a75;border-radius:22px;padding:48px;text-align:center;background:#fbfdff}h1{color:#013a75;font-size:44px}.name{font-size:36px;font-weight:bold;color:#013a75}.event{font-size:28px;font-weight:bold}.small{color:#667}</style></head><body><div class="cert"><p style="color:#0aa58a;font-weight:bold">جمعية رسالة — فرع فيصل</p><h1>شهادة حضور</h1><p>تشهد قوافل طبية رسالة فيصل بأن</p><p class="name">${escHtml(profile.name)}</p><p>قد حضر/ت فعالية</p><p class="event">${escHtml(event.title)}</p><p>بتاريخ ${escHtml(when)}${event.location?` في ${escHtml(event.location)}`:''}</p><p>شكرًا لمشاركتك وتطوعك معانا.</p><p class="small">تصميم مبدئي قابل للتعديل باتفاق الإدارة.</p></div><script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></body></html>`;
 const w=window.open("","_blank");if(!w){alert("المتصفح منع نافذة الشهادة. اسمح بالنوافذ المنبثقة.");return;}
 w.document.open();w.document.write(html);w.document.close();
}
const emailStatusLabel=(m:Row|null)=>!m?tr("لسه ما اتجهزش"):m.status==="sent"?tr("اتبعت"):m.status==="not_configured"?tr("مستني تفعيل خدمة الإيميل"):m.status==="failed"?tr("فشل الإرسال وهيتحاول تاني"):tr("في قائمة الإرسال");

const BRANCH_RULES=[
 tr("الالتزام باللبس والتيشيرت، ولو فيه فيست يلتزم بيه"),
 tr("اللي يسجل في قافلة وما يطلعهاش بدون عذر يتحظر قافلتين"),
 tr("التدخين ممنوع بأي شكل"),
 tr("المحافظة على الماتيريال والأجهزة"),
 tr("التعاون مع كل اللجان والرفق بالمستفيدين وعدم تصويرهم بوشهم"),
 tr("التسلسل الإداري: ليدر اللجنة ثم إتش آر ثم نائب الفرع، ونفس التدرج في القافلة"),
 tr("الصيدلية والمعمل والعيادات: الالتزام بجرد اللجنة"),
 tr("الالتزام الكامل بالآداب العامة والأخلاق والسلوكيات الإيجابية في الفعاليات"),
 tr("الحفاظ على روح الاحترام والتعاون بين المتطوعين والمتطوعات"),
 tr("الحفاظ على روح الفريق والمبادرة والمشاركة الإيجابية في كل الأنشطة"),
 tr("يمنع التعامل الفردي مع المواقف التنظيمية خارج إطار المسؤولين"),
 tr("الاختلاط ممنوع"),
 tr("اللبس يكون مناسب"),
];
function eventConditions(kind:string):string[]{
 if(kind==="camp")return [tr("حضور ورشة الكامب إجباري"),tr("حضور الميتنج اللي قبل الكامب بليلة أو ليلتين"),tr("حضور انترفيو اللجان قبل الكامب")];
 if(kind==="convoy")return [tr("الحضور في ميعاد التجمع بالظبط"),tr("الالتزام بتعليمات ليدر لجنتك طول اليوم"),tr("اللي يسجل وما يطلعش بدون عذر يتحظر قافلتين")];
 return [];
}
function RulesChecklist({title,rules,checked,onToggle}:{title:string;rules:string[];checked:boolean[];onToggle:(i:number,v:boolean)=>void}){
 return <div className="rounded-2xl border border-[var(--border)] p-4">
  <h4 className="font-[family-name:var(--font-display)] text-lg font-bold">{tr(title)}</h4>
  <p className="mt-1 text-sm text-[var(--dim)]">{tr("اقرا كل قانون ودوس المربع اللي جنبه تأكيد إنك قريته، ولازم تأكد عليهم كلهم عشان تكمل.")}</p>
  <div className="mt-3 grid gap-2">
   {rules.map((r,i)=><label key={i} className="flex cursor-pointer items-start gap-3 rounded-xl bg-[var(--surface-alt)] p-3 text-sm font-semibold leading-relaxed">
    <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" checked={!!checked[i]} onChange={e=>onToggle(i,e.currentTarget.checked)} />
    <span>{i+1}. {tr(r)}</span>
   </label>)}
  </div>
 </div>;
}

function EventDetails({event,onBack,actions,applicants,applicantActions,attendanceActions}:{event:Row;onBack:()=>void;actions?:ReactNode;applicants?:Row[];applicantActions?:(a:Row)=>ReactNode;attendanceActions?:(a:Row,started:boolean)=>ReactNode}){
 const { lang } = usePrefs(); const en = lang === "en";
 const rows=([
  [en?"Type":tr("النوع"),kindLabel(event.kind,en)],
  [en?"Date":tr("التاريخ"),en?formatDateRangeEn(event.date,event.end_date):dateRangeLabel(event.date,event.end_date)],
  [en?"Time":tr("الوقت"),event.time],[en?"Location":tr("المكان"),event.location],
  [tr("العدد المطلوب"),event.capacity],[tr("المقبولون"),event.approvedCount],[tr("قيد المراجعة"),event.pendingCount],
  [tr("حالة تقديمي"),event.myStatus?eventStatusLabel(event.myStatus):""],
  [tr("تاريخ الإنشاء"),event.created_at],
 ] as [string,unknown][]).filter(([,v])=>v!==undefined&&v!==null&&v!=="");
 return <section aria-label={trf("تفاصيل {0}", event.title)} className="grid gap-4">
  <div className="flex flex-wrap gap-2">
   <button type="button" className={btnGhost} onClick={onBack}>{en?"← Back to events":tr("← رجوع للفعاليات")}</button>
   {applicants
    ?<button type="button" className={btnPrimary} onClick={()=>downloadEventExcel(event,applicants)}><Icon d={ICONS.download}/>{tr("تنزيل Excel")}</button>
    :<button type="button" className={btnPrimary} onClick={()=>downloadEventPdf(event)}><Icon d={ICONS.download}/>{tr("تنزيل PDF")}</button>}
   {actions}
  </div>
  <article className="overflow-hidden rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]">
   <div className="hero-brand p-6 text-white sm:p-8">
    <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold">{kindLabel(event.kind,en)}</span>
    <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold sm:text-4xl">{event.title}</h2>
    <p className="mt-2 text-white/85">{en?formatDateRangeEn(event.date,event.end_date):dateRangeLabel(event.date,event.end_date)}{event.time?` · ${event.time}`:""}{event.location?` · ${event.location}`:""}</p>
   </div>
   <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-7">
    {rows.map(([k,v])=><div key={k} className="rounded-2xl bg-[var(--surface-alt)] p-4"><strong className="block text-[var(--accent)]">{tr(k)}</strong><span>{tr(v)}</span></div>)}
    {event.description&&<div className="rounded-2xl bg-[var(--surface-alt)] p-4 sm:col-span-2"><strong className="block text-[var(--accent)]">{en?"Description":tr("الوصف")}</strong><p className="whitespace-pre-wrap leading-relaxed">{event.description}</p></div>}
   </div>
  </article>
  {applicants&&attendanceActions&&(()=>{const approved=applicants.filter((a:Row)=>a.status==="approved");const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());const started=today>=event.date;const present=approved.filter((a:Row)=>a.attendance==="present").length;const absent=approved.filter((a:Row)=>a.attendance==="absent").length;return <article className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-4 sm:p-7">
   <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">{tr("حضور الفعالية")}</h3>
   <p className="mt-1 text-sm font-semibold text-[var(--dim)]">{trf("المقبولون: {0} · جه: {1} · ما جاش: {2} · لسه: {3}", approved.length, present, absent, approved.length-present-absent)}</p>
   <p className="mt-1 text-sm text-[var(--dim)]">{started?tr("علّم جنب كل متطوع مقبول جه ولا ما جاش. الغياب أول مرة بيحظر فعاليتين، وتكراره بيوقف الحساب تلقائيًا."):tr("قائمة الحضور هتتفعّل من يوم الفعالية. الغياب أول مرة بيحظر فعاليتين، وتكراره بيوقف الحساب تلقائيًا.")}</p>
   {approved.length===0?<p className="mt-3 text-sm text-[var(--dim)]">{tr("مفيش متقدمين مقبولين لسه.")}</p>:<div className="mt-4 grid gap-2">
    {approved.map((a:Row)=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm">
     <span><strong>{a.name}</strong> · {tr(a.committee)} · <span dir="ltr">{a.phone}</span><span className="block font-bold">{a.attendance==="present"?tr("✓ جه"):a.attendance==="absent"?tr("✕ ما جاش"):tr("لسه ما اتسجلش")} · {trf("مرات الغياب: {0}", a.absence_count??0)} · {penaltyText(a)}</span></span>
     <span className="flex flex-wrap gap-1">{attendanceActions(a,started)}</span>
    </div>)}
   </div>}
  </article>;})()}
  {applicants&&<article className="rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-4 sm:p-7">
   <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">{trf("المتقدمون ({0})", applicants.length)}</h3>
   {applicants.length===0?<p className="mt-2 text-sm text-[var(--dim)]">{tr("مفيش متقدمين لسه.")}</p>:<div className="mt-4 grid gap-2">
    {applicants.map((a:Row)=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm">
     <span><strong>{a.name}</strong> · {tr(a.committee)} · <span dir="ltr">{a.phone}</span> · {eventStatusLabel(a.status)} · {trf("الحضور: {0} · المشاركات: {1} · التقييم: {2} · الغياب: {3}", attendanceLabel(a), a.participation_count??0, ratingLabel(a.rating), a.absence_count??0)} · {penaltyText(a)}{a.event_role?<span className="block font-bold">🛡️ {a.event_role==="event_leader"?tr("ليدر الإيفنت"):a.event_role==="committee_leader"?trf("ليدر {0} في الإيفنت", a.event_committee||""):trf("نائب {0} في الإيفنت", a.event_committee||"")}</span>:null}<span className="block">إيميل الموافقة: {emailStatusLabel(a.approval_email)} · إيميل الشهادة: {emailStatusLabel(a.certificate_email)}</span></span>
     {applicantActions&&<span className="flex gap-1">{applicantActions(a)}</span>}
    </div>)}
   </div>}
  </article>}
 </section>;
}


function PublicEventCard({ event,onOpen,onApply }: { event: PublicEvent;onOpen?:()=>void;onApply?:()=>void }) {
  const { lang } = usePrefs(); const en = lang === "en";
  const full = event.capacity != null && event.approvedCount != null && event.approvedCount >= event.capacity;
  return (
    <article data-tilt role="button" tabIndex={0} onClick={onOpen} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onOpen?.();}}} className="flex cursor-pointer flex-col rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-4 shadow-[0_1px_2px_rgba(1,42,85,0.06)] transition hover:-translate-y-0.5 hover:border-[var(--brand-500)]/50 hover:shadow-[0_14px_34px_-20px_rgba(1,42,85,0.35)]">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`${chipCls} bg-[var(--brand-50)] text-[var(--brand-700)]`}>
          {kindLabel(event.kind, en)}
        </span>
        {full && (
          <span className={`${chipCls} bg-[#fbf4de] text-[#8a6d10] dark:bg-[var(--surface-alt)] dark:text-[var(--amber)]`}>
            {en ? "Fully booked" : tr("الأماكن اكتملت")}
          </span>
        )}
      </div>
      <h3 className="mt-2 font-[family-name:var(--font-display)] text-lg font-bold leading-snug">
        {event.title}
      </h3>
      <div className="mt-2 grid gap-1.5 text-sm text-[var(--dim)]">
        <p className="flex items-center gap-2">
          <span className="text-[var(--brand-700)]">
            <Icon d={ICONS.calendar} />
          </span>
          {en ? formatDateRangeEn(event.date,event.end_date) : dateRangeLabel(event.date,event.end_date)}
          {event.time && (
            <span className="flex items-center gap-1.5">
              <ClockIcon /> {event.time}
            </span>
          )}
        </p>
      </div>
      <div className="mt-auto flex items-center justify-end gap-3 pt-3">
        <a
          href="#portal"
          onClick={e=>{e.stopPropagation();if(onApply){e.preventDefault();onApply();}}}
          className={`${btnPrimary} !min-h-10 !px-4 !py-1.5 text-sm`}
        >
          {en ? "Apply via the portal" : tr("قدّم من البوابة")}
          <Icon d={ICONS.arrow} />
        </a>
      </div>
    </article>
  );
}


// ضغط قبل الرفع: تصغير المقاس الأول (أكبر توفير)، وبعدين جودة JPEG محسوبة.
// البطاقة ليها أرضية مقاس وجودة عشان النص يفضل مقروء، والشخصية تتضغط أكتر.
// إعادة الرسم على canvas بتشيل EXIF (ومنها الموقع) قبل ما الصورة تسيب المتصفح.
type PhotoKind="id"|"personal";
const PHOTO_PRESETS:Record<PhotoKind,{maxSide:number;minSide:number;quality:number;minQuality:number;targetChars:number}>={
 id:{maxSide:1400,minSide:1000,quality:.82,minQuality:.68,targetChars:180000},
 personal:{maxSide:640,minSide:480,quality:.8,minQuality:.6,targetChars:90000},
};
async function compressPhoto(file:File,kind:PhotoKind):Promise<string>{
 if(!file.type.startsWith("image/")||file.type==="image/svg+xml") throw new Error(tr("اختار صورة صحيحة."));
 const preset=PHOTO_PRESETS[kind];
 const bitmap=await createImageBitmap(file,{imageOrientation:"from-image"}).catch(async()=>{
  const url=URL.createObjectURL(file); const img=new Image();
  try{await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url;});}
  finally{URL.revokeObjectURL(url);}
  return img;
 });
 const encode=(side:number,quality:number)=>{
  const scale=Math.min(1,side/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d"); if(!ctx) throw new Error(tr("المتصفح مش قادر يضغط الصورة."));
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(bitmap as CanvasImageSource,0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/jpeg",quality);
 };
 let out="";
 try{
  // جرّب الجودة من الأعلى للأرضية عند كل مقاس قبل ما تصغّر المقاس.
  for(let side=preset.maxSide;;side=Math.max(preset.minSide,Math.round(side*.9))){
   for(let q=preset.quality;q>=preset.minQuality-.001;q-=.04){
    out=encode(side,Math.max(preset.minQuality,q));
    if(out.length<=preset.targetChars) return out;
   }
   if(side<=preset.minSide) break;
  }
  // صورة صاخبة جدًا ولسه فوق حد السيرفر: كمّل نزول بالجودة/المقاس بدل رفع الأصلية.
  for(let side=preset.minSide,q=preset.minQuality;out.length>375000&&q>.45;){
   q-=.07; if(q<.55&&side>800) side=Math.round(side*.85);
   out=encode(side,Math.max(.45,q));
  }
 }finally{ if("close" in bitmap) (bitmap as ImageBitmap).close(); }
 if(out.length>380000) throw new Error(tr("الصورة لسه كبيرة بعد الضغط. جرّب صورة أصغر."));
 return out;
}



// مصدر أول زيارة بصورة عامة بس (فيسبوك/واتساب/...) لعدّادات مجهّلة، من غير أي بيانات شخصية.
function firstSource(): string {
  try {
    const saved = localStorage.getItem("qwafel-first-source");
    if (saved) return saved;
    const utm = (new URLSearchParams(location.search).get("utm_source") || "").toLowerCase();
    const ref = (document.referrer || "").toLowerCase();
    const src = utm.includes("facebook") || utm === "fb" || ref.includes("facebook.") ? "facebook"
      : utm.includes("whatsapp") || utm === "wa" || ref.includes("whatsapp") ? "whatsapp"
      : utm.includes("instagram") || utm === "ig" || ref.includes("instagram.") ? "instagram"
      : utm ? "other" : "direct";
    localStorage.setItem("qwafel-first-source", src);
    return src;
  } catch { return "direct"; }
}

const REG_DRAFT_KEY = "qwafel-register-draft";
type RegDraft = { fields: Record<string, string>; committee?: string; step?: number; savedAt: number; idPhoto?: string; personalPhoto?: string; rulesChecked?: boolean[] };
function loadRegDraft(): RegDraft | null {
  try {
    const raw = localStorage.getItem(REG_DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as RegDraft;
    if (!d?.fields || typeof d.fields !== "object" || Array.isArray(d.fields) || Date.now() - (d.savedAt || 0) > 7 * 24 * 60 * 60 * 1000) { localStorage.removeItem(REG_DRAFT_KEY); return null; }
    return d;
  } catch { return null; }
}

function CommitteesGuide() {
  const [open, setOpen] = useState(false);
  const list = COMMITTEES.filter((c) => c !== "أخرى");
  return (
    <div className="mt-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="w-full rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-bold text-[var(--accent)]">
        {open ? tr("اقفل دليل اللجان") : tr("عايز تعرف اللجان وأدوارها؟ دوس هنا")}
      </button>
      {open && (
        <div className="mt-4 grid gap-4">
          {list.map((c) => (
            <article key={c} className="overflow-hidden rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)]">
              <img src={COMMITTEE_IMAGES[c]} srcSet={imgSrcSet(COMMITTEE_IMAGES[c]!)} sizes="(max-width:640px) 100vw, 400px" alt={trf("لجنة {0} في القافلة الطبية", tr(committeeLabel(c)))} loading="lazy" decoding="async" width="1280" height="720" className="aspect-[16/9] w-full object-cover" />
              <div className="p-4">
                <h4 className="font-[family-name:var(--font-display)] text-lg font-bold">{trf("لجنة {0}", tr(committeeLabel(c)))}{FULL_COMMITTEES.includes(c)&&<span className="mr-2 rounded-full bg-red-100 px-2.5 py-0.5 align-middle text-xs font-bold text-red-700">{tr("مكتمل")}</span>}</h4>
                <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{tr(COMMITTEE_DESCRIPTIONS[c])}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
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
  const [regStep, setRegStep] = useState(() => Math.min(4, Math.max(1, draft?.step || 1)));
  const [rulesChecked, setRulesChecked] = useState<boolean[]>(() => BRANCH_RULES.map((_, i) => !!draft?.rulesChecked?.[i]));
  const [idPhoto,setIdPhoto]=useState(() => draft?.idPhoto || ""); const [personalPhoto,setPersonalPhoto]=useState(() => draft?.personalPhoto || ""); const [photoBusy,setPhotoBusy]=useState("");
  const [committee, setCommittee] = useState(() => {
    const wanted = draft?.committee || localStorage.getItem("qwafel-selected-committee") || COMMITTEES[0];
    return wanted && !FULL_COMMITTEES.includes(wanted) ? wanted : (COMMITTEES.find((c) => !FULL_COMMITTEES.includes(c)) ?? "تنظيم");
  });

  useEffect(() => {
    if (profile) window.dispatchEvent(new CustomEvent("qwafel-auth", { detail: { type: "volunteer", profile, notice } }));
  }, [profile, notice]);

  useEffect(() => {
    const onCommittee = (e: Event) => {
      const wanted=(e as CustomEvent<string>).detail;
      if(wanted&&!FULL_COMMITTEES.includes(wanted))setCommittee(wanted);
      setMode("register");
    };
    window.addEventListener("qwafel-committee", onCommittee);
    fetchMe("").then((r) => setProfile(r.profile)).catch(() => {
      const token = localStorage.getItem("qwafel-session-token");
      if (token) fetchMe(token).then((r) => setProfile(r.profile)).catch(() => localStorage.removeItem("qwafel-session-token"));
    });
    return () => window.removeEventListener("qwafel-committee", onCommittee);
  }, []);

  async function submitLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const fd = new FormData(e.currentTarget);
    try {
      const r = await loginVolunteer(String(fd.get("identifier") || ""), String(fd.get("password") || ""));
      await persistSession(r.token, "volunteer");
      setProfile(r.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : tr("حصلت مشكلة، جرّب تاني."));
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
      if(!get("birthYear")||isNaN(bdCheck.getTime())||bdCheck.toISOString().slice(0,10)!==birthDate||bdCheck.getTime()>Date.now()) throw new Error(tr("تاريخ الميلاد مش صحيح، راجع اليوم والشهر والسنة."));
      if (get("password") !== get("passwordConfirm")) throw new Error(tr("الباسورد وتأكيده مش زي بعض."));
      if(!idPhoto||!personalPhoto) throw new Error(tr("ارفع صورة البطاقة والصورة الشخصية."));
      const r = await registerVolunteer({
        name: get("name"), birthDate, phone: get("phone"),
        email: get("email"), password: get("password"), nationality: get("nationality"),
        governorate: get("governorate"), address: get("address"), college: get("college"),
        committee, experience: get("experience"), tshirt: get("tshirt"),
        wantsToLearn: get("wantsToLearn"), heardFrom: get("heardFrom"),
        emergencyName: get("emergencyName"), emergencyRelation: get("emergencyRelation"),
        emergencyPhone: get("emergencyPhone"), availability: get("availability"),
        hasHealthIssue: String(get("hasHealthIssue")==="yes"), healthIssueDetails: get("healthIssueDetails"),
        travelIssue: get("travelIssue"), travelIssueDetails: get("travelIssueDetails"), goals: get("goals"), isReturningVolunteer: get("isReturningVolunteer"), idPhoto, personalPhoto, source: firstSource(),
      });
      localStorage.removeItem(REG_DRAFT_KEY); setDraft(null);
      if (r.token) await persistSession(r.token, "volunteer");
      setNotice(r.profile.interviewStatus==="skip_pending" ? tr("تم التسجيل. طلبت تخطي الانترفيو كمتطوع قديم، والتخطي مستني اعتماد الأدمن، ولحد ما يتعتمد مش هتقدر تقدم على قافلة أو كامب أو إيفنت.") : trf("تم التسجيل. لازم تسجل في انترفيو المتطوعين الجدد وتحضره، وهو آخر سبت من كل شهر{0}. قبل حضور الانترفيو مش هتقدر تقدم على أي قافلة أو كامب أو إيفنت.", r.profile.nextInterviewDate?trf(" والجاي {0}", dateLabel(r.profile.nextInterviewDate)):""));
      setProfile({ ...r.profile, personalPhoto: r.profile.personalPhoto || personalPhoto });
    } catch (err) {
      // لو الطلب علّق/انقطع بعد ما وصل السيرفر، جرّب الدخول بدل إعادة التسجيل من الأول.
      const msg = err instanceof Error ? err.message : "";
      if (/طول زيادة|الاتصال|مسجل قبل كده/.test(msg)) {
        try {
          const r = await loginVolunteer(get("phone"), get("password"));
          localStorage.removeItem(REG_DRAFT_KEY); setDraft(null);
          if (r.token) await persistSession(r.token, "volunteer");
          setNotice(tr("تسجيلك وصل فعلًا ودخلناك على طول ✓"));
          setProfile(r.profile);
          return;
        } catch { /* ما وصلش: اعرض الخطأ الأصلي */ }
      }
      setError(err instanceof Error ? err.message : tr("حصلت مشكلة، جرّب تاني."));
    } finally { setBusy(false); }
  }

  if (profile) {
    return <Loading text={tr("بنفتح بوابة المتطوعين…")} />;
  }

  const saveDraft = (form: HTMLFormElement | null, step = regStep, comm = committee, over: Partial<RegDraft> = {}) => {
    const fields: Record<string, string> = { ...(draft?.fields || {}) };
    if (form) new FormData(form).forEach((v, k) => {
      if (k === "password" || k === "passwordConfirm") return; // never store passwords
      if (typeof v === "string" && v) fields[k] = v;
    });
    if (fields.birthYear && fields.birthMonth && fields.birthDay) fields.birthDate = `${fields.birthYear}-${fields.birthMonth}-${fields.birthDay}`;
    delete fields.birthYear; delete fields.birthMonth; delete fields.birthDay;
    const d: RegDraft = { fields, committee: comm, step, savedAt: Date.now(), idPhoto, personalPhoto, rulesChecked, ...over };
    try { localStorage.setItem(REG_DRAFT_KEY, JSON.stringify(d)); } catch {}
    setDraft(d);
  };

  const AUTO_COMPLETE: Record<string,string> = { name:"name", phone:"tel", email:"email", nationality:"country-name", address:"street-address", emergencyName:"name", emergencyPhone:"tel" };
  const field = (label: string, name: string, props: Record<string, unknown> = {}) => (
    <div>
      <label htmlFor={`reg-${name}`} className={labelCls}>{label}</label>
      <input id={`reg-${name}`} name={name} autoComplete={AUTO_COMPLETE[name]} className={inputCls} defaultValue={draft?.fields?.[name] || ""} {...props} />
    </div>
  );

  const photoField=(label:string,key:"id"|"personal",value:string,setter:(v:string)=>void)=>(
    <div className="rounded-2xl border border-[var(--border)] p-3">
      <label htmlFor={`reg-${key}-photo`} className={labelCls}>{label} *</label>
      <input id={`reg-${key}-photo`} type="file" accept="image/*" aria-describedby={`reg-${key}-photo-hint`} required={regStep===3&&!value} className={inputCls}
        onChange={async e=>{const f=e.target.files?.[0]; if(!f)return; setPhotoBusy(key); setError("");
          try{const v=await compressPhoto(f,key);setter(v);saveDraft(e.target.form,regStep,committee,key==="id"?{idPhoto:v}:{personalPhoto:v});}catch(err){setter("");setError(err instanceof Error?err.message:tr("الصورة مش صحيحة."));}
          finally{setPhotoBusy("");}}} />
      <p id={`reg-${key}-photo-hint`} className="mt-1 text-xs text-[var(--dim)]">{photoBusy===key?tr("بنضغط الصورة…"):value?trf("اترفعت واتضغطت ✓ ({0} كيلوبايت)",Math.max(1,Math.round(value.length*3/4096))):tr("هتتضغط في متصفحك قبل الإرسال، وتظهر للإدارة بس.")}</p>
      {value&&<img src={value} alt={tr(label)} decoding="async" className="mt-2 max-h-44 w-full rounded-xl object-contain bg-[var(--surface-alt)]"/>}
    </div>
  );

  return (
    <div>
      <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--surface-alt)] p-1" role="group" aria-label={tr("دخول المتطوعين أو تسجيل جديد أو دخول الإدارة")}>
        {(["login", "register", "admin"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setError(""); if (m === "register") trackMetric("register_open", firstSource()); }}
            className={`min-h-11 rounded-full px-1.5 py-2 text-sm font-bold transition ${mode === m ? "bg-[var(--surface)] text-[var(--accent)] shadow" : "text-[var(--dim)]"}`}>
            {m === "login" ? tr("دخول المتطوعين") : m === "register" ? tr("تسجيل جديد") : tr("الإدارة")}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">⚠ {tr(error)}</p>}

      {mode === "admin" ? <AdminPanel /> : mode === "login" ? (
        <form className="pt-6" onSubmit={submitLogin}>
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">{tr("أهلًا بيك من جديد")}</h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{tr("ادخل برقم تليفونك أو اسمك بالكامل أو إيميلك، ومعاهم الباسورد.")}</p>
          <label htmlFor="login-identifier" className={`${labelCls} mt-5`}>{tr("رقم التليفون أو الاسم أو الإيميل")}</label>
          <input id="login-identifier" name="identifier" {...FIELDS.loginWithPassword.identifier} className={inputCls} autoComplete="username" placeholder={tr("رقمك أو اسمك أو إيميلك")} />
          <label htmlFor="login-password" className={`${labelCls} mt-4`}>{tr("الباسورد")}</label>
          <div className="relative">
            <input id="login-password" name="password" {...FIELDS.loginWithPassword.password} type={showPassword ? "text" : "password"} autoComplete="current-password" dir="ltr" className={`${inputCls} pl-20 text-left`} placeholder="••••••••" />
            <button type="button" className="absolute left-2 top-1/2 min-h-9 -translate-y-1/2 rounded-full px-3 text-sm font-bold text-[var(--accent)]" onClick={() => setShowPassword((v) => !v)}>{showPassword ? tr("إخفاء") : tr("إظهار")}</button>
          </div>
          <button type="submit" disabled={busy} aria-busy={busy} className={`${btnPrimary} mt-5 w-full`}>{busy ? tr("بنراجع…") : tr("دخول")}</button>
          <p className="mt-3 text-center text-sm text-[var(--dim)]">{tr("نسيت الباسورد؟")} <a className="font-bold text-[var(--accent)]" target="_blank" rel="noreferrer" href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("أهلًا، أنا متطوع في قوافل طبية فيصل ونسيت باسورد بوابة المتطوعين.")}`}>{tr("كلمنا واتساب على 01125437834")}</a></p>
        </form>
      ) : (
        <form key={formKey} className="pt-6" onSubmit={submitRegister} onChange={(e) => saveDraft(e.currentTarget)}>
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">{tr("تسجيل متطوع جديد")}</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">{tr("بياناتك بتروح للإدارة للمراجعة قبل الاعتماد، ومسودتك بتتحفظ تلقائيًا على جهازك لو قفلت الصفحة.")}</p>
          <CommitteesGuide />
          {draftRestored && (
            <p className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm font-semibold text-[var(--accent)]">
              {tr("رجّعنا مسودة تسجيلك اللي كنت بدأتها.")}
              <button type="button" className="font-bold underline" onClick={() => { localStorage.removeItem(REG_DRAFT_KEY); setDraft(null); setDraftRestored(false); setRegStep(1); setIdPhoto(""); setPersonalPhoto(""); setRulesChecked(BRANCH_RULES.map(() => false)); setFormKey((k) => k + 1); }}>{tr("امسحها وابدأ من جديد")}</button>
            </p>
          )}
          <div className="mt-4 grid grid-cols-4 gap-2 text-center text-sm font-bold">
            {[tr("البيانات الشخصية"),tr("اللجنة والتفاصيل"),tr("الطوارئ والتأكيد"),tr("لايحة الفرع")].map((t,i)=>(
              <div key={t} className={`rounded-xl px-2 py-2 ${regStep===i+1?"bg-[var(--accent)] text-white":"bg-[var(--surface-alt)] text-[var(--dim)]"}`}>{i+1}. {t}</div>
            ))}
          </div>
          {regStep===4&&<div className="mt-5"><RulesChecklist title={tr("لايحة الفرع")} rules={BRANCH_RULES} checked={rulesChecked} onToggle={(i,v)=>{const next=rulesChecked.map((c,j)=>j===i?v:c);setRulesChecked(next);saveDraft(null,regStep,committee,{rulesChecked:next});}} /></div>}

          <div className={regStep===1?"mt-5 grid gap-4 sm:grid-cols-2":"hidden"}>
            {field(tr("الاسم بالكامل *"), "name", { required: regStep===1, minLength: 3, placeholder: tr("مثال: أحمد محمد علي") })}
            <div>
              <span className={labelCls}>{tr("تاريخ الميلاد * (يوم / شهر / سنة)")}</span>
              {(()=>{const bd=(draft?.fields?.birthDate||"").split("-");const y=bd[0]||"",mo=bd[1]||"",d=bd[2]||"";const nowY=new Date().getFullYear();return (
              <div className="grid grid-cols-3 gap-2" dir={isEn()?"ltr":"rtl"}>
                <FilterPicker label={tr("يوم الميلاد")} title={tr("اليوم")} describedBy="reg-birth-hint" name="birthDay" required={regStep===1} placeholder={tr("اليوم")} defaultValue={d} options={Array.from({length:31},(_,i)=>String(i+1).padStart(2,"0")).map(v=>({value:v,label:String(Number(v))}))}/>
                <FilterPicker label={tr("شهر الميلاد")} title={tr("الشهر")} describedBy="reg-birth-hint" name="birthMonth" required={regStep===1} placeholder={tr("الشهر")} defaultValue={mo} options={[tr("يناير"),tr("فبراير"),tr("مارس"),tr("أبريل"),tr("مايو"),tr("يونيو"),tr("يوليو"),tr("أغسطس"),tr("سبتمبر"),tr("أكتوبر"),tr("نوفمبر"),tr("ديسمبر")].map((n,i)=>({value:String(i+1).padStart(2,"0"),label:`${i+1} — ${n}`}))}/>
                <FilterPicker label={tr("سنة الميلاد")} title={tr("السنة")} describedBy="reg-birth-hint" name="birthYear" required={regStep===1} placeholder={tr("السنة")} defaultValue={y} searchable options={Array.from({length:90},(_,i)=>String(nowY-i)).map(v=>({value:v,label:v}))}/>
              </div>);})()}
              <p id="reg-birth-hint" className="mt-1 text-xs font-semibold text-[var(--dim)]">{tr("اختار اليوم الأول، وبعده الشهر، وبعده السنة.")}</p>
            </div>
            {field(tr("رقم الموبايل *"), "phone", { required: regStep===1, inputMode: "tel", dir: "ltr", placeholder: "01xxxxxxxxx" })}
            {field(tr("الإيميل *"), "email", { required: regStep===1, type: "email", dir: "ltr", placeholder: "example@email.com" })}
            {field(tr("الجنسية"), "nationality", { placeholder: tr("مصرية") })}
            <div>
              <label htmlFor="reg-governorate" className={labelCls}>{tr("المحافظة *")}</label>
              <FilterPicker id="reg-governorate" label={tr("المحافظة")} title={tr("المحافظة")} name="governorate" required={regStep===1} placeholder={tr("اختار محافظتك")} defaultValue={draft?.fields?.governorate || ""} options={[{value:"القاهرة",label:tr("القاهرة")},{value:"الجيزة",label:tr("الجيزة")}]}/>
            </div>
            {field(tr("العنوان بالتفصيل"), "address", { placeholder: tr("الحي / المنطقة / الشارع") })}
            {field(tr("الكلية والفرقة"), "college", { placeholder: tr("مثال: طب بشري — الفرقة الرابعة") })}
          </div>

          <div className={regStep===2?"mt-5 grid gap-4 sm:grid-cols-2":"hidden"}>
            <div>
              <label htmlFor="reg-committee" className={labelCls}>{tr("اللجنة *")}</label>
              <FilterPicker id="reg-committee" label={tr("اللجنة")} title={tr("اختار لجنتك")} value={committee} searchable onChange={(v,form) => { setCommittee(v); if (form) saveDraft(form, regStep, v); }} options={COMMITTEES.map((c) => ({value:c,label:tr(committeeLabel(c)),disabled:FULL_COMMITTEES.includes(c),note:FULL_COMMITTEES.includes(c)?tr("مكتمل"):undefined}))}/>
            </div>
            {field(tr("متاح إمتى؟ *"), "availability", { required: regStep===2, placeholder: tr("مثال: الجمعة والسبت / بعد الجامعة") })}
            <div>
              <label htmlFor="reg-returning" className={labelCls}>{tr("إنت متطوع قديم وحضرت معانا قبل كده؟ *")}</label>
              <FilterPicker id="reg-returning" label={tr("إنت متطوع قديم وحضرت معانا قبل كده؟")} title={tr("حضرت معانا قبل كده؟")} describedBy="reg-returning-hint" name="isReturningVolunteer" defaultValue={draft?.fields?.isReturningVolunteer || "no"} options={[{value:"no",label:tr("لأ، أنا متطوع جديد")},{value:"yes",label:tr("أيوه، حضرت قبل كده وبطلب تخطي الانترفيو")}]}/>
              <p id="reg-returning-hint" className="mt-1 text-xs font-semibold text-[var(--dim)]">{tr("الجديد بيحضر انترفيو آخر سبت من الشهر قبل أي تقديم. تخطي الانترفيو للقديم بيتم باعتماد الأدمن بس، مش تلقائي.")}</p>
            </div>
            {field(tr("خبرة سابقة"), "experience", { placeholder: tr("شاركت معانا أو في عمل تطوعي قبل كده؟") })}
            <div>
              <label htmlFor="reg-tshirt" className={labelCls}>{tr("معاك تي شيرت النشاط؟")}</label>
              <FilterPicker id="reg-tshirt" label={tr("معاك تي شيرت النشاط؟")} title={tr("معاك تي شيرت النشاط؟")} name="tshirt" defaultValue={draft?.fields?.tshirt || "لأ"} options={[{value:"لأ",label:tr("لأ")},{value:"أيوه",label:tr("أيوه")}]}/>
            </div>
            {field(tr("عايز تتعلم إيه؟"), "wantsToLearn", { placeholder: tr("مهارة أو لجنة عايز تطور نفسك فيها") })}
            {field(tr("أهدافك من التطوع"), "goals", { placeholder: tr("عايز تحقق إيه معانا؟") })}
            {field(tr("عرفت عننا منين؟"), "heardFrom", { placeholder: tr("فيسبوك / صاحب / الجامعة…") })}
            <div>
              <label htmlFor="reg-health" className={labelCls}>{tr("عندك مشكلة صحية الإدارة لازم تعرفها؟ *")}</label>
              <FilterPicker id="reg-health" label={tr("عندك مشكلة صحية الإدارة لازم تعرفها؟")} title={tr("مشكلة صحية؟")} name="hasHealthIssue" defaultValue={draft?.fields?.hasHealthIssue || "no"} options={[{value:"no",label:tr("لأ")},{value:"yes",label:tr("أيوه")}]}/>
            </div>
            {field(tr("تفاصيل المشكلة الصحية إن وجدت"), "healthIssueDetails", { placeholder: tr("اكتبها باختصار") })}
            <div>
              <label htmlFor="reg-travel" className={labelCls}>{tr("عندك مشكلة في السفر للقوافل أو الكامبات؟ *")}</label>
              <FilterPicker id="reg-travel" label={tr("عندك مشكلة في السفر للقوافل أو الكامبات؟")} title={tr("مشكلة في السفر؟")} name="travelIssue" defaultValue={draft?.fields?.travelIssue || "none"} options={[{value:"none",label:tr("لأ، مفيش مشكلة")},{value:"camps_only",label:tr("الكامبات بس")},{value:"all",label:tr("القوافل والكامبات")}]}/>
            </div>
            {field(tr("تفاصيل مشكلة السفر إن وجدت"), "travelIssueDetails", { placeholder: tr("اكتبها باختصار") })}
          </div>

          <div className={regStep===3?"mt-5 grid gap-4 sm:grid-cols-2":"hidden"}>
            {field(tr("اسم قريب للطوارئ *"), "emergencyName", { required: regStep===3 })}
            {field(tr("صلة القرابة"), "emergencyRelation", { placeholder: tr("أب / أم / أخ") })}
            {field(tr("رقم موبايل الطوارئ *"), "emergencyPhone", { required: regStep===3, inputMode: "tel", dir: "ltr", placeholder: "01xxxxxxxxx" })}
            <div className="rounded-xl bg-[var(--surface-alt)] p-3 text-sm text-[var(--dim)]">{tr("راجع بياناتك، واعمل باسورد هتدخل بيه بعد كده برقمك أو اسمك أو إيميلك.")}</div>
            {photoField(tr("صورة البطاقة"),"id",idPhoto,setIdPhoto)}
            {photoField(tr("الصورة الشخصية"),"personal",personalPhoto,setPersonalPhoto)}
            <div>{field(tr("الباسورد *"), "password", { required: regStep===3, type: "password", minLength: 6, maxLength: 128, autoComplete: "new-password", dir: "ltr", "aria-describedby": "reg-password-hint", placeholder: tr("6 حروف أو أرقام على الأقل") })}<p id="reg-password-hint" className="mt-1 text-xs font-semibold text-[var(--dim)]">{tr("الباسورد لازم يكون 6 حروف أو أرقام على الأقل، واكتبه زي ما هو في التأكيد.")}</p></div>
            {field(tr("تأكيد الباسورد *"), "passwordConfirm", { required: regStep===3, type: "password", minLength: 6, autoComplete: "new-password" })}
          </div>

          {error && regStep===4 && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">⚠ {tr(error)}</p>}
          <div className="mt-5 flex gap-3">
            {regStep>1 && <button type="button" className={btnGhost} onClick={(e)=>{const n=regStep-1; setRegStep(n); if(e.currentTarget.form) saveDraft(e.currentTarget.form,n);}}>{tr("رجوع")}</button>}
            {regStep<4
              ? <button type="button" className={`${btnPrimary} flex-1`} onClick={(e)=>{const f=e.currentTarget.form; if(f?.reportValidity()){trackMetric(`register_step_${regStep}`, firstSource()); const n=regStep+1; setRegStep(n); if(f) saveDraft(f,n);}}}>{tr("التالي")}</button>
              : <button type="submit" aria-busy={busy||!!photoBusy} disabled={busy||!!photoBusy||!rulesChecked.every(Boolean)} className={`${btnPrimary} flex-1 disabled:opacity-50`}>{busy ? tr("بنبعت…") : photoBusy ? tr("بنضغط الصورة…") : tr("قريت اللايحة، سجّل")}</button>}
          </div>
        </form>
      )}
    </div>
  );
}

function BottomNav({items,tab,onChange,primary}:{items:[string,string,string,(number|string)?][];tab:string;onChange:(k:string)=>void;primary?:string}){
 const many=items.length>6;
 const ordered=(()=>{if(!primary)return items;const i=items.findIndex(x=>x[0]===primary);if(i<0)return items;const rest=items.filter((_,j)=>j!==i);const at=items.length%2===0?items.length/2-1:Math.floor(items.length/2);return [...rest.slice(0,at),items[i] as typeof items[number],...rest.slice(at)];})();
 const activeIdx=ordered.findIndex(x=>x[0]===tab);
 return <nav aria-label={tr("التنقل")} className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--border)] bg-[var(--surface)]/96 shadow-[0_-10px_30px_-18px_rgba(1,42,85,0.45)] backdrop-blur" style={{paddingBottom:"env(safe-area-inset-bottom)"}}>
  <div className="relative mx-auto flex max-w-6xl items-end gap-1 px-1 py-2">
   <span aria-hidden="true" className="qw-tab-pill" style={{width:`calc((100% - .5rem - ${(ordered.length-1)*.25}rem) / ${ordered.length})`,opacity:activeIdx>=0&&ordered[activeIdx]?.[0]!==primary?1:0,transform:`translateX(calc(var(--qw-dir) * ${Math.max(activeIdx,0)} * (100% + .25rem)))`}} />
   {ordered.map(([k,t,icon,badge])=>{
    const isPrimary=k===primary;
    const hasBadge=badge!==undefined&&badge!==0&&badge!=="";
    return (
    <button key={k} type="button" style={{flex:"1 1 0"}} aria-current={tab===k?"page":undefined} onClick={()=>{onChange(k);window.scrollTo({top:0,behavior:"smooth"});}}
     className={`relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0 py-2 leading-tight transition ${many?"text-[9px] sm:text-[11px]":"text-[10.5px] sm:text-[11px]"} ${isPrimary?"font-extrabold text-[var(--accent)]":tab===k?"font-bold text-[var(--on-accent)]":hasBadge?"font-extrabold text-[var(--accent)]":"font-bold text-[var(--dim)] hover:bg-[var(--surface-alt)] hover:text-[var(--accent)]"}`}>
     {isPrimary
       ? <span className="flex h-12 w-12 -translate-y-4 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_10px_20px_-8px_rgba(1,42,85,0.65)] ring-4 ring-[var(--surface)]"><Icon d={icon}/></span>
       : <Icon d={icon}/>}
     <span className={`max-w-full truncate whitespace-nowrap ${isPrimary?"-mt-3":""}`}>{tr(t)}</span>
     {hasBadge&&<span className="absolute left-0.5 top-0.5 animate-pulse rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-extrabold leading-none text-white shadow ring-2 ring-[var(--surface)]">{badge}</span>}
    </button>);})}
  </div>
 </nav>;
}


// فورم تعديل المتطوع لبياناته من بروفايله: نفس حقول التسجيل، والحالة والانترفيو مش بيتعدلوا من هنا.
function EditProfileForm({token,me,onCancel,onSaved}:{token:string;me:VolunteerProfile;onCancel:()=>void;onSaved:(p:VolunteerProfile,message:string)=>void}){
 const [f,setF]=useState<Record<string,string>>({
  name:me.name||"",phone:me.phone||"",email:me.email||"",birthDate:me.birthDate||"",
  nationality:me.nationality||"",governorate:me.governorate||"",address:me.address||"",college:me.college||"",
  committee:me.committee||"",availability:me.availability||"",experience:me.experience||"",
  tshirt:me.tshirt||"لأ",wantsToLearn:me.wantsToLearn||"",goals:me.goals||"",heardFrom:me.heardFrom||"",
  hasHealthIssue:me.hasHealthIssue?"yes":"no",healthIssueDetails:me.healthIssueDetails||"",
  travelIssue:me.travelIssue||"none",travelIssueDetails:me.travelIssueDetails||"",
  emergencyName:me.emergencyName||"",emergencyRelation:me.emergencyRelation||"",emergencyPhone:me.emergencyPhone||""});
 const [newPersonal,setNewPersonal]=useState(""); const [newId,setNewId]=useState("");
 const [photoBusy,setPhotoBusy]=useState(""); const [busy,setBusy]=useState(false); const [err,setErr]=useState("");
 const set=(k:string,v:string)=>setF(prev=>({...prev,[k]:v}));
 const text=(label:string,k:string,props:Record<string,unknown>={})=>(<div>
   <label htmlFor={`edit-${k}`} className={labelCls}>{label}</label>
   <input id={`edit-${k}`} name={k} className={inputCls} value={f[k]} onChange={e=>set(k,e.target.value)} {...props}/></div>);
 const photo=(label:string,key:"id"|"personal",value:string,setter:(v:string)=>void)=>(<div className="rounded-2xl border border-[var(--border)] p-3">
   <label htmlFor={`edit-${key}-photo`} className={labelCls}>{label}</label>
   <input id={`edit-${key}-photo`} type="file" accept="image/*" className={inputCls}
     onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setPhotoBusy(key);setErr("");
       try{setter(await compressPhoto(file,key));}catch(ex){setter("");setErr(ex instanceof Error?ex.message:tr("الصورة مش صحيحة."));}
       finally{setPhotoBusy("");}}}/>
   <p className="mt-1 text-xs text-[var(--dim)]">{photoBusy===key?tr("بنضغط الصورة…"):value?trf("صورة جديدة جاهزة ✓ ({0} كيلوبايت) — هتتبعت مع طلب التعديل للإدارة.",Math.max(1,Math.round(value.length*3/4096))):tr("سيبها فاضية لو مش عايز تغيّر الصورة الحالية.")}</p>
   {value&&<img src={value} alt={tr(label)} decoding="async" className="mt-2 max-h-44 w-full rounded-xl bg-[var(--surface-alt)] object-contain"/>}
 </div>);
 const bd=(f.birthDate||"").split("-"); const nowY=new Date().getFullYear();
 const setBirth=(part:number,v:string)=>{const parts=[bd[0]||"",bd[1]||"",bd[2]||""];parts[part]=v;set("birthDate",parts.join("-"));};
 const submit=async(e:{preventDefault:()=>void})=>{e.preventDefault();if(busy||photoBusy)return;setErr("");
   setBusy(true);
   try{
     const payload:Record<string,unknown>={...f};
     delete payload.email; // الإيميل ما بيتعدلش نهائيًا، والباسورد تغييره من بورد HR بس
     if(newPersonal)payload.personalPhoto=newPersonal;
     if(newId)payload.idPhoto=newId;
     const r=await updateMyProfile(token,payload);
     onSaved(r.profile,r.message);
   }catch(ex){setErr(ex instanceof Error?ex.message:tr("حصلت مشكلة."));}
   finally{setBusy(false);}};
 return <form onSubmit={submit} className="grid gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5" aria-label={tr("تعديل بياناتي")}>
  <h4 className="font-[family-name:var(--font-display)] text-xl font-bold">{tr("تعديل بياناتي")}</h4>
  <p className="-mt-2 text-sm text-[var(--dim)]">{tr("عدّل أي بيان ودوس إرسال الطلب. التعديل ما بيتنفذش غير بعد موافقة الإدارة، وبياناتك الحالية هتفضل زي ما هي لحد الموافقة. الإيميل ما بيتعدلش، وتغيير الباسورد من بورد HR بس.")}</p>
  <div className="grid gap-4 sm:grid-cols-2">
   {text(tr("الاسم بالكامل *"),"name",{required:true,minLength:3,autoComplete:"name"})}
   <div><span className={labelCls}>{tr("تاريخ الميلاد * (يوم / شهر / سنة)")}</span>
    <div className="grid grid-cols-3 gap-2" dir={isEn()?"ltr":"rtl"}>
     <FilterPicker label={tr("يوم الميلاد")} title={tr("اليوم")} placeholder={tr("اليوم")} value={bd[2]||""} onChange={v=>setBirth(2,v)} options={Array.from({length:31},(_,i)=>String(i+1).padStart(2,"0")).map(v=>({value:v,label:String(Number(v))}))}/>
     <FilterPicker label={tr("شهر الميلاد")} title={tr("الشهر")} placeholder={tr("الشهر")} value={bd[1]||""} onChange={v=>setBirth(1,v)} options={[tr("يناير"),tr("فبراير"),tr("مارس"),tr("أبريل"),tr("مايو"),tr("يونيو"),tr("يوليو"),tr("أغسطس"),tr("سبتمبر"),tr("أكتوبر"),tr("نوفمبر"),tr("ديسمبر")].map((n,i)=>({value:String(i+1).padStart(2,"0"),label:`${i+1} — ${n}`}))}/>
     <FilterPicker label={tr("سنة الميلاد")} title={tr("السنة")} placeholder={tr("السنة")} value={bd[0]||""} searchable onChange={v=>setBirth(0,v)} options={Array.from({length:90},(_,i)=>String(nowY-i)).map(v=>({value:v,label:v}))}/>
    </div></div>
   {text(tr("رقم الموبايل *"),"phone",{required:true,inputMode:"tel",dir:"ltr",autoComplete:"tel"})}
   <div><label htmlFor="edit-email" className={labelCls}>{tr("الإيميل")}</label>
    <input id="edit-email" name="email" type="email" dir="ltr" className={`${inputCls} opacity-60`} value={f.email} readOnly disabled aria-readonly="true"/>
    <p className="mt-1 text-xs text-[var(--dim)]">{tr("الإيميل ما بيتعدلش.")}</p></div>
   {text(tr("الجنسية"),"nationality",{autoComplete:"country-name"})}
   <div><label htmlFor="edit-governorate" className={labelCls}>{tr("المحافظة *")}</label>
    <FilterPicker id="edit-governorate" label={tr("المحافظة")} title={tr("المحافظة")} value={f.governorate} onChange={v=>set("governorate",v)} options={[{value:"القاهرة",label:tr("القاهرة")},{value:"الجيزة",label:tr("الجيزة")}]}/></div>
   {text(tr("العنوان بالتفصيل"),"address",{autoComplete:"street-address"})}
   {text(tr("الكلية والفرقة"),"college")}
   <div><label htmlFor="edit-committee" className={labelCls}>{tr("اللجنة *")}</label>
    <FilterPicker id="edit-committee" label={tr("اللجنة")} title={tr("اختار لجنتك")} value={f.committee} searchable onChange={v=>set("committee",v)} options={COMMITTEES.map(c=>({value:c,label:tr(committeeLabel(c)),disabled:FULL_COMMITTEES.includes(c)&&c!==me.committee,note:FULL_COMMITTEES.includes(c)?tr("مكتمل"):undefined}))}/></div>
   {text(tr("متاح إمتى؟"),"availability",{placeholder:tr("مثال: الجمعة والسبت / بعد الجامعة")})}
   {text(tr("خبرة سابقة"),"experience")}
   <div><label htmlFor="edit-tshirt" className={labelCls}>{tr("معاك تي شيرت النشاط؟")}</label>
    <FilterPicker id="edit-tshirt" label={tr("معاك تي شيرت النشاط؟")} title={tr("معاك تي شيرت النشاط؟")} value={f.tshirt} onChange={v=>set("tshirt",v)} options={[{value:"لأ",label:tr("لأ")},{value:"أيوه",label:tr("أيوه")}]}/></div>
   {text(tr("عايز تتعلم إيه؟"),"wantsToLearn")}
   {text(tr("أهدافك من التطوع"),"goals")}
   {text(tr("عرفت عننا منين؟"),"heardFrom")}
   <div><label htmlFor="edit-health" className={labelCls}>{tr("عندك مشكلة صحية الإدارة لازم تعرفها؟")}</label>
    <FilterPicker id="edit-health" label={tr("عندك مشكلة صحية الإدارة لازم تعرفها؟")} title={tr("مشكلة صحية؟")} value={f.hasHealthIssue} onChange={v=>set("hasHealthIssue",v)} options={[{value:"no",label:tr("لأ")},{value:"yes",label:tr("أيوه")}]}/></div>
   {text(tr("تفاصيل المشكلة الصحية إن وجدت"),"healthIssueDetails")}
   <div><label htmlFor="edit-travel" className={labelCls}>{tr("عندك مشكلة في السفر للقوافل أو الكامبات؟")}</label>
    <FilterPicker id="edit-travel" label={tr("عندك مشكلة في السفر للقوافل أو الكامبات؟")} title={tr("مشكلة في السفر؟")} value={f.travelIssue} onChange={v=>set("travelIssue",v)} options={[{value:"none",label:tr("لأ، مفيش مشكلة")},{value:"camps_only",label:tr("الكامبات بس")},{value:"all",label:tr("القوافل والكامبات")}]}/></div>
   {text(tr("تفاصيل مشكلة السفر إن وجدت"),"travelIssueDetails")}
   {text(tr("اسم قريب للطوارئ *"),"emergencyName",{required:true})}
   {text(tr("صلة القرابة"),"emergencyRelation",{placeholder:tr("أب / أم / أخ")})}
   {text(tr("رقم موبايل الطوارئ *"),"emergencyPhone",{required:true,inputMode:"tel",dir:"ltr"})}
   {photo(tr("الصورة الشخصية"),"personal",newPersonal,setNewPersonal)}
   {photo(tr("صورة البطاقة"),"id",newId,setNewId)}
  </div>
  <p className="rounded-2xl bg-[var(--surface-alt)] p-4 text-sm text-[var(--dim)]">{tr("تغيير الباسورد من بورد HR بس. لو نسيته أو عايز تغيّره كلّم واتساب الفرع.")}</p>
  {err&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">⚠ {tr(err)}</p>}
  <div className="flex gap-3">
   <button type="submit" aria-busy={busy||!!photoBusy} disabled={busy||!!photoBusy} className={`${btnPrimary} flex-1 disabled:opacity-50`}>{busy?tr("بنبعت الطلب…"):photoBusy?tr("بنضغط الصورة…"):tr("إرسال طلب التعديل للإدارة")}</button>
   <button type="button" className={btnGhost} onClick={onCancel}>{tr("إلغاء")}</button>
  </div>
 </form>;
}

// بورد اللجنة (غير HR وقادة الفرع) يشوف متطوعين لجنته بس في تبويب «لجنتي»
// جوه بوابته، بعيد عن البروفايل ومن غير صفحة إدارية تانية. عرض بس بالمعلومات
// اللي ممكن يحتاجها (سن/محافظة/كلية/إتاحة/خبرة/تيشيرت/مشاركات/غياب)،
// من غير بطاقة ولا صحة ولا عنوان ولا طوارئ ولا تقييم.
function MyCommitteeVolunteers({token,committee}:{token:string;committee?:string|null}){
 const [rows,setRows]=useState<Row[]|null>(null); const [err,setErr]=useState(""); const [q,setQ]=useState(""); const [openId,setOpenId]=useState<number|null>(null);
 useEffect(()=>{let live=true;fetchMyCommitteeVolunteers(token).then(r=>{if(live)setRows(r.volunteers);}).catch(e=>{if(live)setErr(e instanceof Error?e.message:tr("حصلت مشكلة."));});return ()=>{live=false;};},[token]);
 const shown=(rows||[]).filter(v=>!q||String(v.name).includes(q)||String(v.phone).includes(q));
 const statusLabel=(s:string)=>s==="approved"?tr("مقبول"):s==="suspended"?tr("موقوف"):s==="rejected"?tr("مرفوض"):tr("قيد المراجعة");
 return <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
  <h4 className="mb-1 flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-bold"><span aria-hidden className="h-5 w-1.5 rounded-full bg-[var(--teal)]"/>{tr("متطوعين لجنتي")}{committee?` · ${tr(committee)}`:""}{rows?trf(" ({0})",rows.length):""}</h4>
  <p className="mb-3 text-xs text-[var(--dim)]">{tr("دول متطوعين لجنتك بس.")}</p>
  <input className={`${inputCls} mb-3`} type="search" aria-label={tr("بحث بالاسم أو الرقم")} placeholder={tr("دور بالاسم أو الرقم")} value={q} onChange={e=>setQ(e.target.value)}/>
  {err?<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">⚠ {tr(err)}</p>
   :!rows?<p className="text-sm text-[var(--dim)]">{tr("بنحمّل…")}</p>
   :shown.length===0?<p className="text-sm text-[var(--dim)]">{tr("مفيش متطوعين في لجنتك لسه.")}</p>
   :<div className="divide-y divide-[var(--border)]/60">{shown.map(v=>{
    const details:[string,string][]=[];
    if(v.boardRank)details.push([tr("الدور"),v.boardRank==="deputy"?tr("نائب لجنة"):tr("ليدر لجنة")]);
    if(v.age!=null)details.push([tr("السن"),trf("{0} سنة",v.age)]);
    if(v.governorate)details.push([tr("المحافظة"),tr(v.governorate)]);
    if(v.college)details.push([tr("الكلية والفرقة"),v.college]);
    if(v.availability)details.push([tr("الإتاحة"),tr(v.availability)]);
    if(v.experience)details.push([tr("الخبرة"),v.experience]);
    if(v.tshirt)details.push([tr("مقاس التيشيرت"),v.tshirt]);
    details.push([tr("المشاركات"),String(v.participationCount||0)]);
    if(v.absenceCount)details.push([tr("الغياب"),String(v.absenceCount)]);
    if(v.banEventsRemaining)details.push([tr("الحظر"),trf("محظور {0} فعالية جاية",v.banEventsRemaining)]);
    if(v.createdAt)details.push([tr("سجل في"),dateLabel(v.createdAt)]);
    const open=openId===v.id;
    return <div key={v.id} className="py-2.5 first:pt-1 last:pb-0">
     <button type="button" aria-expanded={open} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-start text-sm" onClick={()=>setOpenId(open?null:v.id)}>
      <strong className="min-w-0 flex-1 break-words">{v.name}</strong>
      <span dir="ltr" className="text-[var(--dim)]">{v.phone}</span>
      <span className="rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5 text-xs font-bold">{statusLabel(v.status)}{v.interviewStatus==="required"?tr(" · مستني الانترفيو"):""}</span>
      <span aria-hidden className="text-[var(--dim)]">{open?"▴":"▾"}</span>
     </button>
     {open&&<dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-2xl bg-[var(--surface-alt)] p-3 text-xs sm:grid-cols-3">
      {details.map(([k,val])=><div key={k} className="min-w-0"><dt className="font-bold text-[var(--dim)]">{k}</dt><dd className="break-words font-semibold">{val}</dd></div>)}
     </dl>}
    </div>;})}</div>}
 </div>;
}

function VolunteerPortal({profile,notice,onLogout}:{profile:VolunteerProfile;notice:string;onLogout:()=>void}){
 const token=currentToken("volunteer");
 const [home,setHome]=useState<VolunteerHome|null>(null);
 const [tab,setTab]=useState("events"); const [error,setError]=useState(""); const [msg,setMsg]=useState(notice||""); const [acting,setActing]=useState(false); const actingRef=useRef(false); const [selectedEventId,setSelectedEventId]=useState<number|null>(null); const [editingProfile,setEditingProfile]=useState(false); const [applyGate,setApplyGate]=useState<{event:Row;checked:boolean[]}|null>(null);
 const load=()=>keepScroll(()=>fetchHome(token).then(setHome).catch(e=>setError(e.message)));
 useEffect(()=>{void load();},[]);
 // الصورة الشخصية بتتحمل لوحدها لما يفتح «ملفي» بس، مش مع كل تحميل للبوابة.
 const photoTried=useRef(false);
 useEffect(()=>{if(tab!=="profile"||photoTried.current||home?.profile?.personalPhoto||profile.personalPhoto)return;photoTried.current=true;fetchMyPhoto(token).then(r=>{if(r.profile.personalPhoto)setHome(h=>h?{...h,profile:{...h.profile,personalPhoto:r.profile.personalPhoto}}:h);}).catch(()=>{});},[tab,home?.profile?.personalPhoto]);
 const act=async(fn:()=>Promise<unknown>,ok:string)=>{if(actingRef.current)return;actingRef.current=true;setActing(true);setError("");try{await fn();setMsg(ok);await load();}catch(e){setError(e instanceof Error?e.message:tr("حصلت مشكلة."));}finally{actingRef.current=false;setActing(false);}};
 return <section className="qw-portal pb-28 pt-2" aria-label={tr("بوابة المتطوع")} aria-busy={acting}>
  {tab!=="profile"&&<div className="flex flex-wrap items-start justify-between gap-3">
   <div><h2 className="font-[family-name:var(--font-display)] text-3xl font-bold">{trf("أهلًا {0}", (home?.profile||profile).name)}{(home?.profile||profile).status==="approved"&&<span role="img" aria-label={tr("حساب معتمد")} title={tr("حساب معتمد")} className="mr-2 align-middle text-2xl">⭐</span>}</h2>
   <p className="mt-0.5 text-xs text-[var(--dim)]">{tr((home?.profile||profile).committee)}{home?.unreadCount?trf(" · {0} إشعار جديد", home.unreadCount):""}</p></div>
   <button type="button" aria-label={tr("تسجيل خروج")} title={tr("تسجيل خروج")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--accent)] transition hover:border-red-300 hover:text-red-600" onClick={onLogout}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></button>
  </div>}
  {(()=>{const me=home?.profile||profile;const iv=(home?.events||[]).find(e=>e.kind==="interview"&&(e.end_date||e.date)>=todayCairo());if(me.interviewStatus==="skip_pending")return <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">{tr("طلبت تخطي الانترفيو كمتطوع قديم، والتخطي مستني اعتماد الأدمن. لحد ما يتعتمد مش هتقدر تقدم على أي قافلة أو كامب أو إيفنت.")}</p>;if(me.interviewRequired)return <div className="mt-3 rounded-xl bg-amber-50 p-4 text-sm font-bold text-amber-900"><p>{trf("لازم تسجل في انترفيو المتطوعين الجدد وتحضره الأول. الانترفيو آخر سبت من كل شهر{0} في فرع فيصل. قبل حضور الانترفيو مش هتقدر تقدم على أي قافلة أو كامب أو إيفنت، وبعد الحضور حسابك هيتعتمد.", me.nextInterviewDate?trf("، والجاي {0}", dateLabel(me.nextInterviewDate)):"")}</p>{iv?(iv.myStatus?<p className="mt-2">{tr("إنت مسجل في الانترفيو الجاي ✓ متنساش تحضر.")}</p>:<button type="button" className={`${btnPrimary} mt-3`} onClick={()=>void act(()=>applyEvent(token,iv.id),tr("اتسجلت في الانترفيو. مستنيينك آخر سبت من الشهر في فرع فيصل."))}>{tr("سجّل في الانترفيو الجاي")}</button>):null}</div>;return null;})()}
  {profile.status==="pending"&&!(home?.profile||profile).interviewRequired&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{tr("طلبك قيد المراجعة عند الإدارة. أول ما يتعتمد هتقدر تقدم في القوافل والفعاليات.")}</p>}
  {(home?.profile||profile).status==="suspended"&&<p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">{tr("حسابك موقوف بسبب تكرار الغياب بعد القبول في فعالية. مش هتقدر تقدم في فعاليات، كلّم الإدارة.")}</p>}
  {(home?.profile||profile).status!=="suspended"&&((home?.profile||profile).banEventsRemaining||0)>0&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">{trf("إنت محظور من التقديم في {0} بسبب الغياب{1}. لو الغياب اتكرر حسابك هيتوقف تلقائيًا.", (home?.profile||profile).banEventsRemaining===1?tr("فعالية واحدة جاية"):tr("فعاليتين جايين"), ((home?.profile||profile).bannedEvents||[]).length?`: ${((home?.profile||profile).bannedEvents||[]).map((e:Row)=>`${e.title} (${dateRangeLabel(e.date,e.end_date)})`).join(tr("، "))}`:"")}</p>}
  {acting&&<p role="status" className="mt-3 rounded-xl bg-[var(--surface-alt)] p-3 text-sm font-bold text-[var(--accent)]">{tr("بننفذ طلبك… استنى لحظة.")}</p>}
  {msg&&<p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">✓ {tr(msg)}</p>}
  {error&&<p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">⚠ {tr(error)}</p>}
  {applyGate&&(()=>{const conds=eventConditions(applyGate.event.kind);return <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/60 p-3" role="dialog" aria-modal="true" aria-label={tr("لايحة الفرع وشروط الإيفنت")}>
   <div className="mx-auto my-4 max-w-2xl rounded-[18px] bg-[var(--surface)] p-5">
    <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">{trf("قبل ما تقدم على {0}", applyGate.event.title)}</h3>
    <div className="mt-4 grid gap-4">
     <RulesChecklist title={tr("لايحة الفرع")} rules={BRANCH_RULES} checked={applyGate.checked.slice(0,BRANCH_RULES.length)} onToggle={(i,v)=>setApplyGate(g=>g?{...g,checked:g.checked.map((c,j)=>j===i?v:c)}:g)} />
     {conds.length>0&&<RulesChecklist title={tr("شروط الإيفنت ده")} rules={conds} checked={applyGate.checked.slice(BRANCH_RULES.length)} onToggle={(i,v)=>setApplyGate(g=>g?{...g,checked:g.checked.map((c,j)=>j===BRANCH_RULES.length+i?v:c)}:g)} />}
    </div>
    <div className="mt-5 flex gap-3">
     <button type="button" className={btnGhost} onClick={()=>setApplyGate(null)}>{tr("رجوع")}</button>
     <button type="button" className={`${btnPrimary} flex-1 disabled:opacity-50`} disabled={!applyGate.checked.every(Boolean)} onClick={()=>{const ev=applyGate.event;setApplyGate(null);void act(()=>applyEvent(token,ev.id),tr("تم التقديم، وطلبك قيد المراجعة."));}}>{tr("أوافق وأقدّم")}</button>
    </div>
   </div>
  </div>;})()}
  <BottomNav primary="events" tab={tab} onChange={k=>{setTab(k);setSelectedEventId(null);}} items={[["announcements",tr("إعلامات"),ICONS.bell,home?.unreadCount||0],["voice",tr("استطلاع واقتراح"),ICONS.message],["events",tr("الفعاليات"),ICONS.calendar],...((home?.profile||profile).isCommitteeBoard?[["committee",tr("لجنتي"),ICONS.users]] as [string,string,string,number?][]:[]),["profile",tr("ملفي"),ICONS.user]]}/>
  {!home?<Loading/>:<>
  <div className="mt-5 grid gap-3">
   {tab==="announcements"&&home.announcements.map(a=>(
    <article key={a.id} className="rounded-2xl border border-[var(--border)] p-4">
     <strong>{a.title}</strong>{!a.isRead&&<span className="mr-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">{tr("جديد")}</span>}
     <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{a.body}</p>
     {!a.isRead&&<button type="button" className={`${btnGhost} mt-2`} onClick={()=>void act(()=>readAnnouncement(token,a.id),tr("اتعلم كمقروء."))}>{tr("علّم كمقروء")}</button>}
    </article>))}
   {tab==="events"&&selectedEventId!==null&&(()=>{const e=home.events.find(x=>x.id===selectedEventId);return e?<EventDetails event={e} onBack={()=>setSelectedEventId(null)} actions={e.myStatus?<><span className="font-bold">{e.myStatus==="approved"?tr("مقبول"):e.myStatus==="rejected"?tr("مرفوض"):tr("قدمت — قيد المراجعة")}</span>{!e.myAttendance&&e.date>new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo"}).format(new Date())&&<button type="button" data-hold title={tr("دوس مطولًا للتأكيد")} className={btnGhost} onClick={()=>void act(()=>cancelEvent(token,e.id),tr("اتلغى تقديمك."))}>{tr("إلغاء التقديم")}</button>}{e.myAttendance==="present"&&<button className={btnPrimary} onClick={()=>downloadCertificate(e,home?.profile||profile)}>{tr("شهادة الحضور")}</button>}</>:<button className={btnPrimary} disabled={e.kind==="interview"?profile.status==="rejected"||profile.status==="suspended":profile.status!=="approved"||!!(home?.profile||profile).interviewRequired} onClick={()=>e.kind==="interview"?void act(()=>applyEvent(token,e.id),tr("اتسجلت في الانترفيو. مستنيينك آخر سبت من الشهر في فرع فيصل.")):setApplyGate({event:e,checked:[...BRANCH_RULES,...eventConditions(e.kind)].map(()=>false)})}>{e.kind==="interview"?tr("سجّل في الانترفيو"):tr("قدّم")}</button>}/>:null;})()}
   {tab==="events"&&selectedEventId===null&&home.events.filter(e=>e.kind!=="interview"||(home?.profile||profile).interviewRequired).map(e=>(
    <article key={e.id} role="button" tabIndex={0} onClick={()=>{setSelectedEventId(e.id);window.scrollTo({top:0,behavior:"smooth"});}} onKeyDown={ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();setSelectedEventId(e.id);}}} className="cursor-pointer rounded-2xl border border-[var(--border)] p-4 transition hover:border-[var(--brand-500)]/60 hover:bg-[var(--surface-alt)]">
     <div className="flex flex-wrap items-center justify-between gap-2"><strong>{e.title}</strong><span className="rounded-full bg-[var(--brand-50)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand-700)]">{kindLabel(e.kind,isEn())}</span></div>
     <p className="mt-1 text-sm text-[var(--dim)]">{dateRangeLabel(e.date,e.end_date)}{e.time?` · ${e.time}`:""}</p>
     <div className="mt-3 flex flex-wrap items-center gap-2">
      {e.myStatus&&<span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${e.myStatus==="approved"?"bg-emerald-100 text-emerald-800":e.myStatus==="rejected"?"bg-red-100 text-red-700":"bg-amber-100 text-amber-800"}`}>{e.myStatus==="approved"?tr("✓ مقبول"):e.myStatus==="rejected"?tr("مرفوض"):tr("قدمت — قيد المراجعة")}</span>}
      <span className="flex-1"/>
      {e.myStatus&&!(!e.myAttendance&&e.date>new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo"}).format(new Date()))?null:e.myStatus
       ?<button data-hold title={tr("دوس مطولًا للتأكيد")} type="button" className={`${btnGhost} !min-h-10 shrink-0 !px-4 !py-1.5 text-sm`} onClick={ev=>{ev.stopPropagation();void act(()=>cancelEvent(token,e.id),tr("اتلغى تقديمك."));}}>{tr("إلغاء التقديم")}</button>
       :<button type="button" className={`${btnPrimary} !min-h-10 shrink-0 !px-5 !py-1.5 text-sm`} disabled={e.kind==="interview"?profile.status==="rejected"||profile.status==="suspended":profile.status!=="approved"||!!(home?.profile||profile).interviewRequired} onClick={ev=>{ev.stopPropagation();if(e.kind==="interview")void act(()=>applyEvent(token,e.id),tr("اتسجلت في الانترفيو. مستنيينك آخر سبت من الشهر في فرع فيصل."));else setApplyGate({event:e,checked:[...BRANCH_RULES,...eventConditions(e.kind)].map(()=>false)});}}>{e.kind==="interview"?tr("سجّل في الانترفيو"):tr("قدّم")}</button>}
     </div>
    </article>))}
   {tab==="voice"&&<><h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-bold"><span aria-hidden className="h-5 w-1.5 rounded-full bg-[var(--teal)]"/>{tr("الاستطلاعات")}</h3>
   {home.polls.length===0&&<p className="text-sm text-[var(--dim)]">{tr("مفيش استطلاعات معلنة دلوقتي.")}</p>}
   {home.polls.map(p=>{const total=p.options.reduce((a,o)=>a+o.votes,0);return(
    <article key={p.id} className="rounded-2xl border border-[var(--border)] p-4"><strong>{p.question}</strong>
     <div className="mt-3 grid gap-2">{p.options.map(o=>(
      <button type="button" key={o.id} disabled={p.status!=="open"} onClick={()=>void act(()=>votePoll(token,p.id,o.id),tr("اتسجل صوتك."))}
       className="rounded-xl border border-[var(--border)] p-3 text-start">
       <span className="flex justify-between"><span>{o.label}{p.myOptionId===o.id?" ✓":""}</span><span>{total?Math.round(o.votes/total*100):0}% ({o.votes})</span></span>
       <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[var(--surface-alt)]"><span className="block h-full bg-[var(--accent)]" style={{width:`${total?o.votes/total*100:0}%`}}/></span>
      </button>))}</div>
     {p.status!=="open"&&<p className="mt-2 text-sm text-[var(--dim)]">{tr("الاستطلاع مقفول.")}</p>}
    </article>);})}
   <h3 className="mt-2 flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-bold"><span aria-hidden className="h-5 w-1.5 rounded-full bg-[var(--teal)]"/>{tr("اقتراح أو شكوى")}</h3>
   <form className="grid gap-3" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);void act(()=>sendFeedback(token,String(fd.get("kind")),String(fd.get("message"))),tr("وصلت للإدارة، شكرًا."));e.currentTarget.reset();}}>
     <FilterPicker label={tr("نوع الرسالة")} title={tr("نوع الرسالة")} name="kind" defaultValue="suggestion" options={[{value:"suggestion",label:tr("اقتراح")},{value:"complaint",label:tr("شكوى")}]}/>
     <textarea name="message" required minLength={3} rows={5} className={inputCls} placeholder={tr("اكتب اقتراحك أو شكواك")}/>
     <button className={btnPrimary}>{tr("ابعت للإدارة")}</button></form></>}
   {tab==="committee"&&(home?.profile||profile).isCommitteeBoard&&<MyCommitteeVolunteers token={token} committee={(home?.profile||profile).boardCommittee}/>}
   {tab==="profile"&&(()=>{const me=home?.profile||profile;const ivLabel=me.interviewStatus==="attended"?tr("حضر الانترفيو ✓"):me.interviewStatus==="skip_approved"?tr("اتخطى باعتماد الأدمن ✓"):me.interviewStatus==="skip_pending"?tr("طلب تخطي مستني اعتماد الأدمن"):me.interviewRequired?trf("لازم يحضر انترفيو آخر سبت من الشهر{0}", me.nextInterviewDate?trf(" — الجاي {0}", dateLabel(me.nextInterviewDate)):""):tr("مش مطلوب");const initials=me.name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("");const rowIcon=(k:string)=>k.includes("موبايل")||k.includes("طوارئ")&&k.includes("رقم")?ICONS.phone:k.includes("إيميل")?ICONS.mail:k.includes("لجنة")?ICONS.users:k.includes("حالة")||k.includes("انترفيو")?ICONS.check:k.includes("تاريخ")?ICONS.calendar:k.includes("محافظة")||k.includes("عنوان")?ICONS.home:k.includes("صحة")||k.includes("سفر")?ICONS.heart:k.includes("حظر")?ICONS.shield:ICONS.user;return <div className="grid gap-3">
     <div className="overflow-hidden rounded-[28px] shadow-md" style={{background:"var(--accent-deep)"}}>
      <div className="flex flex-col items-center px-4 py-7 text-center text-white">
        {(me.personalPhoto||me.personalPhoto)?<img src={(me.personalPhoto||me.personalPhoto) as string} alt={trf("صورة {0}", me.name)} width={800} height={800} className="h-24 w-24 shrink-0 rounded-full object-cover shadow-lg ring-4 ring-white/25 sm:h-28 sm:w-28"/>
        :<div aria-hidden className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-white/15 font-[family-name:var(--font-display)] text-4xl font-bold text-white shadow-lg ring-4 ring-white/25 sm:h-28 sm:w-28">{initials}</div>}
       <h3 className="mt-3.5 max-w-full break-words font-[family-name:var(--font-display)] text-[28px] font-bold leading-tight">{me.name}{me.status==="approved"&&<span role="img" aria-label={tr("حساب معتمد")} title={tr("حساب معتمد")} className="mr-2 align-middle text-[22px]">⭐</span>}</h3>
       <p className="mt-3 flex max-w-full flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-sm font-bold text-[var(--accent-deep)] shadow-sm"><Icon d={ICONS.shield} size={16} />{tr(me.rankLabel||tr("متطوع"))}</span>
        {me.committee&&<span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-sm font-bold text-white ring-1 ring-white/30">{tr(me.committee)}</span>}
       </p>
      </div>
     </div>
     {editingProfile
       ? <EditProfileForm token={token} me={me} onCancel={()=>setEditingProfile(false)} onSaved={(np,message)=>{setEditingProfile(false);setMsg(tr(message));setHome(h=>h?{...h,profile:{...np,personalPhoto:h.profile.personalPhoto||np.personalPhoto}}:h);void load();}}/>
       : <button type="button" className={`${btnPrimary} w-full`} onClick={()=>setEditingProfile(true)}><Icon d={ICONS.pencil} size={18} />{tr("تعديل بياناتي")}</button>}
     {[
      [tr("نبذة"),[[tr("تاريخ الميلاد"),me.birthDate],[tr("الجنسية"),me.nationality],[tr("المحافظة"),me.governorate],[tr("العنوان"),me.address],[tr("الكلية والفرقة"),me.college]]],
      [tr("التواصل والحساب"),[[tr("الموبايل"),me.phone],[tr("الإيميل"),me.email],[tr("حالة الحساب"),me.statusLabel],[tr("الانترفيو"),ivLabel],[tr("عدد مرات الغياب"),me.absenceCount??0],[tr("الحظر/الإيقاف"),me.penaltyLabel||tr("لا يوجد")],[tr("تاريخ التسجيل"),me.createdAt?dateLabel(me.createdAt.slice(0,10)):""]]],
      [tr("التطوع"),[[tr("الإتاحة"),me.availability],[tr("الخبرة السابقة"),me.experience],[tr("مقاس التيشيرت"),me.tshirt],[tr("عايز يتعلم"),me.wantsToLearn],[tr("الأهداف"),me.goals],[tr("عرف عننا منين"),me.heardFrom]]],
      [tr("الصحة والسفر"),[[tr("مشكلة صحية"),me.hasHealthIssue?tr("أيوه"):tr("لا")],[tr("تفاصيل المشكلة الصحية"),me.healthIssueDetails],[tr("مشكلة سفر للقوافل/الكامبات"),me.travelIssue==="none"||!me.travelIssue?tr("مفيش"):me.travelIssue==="camps_only"?tr("الكامبات بس"):me.travelIssue==="all"?tr("القوافل والكامبات"):me.travelIssue],[tr("تفاصيل مشكلة السفر"),me.travelIssueDetails]]],
      [tr("الطوارئ"),[[tr("اسم قريب الطوارئ"),me.emergencyName],[tr("صلة القرابة"),me.emergencyRelation],[tr("رقم الطوارئ"),me.emergencyPhone]]],
     ].map(([title,rows]:Pair)=>(
      <div key={title} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm shadow-sm sm:p-5">
       <h4 className="mb-2 flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-bold"><span aria-hidden className="h-5 w-1.5 rounded-full bg-[var(--teal)]"/>{tr(title)}</h4>
       <div className="divide-y divide-[var(--border)]/60">
       {rows.filter(([,v]:Pair)=>v!==undefined&&v!==null&&v!=="").map(([k,v]:Pair)=><p key={k} className="flex items-start gap-2.5 py-2.5 leading-relaxed first:pt-1 last:pb-0"><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-alt)] text-[var(--accent)]"><Icon d={rowIcon(k)}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-[var(--dim)]">{tr(k)}</span><strong className="block break-words" dir={/موبايل|إيميل|طوارئ|تاريخ/.test(k)?"ltr":undefined} style={/موبايل|إيميل|طوارئ|تاريخ/.test(k)?{textAlign:isEn()?"left":"right"}:undefined}>{tr(v)}</strong></span></p>)}
       </div>
      </div>))}
     <p className="text-sm text-[var(--dim)]">{tr("سجل تقديمك بيظهر في تبويب القوافل والفعاليات جنب كل فعالية قدمت فيها.")}</p></div>;})()}
   {tab==="events"&&home.events.length===0&&<p className="text-sm text-[var(--dim)]">{tr("مفيش إعلامات أو فعاليات معلنة دلوقتي.")}</p>}
  </div></>}
 </section>;
}

function MfaCard({token,admin,onChange}:{token:string;admin:Row|null;onChange:()=>void}){
 const [setup,setSetup]=useState<Row|null>(null);const [code,setCode]=useState("");const [recovery,setRecovery]=useState<string[]>([]);const [err,setErr]=useState("");const [password,setPassword]=useState("");
 const run=async(fn:()=>Promise<void>)=>{try{setErr("");await fn();}catch(e){setErr(e instanceof Error?e.message:tr("حصلت مشكلة."));}};
 return <div className="grid gap-3 rounded-2xl border border-[var(--border)] p-4">
  <strong>{tr("التحقق بخطوتين لحسابك")} {admin?.mfaEnabled?tr("✅ مفعّل"):""}</strong>
  <p className="text-sm text-[var(--dim)]">{tr("طبقة حماية تانية: حتى لو الباسورد اتسرق، الدخول محتاج كود من تطبيق المصادقة على موبايلك (Google Authenticator أو أي تطبيق TOTP).")}</p>
  {err&&<p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{tr(err)}</p>}
  {!admin?.mfaEnabled&&!setup&&<><input value={password} onChange={e=>setPassword(e.target.value)} type="password" dir="ltr" className={inputCls} placeholder={tr("الباسورد الحالي")}/><button type="button" className={btnPrimary} onClick={()=>void run(async()=>setSetup(await mfaSetup(token,password)))}>{tr("فعّل التحقق بخطوتين")}</button></>}
  {setup&&!recovery.length&&<>
   <p className="text-sm">{tr("افتح تطبيق المصادقة وضيف حساب يدوي بالمفتاح ده، وبعدين اكتب الكود اللي هيظهر:")}</p>
   <code dir="ltr" className="break-all rounded-xl bg-black/5 p-3 text-center font-bold">{setup.secret}</code>
   <a dir="ltr" className="break-all text-sm underline" href={setup.otpauth}>{tr("فتح في تطبيق المصادقة")}</a>
   <input value={code} onChange={e=>setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" dir="ltr" className={inputCls} placeholder="123456"/>
   <button type="button" className={btnPrimary} onClick={()=>void run(async()=>{const r=await mfaConfirm(token,code,password);setRecovery(r.recoveryCodes);onChange();})}>{tr("تأكيد التفعيل")}</button>
  </>}
  {recovery.length>0&&<div className="grid gap-2"><strong>{tr("أكواد الاسترداد — احفظها في مكان آمن، كل كود بيشتغل مرة واحدة:")}</strong>
   <code dir="ltr" className="grid gap-1 rounded-xl bg-black/5 p-3 text-center font-bold">{recovery.map(c=><span key={c}>{c}</span>)}</code></div>}
  {admin?.mfaEnabled&&<div className="grid gap-2">
   <input value={password} onChange={e=>setPassword(e.target.value)} type="password" dir="ltr" className={inputCls} placeholder={tr("الباسورد الحالي")}/>
   <input value={code} onChange={e=>setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" dir="ltr" className={inputCls} placeholder={tr("كود التحقق")}/>
   <button type="button" className={btnGhost} onClick={()=>{if(confirm(tr("إيقاف التحقق بخطوتين؟")))void run(async()=>{await mfaDisable(token,password,code);onChange();});}}>{tr("إيقاف التحقق بخطوتين")}</button>
  </div>}
 </div>;
}

type FilterOption = { value: string; label: string; count?: number; disabled?: boolean; note?: string };
// منتقي بشكل الموقع بدل قائمة المتصفح الأصلية: زرار + Bottom Sheet كحلي/تركوازي.
// بيشتغل متحكَّم فيه (value/onChange) أو جوه فورم (name/defaultValue + حقل مخفي لقيم FormData).
function FilterPicker({ label, title, value, defaultValue, name, id, required, placeholder, describedBy, options, onChange, searchable = false }: {
 label: string; title: string; value?: string; defaultValue?: string; name?: string; id?: string;
 required?: boolean; placeholder?: string; describedBy?: string;
 options: FilterOption[]; onChange?: (v: string, form: HTMLFormElement | null) => void; searchable?: boolean;
}) {
 const [open, setOpen] = useState(false);
 const [filter, setFilter] = useState("");
 const [inner, setInner] = useState(defaultValue ?? "");
 const current = value !== undefined ? value : inner;
 const triggerRef = useRef<HTMLButtonElement>(null);
 const hiddenRef = useRef<HTMLInputElement>(null);
 const selected = options.find(o => o.value === current);
 const shown = filter.trim() ? options.filter(o => o.label.includes(filter.trim()) || tr(o.label).toLowerCase().includes(filter.trim().toLowerCase())) : options;
 useEffect(() => {
  if (!open) return;
  const prev = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); triggerRef.current?.focus(); } };
  document.addEventListener("keydown", onKey);
  return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
 }, [open ]);
 // form.reset() يرجّع المنتقي لقيمته الافتراضية زي الـselect الأصلي
 useEffect(() => {
  const form = hiddenRef.current?.form;
  if (!form || value !== undefined) return;
  const onReset = () => setTimeout(() => setInner(defaultValue ?? ""), 0);
  form.addEventListener("reset", onReset);
  return () => form.removeEventListener("reset", onReset);
 }, [defaultValue, value]);
 const pick = (o: FilterOption) => {
  if (o.disabled) return;
  // بلّغ الفورم بالتغيير قبل تحديث الحالة (حفظ مسودة التسجيل بيسمع onChange على الفورم،
  // وReact بيتجاهل الحدث لو القيمة ما اتغيرتش في متتبعه، فبنحطها بالـsetter الأصلي)
  const hidden = hiddenRef.current;
  if (hidden) {
   Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set?.call(hidden, o.value);
   hidden.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if (value === undefined) setInner(o.value);
  setOpen(false); setFilter("");
  onChange?.(o.value, triggerRef.current?.form ?? null);
  triggerRef.current?.focus();
 };
 return <span className="relative block min-w-0">
  {name && <input ref={hiddenRef} type="text" name={name} value={current} required={required} readOnly tabIndex={-1} aria-hidden="true"
   className="pointer-events-none absolute inset-0 h-full w-full opacity-0"/>}
  <button ref={triggerRef} type="button" id={id} aria-label={tr(label)} aria-describedby={describedBy} aria-haspopup="listbox" aria-expanded={open}
   className={`${inputCls} relative flex min-w-0 items-center justify-between gap-2 px-3 text-start`}
   onClick={() => setOpen(true)}>
   <span className="flex min-w-0 items-center gap-1.5">
    <span className={`truncate ${selected ? "" : "text-[var(--dim)]"}`}>{tr(selected?.label ?? placeholder ?? label)}</span>
    {selected?.count !== undefined && <span className="shrink-0 rounded-full bg-[var(--brand-100)] px-1.5 text-xs font-bold text-[var(--brand-700)]">{selected.count}</span>}
   </span>
   <svg className="shrink-0 text-[var(--dim)]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
  </button>
  {open && createPortal(<div className="fixed inset-0 z-[120]" role="dialog" aria-modal="true" aria-label={tr(title)}>
   <button type="button" aria-label={tr("إغلاق")} className="absolute inset-0 h-full w-full cursor-default bg-[#04101f]/60 backdrop-blur-[2px]" onClick={() => { setOpen(false); setFilter(""); }}/>
   <div className="filter-sheet absolute inset-x-0 bottom-0 mx-auto flex max-h-[82dvh] w-full max-w-lg flex-col rounded-t-[26px] border border-[var(--border)] bg-[var(--surface)] shadow-[0_-18px_50px_-20px_rgba(1,42,85,0.65)]">
    <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-[var(--border)]" aria-hidden="true"/>
    <div className="flex items-center justify-between gap-2 px-5 pb-2 pt-3">
     <strong className="text-lg">{tr(title)}</strong>
     <button type="button" aria-label={tr("إغلاق القائمة")} className="grid h-9 w-9 place-items-center rounded-full border border-[var(--border)] text-lg font-bold leading-none text-[var(--dim)] hover:text-[var(--accent)]" onClick={() => { setOpen(false); setFilter(""); triggerRef.current?.focus(); }}>×</button>
    </div>
    {searchable && <div className="px-5 pb-2">
     <input autoFocus className={`${inputCls} qw-search text-start`} type="search" aria-label={trf("دور في {0}", tr(title))} placeholder={tr("دور هنا…")} value={filter} onChange={e => setFilter(e.target.value)}/>
    </div>}
    <div role="listbox" aria-label={tr(title)} className="min-h-0 overflow-y-auto px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
     {shown.map(o => {
      const active = o.value === current && !!selected;
      return <button key={o.value || "__empty"} type="button" role="option" aria-selected={active} disabled={o.disabled} onClick={() => pick(o)}
       className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-3 text-start text-base transition ${o.disabled ? "cursor-not-allowed font-medium text-[var(--dim)] opacity-60" : active ? "bg-[var(--teal-soft)] font-bold text-[var(--teal-dark)]" : "font-medium text-[var(--text)] hover:bg-[var(--surface-alt)]"}`}>
       <span className="flex min-w-0 items-center gap-2">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${active ? "bg-[var(--teal)] text-white" : "border border-[var(--border)] text-transparent"}`} aria-hidden="true">
         <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
        </span>
        <span className="truncate">{tr(o.label)}</span>
        {o.note && <span className="shrink-0 rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-xs font-bold text-[var(--dim)]">{tr(o.note)}</span>}
       </span>
       {o.count !== undefined && <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${active ? "bg-[var(--teal)] text-white" : "bg-[var(--brand-100)] text-[var(--brand-700)]"}`}>{o.count}</span>}
      </button>;
     })}
     {shown.length === 0 && <p className="px-3 py-6 text-center text-sm text-[var(--dim)]">{tr("مفيش اختيار بالاسم ده.")}</p>}
    </div>
   </div>
  </div>, document.body)}
 </span>;
}


// إرسال إشعار يدوي (حكاية/تبرع/فعالية) — صلاحية كاملة بس، والسيرفر بيفرضها كمان
function PushBroadcastCard({ token }: { token: string }) {
 const [topic,setTopic]=useState("stories");
 const [title,setTitle]=useState(""); const [text,setText]=useState(""); const [url,setUrl]=useState("");
 const [stats,setStats]=useState<Record<string,{total:number;volunteers:number;visitors:number}>|null>(null);
 const [confirming,setConfirming]=useState(false); const [sending,setSending]=useState(false);
 const [result,setResult]=useState(""); const [err,setErr]=useState("");
 useEffect(()=>{let live=true;fetchPushStats(token).then(r=>{if(live)setStats(r.topics);}).catch(()=>{});return ()=>{live=false;};},[token]);
 const audience=stats?.[topic];
 const topicLabel=topic==="stories"?tr("حكايات القوافل"):topic==="donations"?tr("حملات التبرع"):tr("الفعاليات");
 const send=async()=>{
  if(sending)return; setSending(true); setErr(""); setResult("");
  try{
   const r=await sendPushBroadcast(token,{topic,title:title.trim(),body:text.trim(),url:url.trim()||undefined});
   setResult(trf("اتبعت الإشعار: وصل {0} من {1}{2}{3}.", r.sent, r.audience, r.failed?trf("، وفشل {0}", r.failed):"", r.removed?trf("، واتنضف {0} اشتراك ميت", r.removed):""));
   setTitle(""); setText(""); setUrl(""); setConfirming(false);
   fetchPushStats(token).then(r2=>setStats(r2.topics)).catch(()=>{});
  }catch(e){setErr(e instanceof Error?e.message:tr("حصلت مشكلة في إرسال الإشعار."));}
  finally{setSending(false);}
 };
 return <div className="grid gap-3 rounded-2xl border border-[var(--border)] p-4">
  <div><strong className="inline-flex items-center gap-1.5"><Icon d={ICONS.bell} size={18} />{tr("إرسال إشعار")}</strong>
   <p className="mt-0.5 text-sm text-[var(--dim)]">{tr("إشعار يوصل موبايلات المشتركين في الموضوع ده: متطوعين فعّلوا الإشعارات وزوار اشتركوا من الموقع.")}</p></div>
  <FilterPicker label={tr("موضوع الإشعار")} title={tr("موضوع الإشعار")} value={topic} onChange={v=>{setTopic(v);setConfirming(false);}} options={[
   {value:"stories",label:tr("حكايات القوافل"),count:stats?.stories?.total},
   {value:"donations",label:tr("حملات التبرع"),count:stats?.donations?.total},
   {value:"events",label:tr("الفعاليات"),count:stats?.events?.total}]}/>
  <input className={inputCls} placeholder={tr("عنوان الإشعار")} maxLength={80} value={title} onChange={e=>{setTitle(e.target.value);setConfirming(false);}}/>
  <textarea className={inputCls} placeholder={tr("نص الإشعار القصير")} rows={2} maxLength={240} value={text} onChange={e=>{setText(e.target.value);setConfirming(false);}}/>
  <input className={inputCls} placeholder={tr("لينك اختياري (https://… أو #stories)")} dir="ltr" value={url} onChange={e=>{setUrl(e.target.value);setConfirming(false);}}/>
  <p aria-live="polite" className="px-1 text-xs font-medium text-[var(--dim)]">
   {audience?trf("هيوصل لـ {0} مشترك ({1} متطوع + {2} زائر) في موضوع {3}.", audience.total, audience.volunteers, audience.visitors, tr(topicLabel)):tr("بنجيب عدد المشتركين…")}</p>
  {err&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">⚠ {err}</p>}
  {result&&<p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">✓ {tr(result)}</p>}
  {!confirming
   ?<button type="button" className={btnPrimary} disabled={title.trim().length<3||text.trim().length<3||!audience?.total} onClick={()=>setConfirming(true)}>{tr("مراجعة قبل الإرسال")}</button>
   :<div className="grid gap-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm">
     <p><strong>{title.trim()}</strong><span className="block text-[var(--dim)]">{text.trim()}</span></p>
     <p className="font-bold">{trf("هيتبعت دلوقتي لـ {0} مشترك في {1}. متأكد؟", audience?.total, tr(topicLabel))}</p>
     <div className="flex flex-wrap gap-2">
      <button type="button" className={btnPrimary} disabled={sending} aria-busy={sending} onClick={()=>void send()}>{sending?tr("بنبعت…"):tr("أيوه، ابعت الإشعار")}</button>
      <button type="button" className={btnGhost} disabled={sending} onClick={()=>setConfirming(false)}>{tr("لأ، ارجع عدّل")}</button>
     </div></div>}
 </div>;
}

function AdminPanel({ onLogout }: { onLogout?: () => void } = {}){
 const [token,setToken]=useState(()=>currentToken("admin")||"cookie");
 const [tab,setTab]=useState("volunteers"); const [error,setError]=useState(""); const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
 const [volunteers,setVolunteers]=useState<AdminVolunteer[]>([]); const [status,setStatus]=useState(""); const [q,setQ]=useState(""); const [committee,setCommittee]=useState(""); const [committeeCounts,setCommitteeCounts]=useState<Record<string,number>>({}); const [admin,setAdmin]=useState<Row|null>(()=>{const v=safeStoredJson<Row|null>("qwafel-admin-profile",null);return isPlainObject(v)?v:null;}); const [cadre,setCadre]=useState<Row[]>([]); const [editCadre,setEditCadre]=useState<Row|null>(null);
 const [content,setContent]=useState<{events:Row[];announcements:Row[];polls:Row[]}>({events:[],announcements:[],polls:[]}); const [feedback,setFeedback]=useState<Row[]>([]); const [editRequests,setEditRequests]=useState<Row[]>([]);
 const [apps,setApps]=useState<Record<number,Row[]>>({}); const [roleReset,setRoleReset]=useState(0); const [editEvent,setEditEvent]=useState<Row|null>(null); const [selectedVolunteerId,setSelectedVolunteerId]=useState<number|null>(null); const [selectedEventId,setSelectedEventId]=useState<number|null>(null); const [selectedPhotos,setSelectedPhotos]=useState<Row|null>(null);
 const [statusChoice,setStatusChoice]=useState<Record<number,string>>(()=>{const v=safeStoredJson<Record<number,string>>("qwafel-admin-status-choice",{});return isPlainObject(v)?v:{};});
 const [showScopeNotice,setShowScopeNotice]=useState(()=>{try{const at=Number(localStorage.getItem("qwafel-admin-scope-notice-at")||0);return !at||Date.now()-at>7*24*60*60*1000;}catch{return false;}});
 const dismissScopeNotice=()=>{setShowScopeNotice(false);try{localStorage.setItem("qwafel-admin-scope-notice-at",String(Date.now()));}catch{}};
 const [searching,setSearching]=useState(false); const firstFilterRef=useRef(true);
 const loadVolunteers=async(st=status,qq=q,com=committee,t=token)=>keepScroll(async()=>{setSearching(true);try{const v=await fetchAdminVolunteers(t,st,qq,com);setVolunteers(v.volunteers);setCommitteeCounts(v.committeeCounts||{});}catch(e){setError(e instanceof Error?e.message:tr("حصلت مشكلة في البحث."));}finally{setSearching(false);}});
 useEffect(()=>{if(firstFilterRef.current){firstFilterRef.current=false;return;}const id=setTimeout(()=>{void loadVolunteers(status,q,committee);},350);return ()=>clearTimeout(id);},[q,status,committee]);
 async function load(t=token){return keepScroll(async()=>{setBusy(true);try{
   const [me,v,c,f,er]=await Promise.all([fetchAdminMe(t),fetchAdminVolunteers(t,status,q,committee),fetchAdminContent(t).catch(()=>({events:[],announcements:[],polls:[]})),fetchFeedback(t).catch(()=>({feedback:[]})),fetchProfileEditRequests(t).catch(()=>({requests:[]}))]);
   setAdmin(me.admin); localStorage.setItem('qwafel-admin-profile',JSON.stringify(me.admin));
   setVolunteers(v.volunteers);setCommitteeCounts(v.committeeCounts||{});setContent(c);setFeedback(f.feedback);setEditRequests(er.requests);
   if(me.admin.role==='board'&&me.admin.scopeAll){const cd=await fetchCadre(t);setCadre(cd.cadre);}else setCadre([]);
 }catch(e){if(t==="cookie")setToken("");setError(e instanceof Error?e.message:tr("حصلت مشكلة."));}finally{setBusy(false);}});}
 useEffect(()=>{void load(token);},[]);
 const [acting,setActing]=useState(false); const actingRef=useRef(false);
 const act=async(fn:()=>Promise<unknown>,ok:string)=>{if(actingRef.current)return;actingRef.current=true;setActing(true);setError("");try{await fn();setMsg(ok);await load();}catch(e){setError(e instanceof Error?e.message:tr("حصلت مشكلة."));}finally{actingRef.current=false;setActing(false);}};
 if(!token)return <form className="grid gap-4 pt-6" onSubmit={async e=>{e.preventDefault();setBusy(true);const fd=new FormData(e.currentTarget);
   try{const r=await loginAdmin(String(fd.get("email")),String(fd.get("password")),String(fd.get("mfaCode")||""));await persistSession(r.token,"admin");localStorage.setItem("qwafel-admin-profile",JSON.stringify(r.admin));setAdmin(r.admin);setToken(r.token);window.dispatchEvent(new CustomEvent("qwafel-auth",{detail:{type:"admin"}}));void load(r.token);}
   catch(err){setError(err instanceof Error?err.message:tr("بيانات الدخول مش صحيحة."));}finally{setBusy(false);}}}>
  <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">{tr("دخول الإدارة")}</h3>
  <p className="mt-1 text-sm text-[var(--dim)]">{tr("للقادة والبورد بس، مش للمتطوعين.")}</p>
  {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">⚠ {tr(error)}</p>}
  <div><label className={labelCls} htmlFor="admin-email">{tr("الإيميل")}</label><input id="admin-email" name="email" type="email" required className={inputCls} autoComplete="username"/></div>
  <div><label className={labelCls} htmlFor="admin-password">{tr("الباسورد")}</label><input id="admin-password" name="password" type="password" required className={inputCls} autoComplete="current-password" dir="ltr"/></div>
  <div><label className={labelCls} htmlFor="admin-mfa">{tr("كود التحقق بخطوتين (لو مفعّله)")}</label><input id="admin-mfa" name="mfaCode" inputMode="numeric" autoComplete="one-time-code" className={inputCls} dir="ltr" placeholder="123456"/></div>
  <button disabled={busy} aria-busy={busy} className={btnPrimary}>{busy?tr("بنراجع…"):tr("دخول الأدمن")}</button></form>;
 const download=(name:string,text:string,type:string)=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();};
 return <section className="qw-admin pb-28 pt-6" aria-label={tr("لوحة الأدمن")}>
  <div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-[family-name:var(--font-display)] text-3xl font-bold">{tr("لوحة الإدارة")}</h2>{admin&&<p className="mt-0.5 max-w-[70vw] truncate text-xs font-medium text-[var(--dim)]" title={`${admin.name} · ${tr(admin.roleLabel)}${admin.committee?` · ${tr(admin.committee)}`:""}`}>{admin.name} · {tr(admin.roleLabel)}{admin.committee&&admin.committee!=="الموارد البشرية (HR)"?` · ${tr(admin.committee)}`:""}</p>}</div>
   <button type="button" aria-label={tr("خروج")} title={tr("خروج")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--accent)] transition hover:border-red-300 hover:text-red-600" onClick={()=>{void logoutApi(token).catch(()=>{});localStorage.removeItem("qwafel-admin-token");sessionWindow().__qwafelAdminToken="";localStorage.removeItem("qwafel-admin-profile");setAdmin(null);setToken("");onLogout?.();}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></button></div>
  {acting&&<p role="status" className="mt-3 rounded-xl bg-[var(--surface-alt)] p-3 text-sm font-bold text-[var(--accent)]">{tr("بننفذ طلبك… استنى لحظة.")}</p>}
  {msg&&<p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">✓ {tr(msg)}</p>}
  {error&&<p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">⚠ {tr(error)}</p>}
  {showScopeNotice&&<div role="note" className="mt-3 flex items-start justify-between gap-3 rounded-xl bg-[var(--surface-alt)] p-3 text-sm text-[var(--dim)]"><p>{tr("بورد HR وليدر الفرع ونوابه يشوفوا كل حاجة. بورد أي لجنة تانية مسؤول عن لجنته بس: متطوعينها وتسجيلاتها في القوافل ويقبلها.")}</p><button type="button" aria-label={tr("إغلاق التنبيه")} title={tr("إغلاق")} className="shrink-0 rounded-full px-2 text-lg font-bold leading-none text-[var(--accent)]" onClick={dismissScopeNotice}>×</button></div>}
  <BottomNav primary="volunteers" tab={tab} onChange={(k)=>{setTab(k);setSelectedVolunteerId(null);setSelectedEventId(null);setSelectedPhotos(null);}} items={[["volunteers",tr("المتطوعين"),ICONS.users,volunteers.length],["editRequests",tr("طلبات التعديل"),ICONS.pencil,editRequests.length],["events",tr("الفعاليات"),ICONS.calendar],...(admin?.scopeAll?[["announcements",tr("الإعلانات"),ICONS.bell],["polls",tr("الاستطلاعات"),ICONS.chart],["feedback",tr("الاقتراحات"),ICONS.message,feedback.length]] as [string,string,string,number?][]:[]),...(admin?.role==="board"&&admin?.scopeAll?[["cadre",tr("الكادر"),ICONS.shield,cadre.length] as [string,string,string,number]]:[]),...(admin?.scopeAll?[["export",tr("تصدير"),ICONS.download]] as [string,string,string,number?][]:[])]}/>
  <div className="mt-5 grid gap-3">
  {tab==="volunteers"&&(()=>{const selected=volunteers.find((v:Row)=>v.id===selectedVolunteerId); const decided=selected?(statusChoice[selected.id]||(selected.status==="approved"||selected.status==="rejected"?selected.status:null)):null; const rememberChoice=(st:string)=>{if(!selected)return;const next={...statusChoice,[selected.id]:st};setStatusChoice(next);try{localStorage.setItem("qwafel-admin-status-choice",JSON.stringify(next));}catch{}}; const chooseStatus=(st:string,ok:string)=>{if(!selected)return;void act(async()=>{await setVolunteerStatus(token,selected.id,st);rememberChoice(st);},ok);}; return selected?<>
   <button type="button" className={btnGhost} onClick={()=>{setSelectedVolunteerId(null);setSelectedPhotos(null);}}>{tr("← رجوع لقائمة المتطوعين")}</button>
   <article className="rounded-2xl border border-[var(--border)] p-4">
    <div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">{selected.name}</h3>
    <p className="mt-1 text-sm text-[var(--dim)]">{tr(selected.committee)} · <span dir="ltr">{selected.phone}</span></p></div>
    <span className="text-sm font-bold">{selected.status==="approved"?tr("مقبول"):selected.status==="suspended"?tr("موقوف"):selected.status==="rejected"?tr("مرفوض"):tr("قيد المراجعة")}</span></div>
    <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">{[[tr("الإيميل"),selected.email],[tr("تاريخ الميلاد"),selected.birth_date],[tr("الجنسية"),selected.nationality],[tr("المحافظة"),selected.governorate],[tr("العنوان"),selected.address],[tr("الكلية والفرقة"),selected.college],[tr("التيشيرت"),selected.tshirt],[tr("الإتاحة"),selected.availability],[tr("الخبرة"),selected.experience],[tr("عايز يتعلم"),selected.wants_to_learn],[tr("الأهداف"),selected.goals],[tr("عرف عننا منين"),selected.heard_from],[tr("مشكلة صحية"),selected.has_health_issue?tr("أيوه"):tr("لا")],[tr("تفاصيل الصحة"),selected.health_issue_details],[tr("مشكلة سفر"),selected.travel_issue],[tr("تفاصيل السفر"),selected.travel_issue_details],[tr("قريب الطوارئ"),selected.emergency_name],[tr("صلة القرابة"),selected.emergency_relation],[tr("رقم الطوارئ"),selected.emergency_phone],[tr("تاريخ التسجيل"),selected.created_at]].filter(([,x]:Pair)=>x).map(([k,x]:Pair)=><p key={k} className="rounded-xl bg-[var(--surface-alt)] p-3"><strong>{tr(k)}:</strong> {tr(x)}</p>)}</div>
    <div className="mt-4 grid gap-3 rounded-2xl bg-[var(--surface-alt)] p-4">
     <div className="flex flex-wrap items-center gap-3"><AdminRating value={selected.rating} onRate={rating=>void act(()=>setVolunteerRating(token,selected.id,rating),tr("اتحفظ التقييم."))}/><span className="text-sm font-bold">{trf("عدد المشاركات: {0}", selected.participation_count??0)}</span></div>
     <form key={`${selected.id}-${selected.admin_note||""}`} className="grid gap-2" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);void act(()=>setVolunteerNote(token,selected.id,String(fd.get("note")||"")),tr("اتحفظ الموقف."));}}>
      <label className={labelCls} htmlFor="admin-volunteer-note">{tr("موقف")}</label>
      <textarea id="admin-volunteer-note" name="note" rows={3} defaultValue={selected.admin_note||""} className={inputCls} placeholder={tr("اكتب موقف عن المتطوع…")}/>
      <button className={btnPrimary}>{tr("حفظ الموقف")}</button>
     </form>
     <div className="rounded-xl bg-[var(--surface)] p-3 text-sm"><strong>{tr("الحضور والعقوبة:")}</strong> {trf("مرات الغياب {0}", selected.absence_count??0)} · {penaltyText(selected)}{selected.bannedEvents?.length?trf(" · الفعاليات المحظورة: {0}", selected.bannedEvents.map((e:Row)=>e.title).join(tr("، "))):""}
      {((selected.absence_count||0)>0||selected.status==="suspended"||(selected.ban_events_remaining||0)>0)&&<button type="button" className={`${btnGhost} mr-2`} onClick={()=>{if(confirm(tr("رفع الحظر/الإيقاف وتصفير عدّاد الغياب؟")))void act(()=>resetVolunteerPenalty(token,selected.id),tr("اترفع الحظر/الإيقاف واتصفّر عدّاد الغياب."));}}>{tr("رفع الحظر/الإيقاف")}</button>}
     </div>
     <p className="text-xs text-[var(--dim)]">{tr("التقييم والموقف للإدارة بس، ومش بيظهروا للمتطوع. الحظر والإيقاف بيظهروا للمتطوع.")}</p>
    </div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
     {[[tr("صورة البطاقة"),selectedPhotos?.idPhoto],[tr("الصورة الشخصية"),selectedPhotos?.personalPhoto]].map(([label,src]:Pair)=>(
      <div key={label} className="rounded-2xl border border-[var(--border)] p-3">
       <strong className="mb-2 block">{tr(label)}</strong>
       {src?<img src={src} alt={tr(label)} className="max-h-80 w-full rounded-xl object-contain bg-[var(--surface-alt)]"/>:<p className="text-sm text-[var(--dim)]">{selectedPhotos?tr("مفيش صورة مرفوعة."):tr("بنحمّل الصور…")}</p>}
      </div>))}
    </div>
    <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm font-bold text-amber-900">
     {tr("الانترفيو:")} {selected.interview_status==="attended"?tr("حضر الانترفيو ✓"):selected.interview_status==="skip_approved"?tr("اتخطى باعتماد الأدمن ✓"):selected.interview_status==="skip_pending"?tr("متطوع قديم طالب تخطي — مستني اعتمادك"):selected.interview_status==="required"?tr("متطوع جديد — لازم يسجل في انترفيو آخر سبت من الشهر ويحضره قبل أي تقديم"):tr("مش مطلوب (متطوع من قبل النظام)")}
     {selected.is_returning_volunteer?tr(" · علّم في التسجيل إنه متطوع قديم وحضر قبل كده"):""}
     <div className="mt-3 flex flex-wrap gap-2">
      {selected.interview_status==="skip_pending"&&<button type="button" className={btnPrimary} onClick={()=>void act(()=>setVolunteerInterview(token,selected.id,"skip_approve"),tr("اتعتمد تخطي الانترفيو والحساب اتعتمد."))}>{tr("اعتماد تخطي الانترفيو")}</button>}
      {selected.interview_status!=="attended"&&<button type="button" className={btnGhost} onClick={()=>void act(()=>setVolunteerInterview(token,selected.id,"attended"),tr("اتسجل حضور الانترفيو والحساب اتعتمد."))}>{tr("حضر الانترفيو")}</button>}
      {selected.interview_status!=="required"&&<button type="button" className={btnGhost} onClick={()=>void act(()=>setVolunteerInterview(token,selected.id,"required"),tr("بقى مطلوب منه يحضر الانترفيو."))}>{tr("طلب الانترفيو")}</button>}
     </div>
    </div>
    {admin?.role==="board"&&admin?.scopeAll&&<form key={`${selected.id}-${selected.admin_role||""}-${selected.admin_board_rank||""}-${selected.admin_committee||""}`} className="mt-4 grid gap-3 rounded-2xl border border-[var(--border)] p-4" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const board=fd.get("board")==="board";void act(()=>setVolunteerRole(token,selected.id,board,String(fd.get("rank")||"leader"),String(fd.get("committee")||"")),tr("اتحفظ الدور."));}}>
     <label className="grid gap-1">{tr("الدور")}
      <FilterPicker label={tr("الدور")} title={tr("الدور")} name="board" defaultValue={selected.admin_role?"board":"volunteer"} onChange={(v,f)=>{const extra=f?.querySelector("[data-board-extra]") as HTMLElement|null;if(extra)extra.style.display=v==="board"?"grid":"none";}} options={[{value:"volunteer",label:tr("متطوع عادي")},{value:"board",label:tr("بورد")}]}/></label>
     <div data-board-extra className="grid gap-3 sm:grid-cols-2" style={{display:selected.admin_role?"grid":"none"}}>
      <label className="grid gap-1">{tr("ليدر ولا نائب؟")}
       <FilterPicker label={tr("ليدر ولا نائب؟")} title={tr("ليدر ولا نائب؟")} name="rank" defaultValue={selected.admin_board_rank||"leader"} options={[{value:"leader",label:tr("ليدر")},{value:"deputy",label:tr("نائب")}]}/></label>
      <label className="grid gap-1">{tr("يمسك لجنة إيه؟")}
       <FilterPicker label={tr("يمسك لجنة إيه؟")} title={tr("يمسك لجنة إيه؟")} name="committee" searchable defaultValue={selected.admin_committee||selected.committee||""} options={[{value:"",label:tr("ليدر الفرع / نائب"),note:tr("يشوف كل حاجة")},...COMMITTEES.filter(c=>c!=="أخرى").map(c=>({value:c,label:c,note:c==="الموارد البشرية (HR)"?tr("يشوف كل حاجة"):undefined}))]}/></label>
     </div>
     <button className={btnPrimary}>{tr("حفظ الدور")}</button>
    </form>}
    <div className="mt-4 flex flex-wrap gap-2">
     {(!decided||decided==="approved")&&<button type="button" className={btnPrimary} disabled={decided==="approved"} onClick={()=>chooseStatus("approved",tr("اتعتمد."))}>{tr("اعتماد")}{decided==="approved"?" ✓":""}</button>}
     {(!decided||decided==="rejected")&&<button type="button" className={btnGhost} disabled={decided==="rejected"} onClick={()=>chooseStatus("rejected",tr("اترفض."))}>{tr("رفض")}{decided==="rejected"?" ✓":""}</button>}
     {(!decided||decided==="pending")&&<button type="button" className={btnGhost} disabled={decided==="pending"} onClick={()=>chooseStatus("pending",tr("رجع قيد المراجعة."))}>{tr("قيد المراجعة")}{decided==="pending"?" ✓":""}</button>}
     <button type="button" className={btnGhost} onClick={()=>void act(async()=>{await setVolunteerStatus(token,selected.id,"suspended");if(decided)rememberChoice(decided);},tr("اتوقف الحساب."))}>{tr("إيقاف الحساب")}</button>
     {admin?.role==="board"&&admin?.committee==="الموارد البشرية (HR)"&&<button type="button" className={btnGhost} onClick={()=>{const p=prompt(tr("باسورد مؤقت جديد للمتطوع (6 على الأقل)"));if(p)void act(()=>resetVolunteerPassword(token,selected.id,p),tr("اتعمل باسورد مؤقت."));}}>{tr("باسورد مؤقت")}</button>}
     {admin?.scopeAll&&!selected.admin_role&&<button type="button" data-hold title={tr("دوس مطولًا للتأكيد")} className={btnGhost} onClick={()=>{if(confirm(tr("حذف الحساب ده نهائيًا بكل بياناته؟")))void act(async()=>{await deleteVolunteer(token,selected.id);setSelectedVolunteerId(null);setSelectedPhotos(null);},tr("اتحذف الحساب."));}}>{tr("حذف الحساب")}</button>}
    </div>
   </article>
  </>:<>
   <div className="grid gap-2">
    <div className="relative">
     <input className={`${inputCls} qw-search min-w-0 ps-11 pe-11 text-start`} type="search" aria-label={tr("بحث بالاسم أو الرقم أو اللجنة")} placeholder={tr("دور بالاسم أو الرقم أو اللجنة")} value={q} onChange={e=>setQ(e.target.value)}/>
     <svg className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></svg>
     {q&&<button type="button" aria-label={tr("مسح البحث")} title={tr("مسح")} className="absolute end-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-lg font-bold leading-none text-[var(--dim)] hover:text-[var(--accent)]" onClick={()=>setQ("")}>×</button>}
    </div>
    <div className="grid grid-cols-2 gap-2">
     <FilterPicker label={tr("فلترة بالحالة")} title={tr("الحالة")} value={status} onChange={setStatus} options={[{value:"",label:tr("كل الحالات")},{value:"pending",label:tr("قيد المراجعة")},{value:"approved",label:tr("مقبول")},{value:"rejected",label:tr("مرفوض")},{value:"suspended",label:tr("موقوف")}]}/>
     <FilterPicker label={tr("فلترة باللجنة")} title={tr("اللجنة")} value={committee} onChange={setCommittee} searchable options={[{value:"",label:tr("كل اللجان")},...COMMITTEES.map(c=>({value:c,label:c,count:committeeCounts[c]||0}))]}/>
    </div>
    <p aria-live="polite" className="px-1 text-xs font-medium text-[var(--dim)]">{searching?tr("بندور…"):trf("{0} متطوع", volunteers.length)}</p>
   </div>
   {volunteers.map((v:Row)=><button key={v.id} type="button" onClick={async()=>{setSelectedVolunteerId(v.id);setSelectedPhotos(null);try{setSelectedPhotos(await fetchAdminVolunteerPhotos(token,v.id));}catch{setSelectedPhotos({});}}} className="w-full rounded-2xl border border-[var(--border)] p-4 text-start transition hover:border-[var(--brand-500)]/60 hover:bg-[var(--surface-alt)]">
    <strong className="block">{v.name}</strong>
    <span className="mt-1 block text-sm text-[var(--dim)]">{tr(v.committee)} · <span dir="ltr">{v.phone}</span>{v.admin_role?tr(" · بورد"):""}{v.interview_status==="required"?tr(" · مستني الانترفيو"):v.interview_status==="skip_pending"?tr(" · طلب تخطي انترفيو"):""}</span>
   </button>)}
  </>;})()}
  {tab==="events"&&selectedEventId!==null&&(()=>{const e=content.events.find((x:Row)=>x.id===selectedEventId);return e?<EventDetails event={e} applicants={apps[e.id]||[]} onBack={()=>setSelectedEventId(null)}
    actions={admin?.scopeAll?<><button type="button" className={btnPrimary} onClick={()=>{setEditEvent(e);setSelectedEventId(null);window.scrollTo({top:0,behavior:"smooth"});}}><Icon d={ICONS.pencil} size={18} />{tr("تعديل الفعالية")}</button><button data-hold title={tr("دوس مطولًا للتأكيد")} className={btnGhost} onClick={()=>{if(confirm(tr("حذف الفعالية وطلباتها؟")))void act(async()=>{await adminDelete(token,"events",e.id);setSelectedEventId(null);},tr("اتحذفت."));}}>{tr("حذف")}</button></>:null}
    attendanceActions={(a:Row,started:boolean)=><>
      <button type="button" disabled={!started} className={a.attendance==="present"?btnPrimary:btnGhost} onClick={()=>void act(async()=>{await setApplicationAttendance(token,a.id,"present");const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},tr("اتسجل إنه جه."))}>{tr("✓ جه")}</button>
      <button type="button" disabled={!started} className={a.attendance==="absent"?btnPrimary:btnGhost} onClick={()=>{if(confirm(tr("تسجيل غياب؟ أول غياب بيحظر فعاليتين، وتكراره بيوقف الحساب.")))void act(async()=>{await setApplicationAttendance(token,a.id,"absent");const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},tr("اتسجل إنه ما جاش واتطبقت القاعدة."));}}>{tr("✕ ما جاش")}</button>
      {a.attendance&&<button type="button" disabled={!started} className={btnGhost} onClick={()=>void act(async()=>{await setApplicationAttendance(token,a.id,null);const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},tr("اتمسح تسجيل الحضور."))}>{tr("مسح")}</button>}
    </>}
    applicantActions={(a:Row)=><>{admin?.scopeAll&&<span className="flex flex-wrap gap-1"><FilterPicker key={`${a.id}-${a.event_role||""}-${roleReset}`} label={tr("دوره في الإيفنت")} title={tr("دوره في الإيفنت")} defaultValue={a.event_role||""} onChange={v=>{const role=v||null;const committee=role&&role!=="event_leader"?(prompt(tr("يمسك لجنة إيه في الإيفنت؟ اكتب اسم اللجنة"),a.event_committee||a.committee||"")||""):undefined;if(role&&role!=="event_leader"&&!committee){setRoleReset(r=>r+1);return;}void act(async()=>{await setApplicationEventRole(token,a.id,role,committee);const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},tr("اتحفظ دوره في الإيفنت."));}} options={[{value:"",label:tr("متطوع عادي في الإيفنت")},{value:"event_leader",label:tr("ليدر الإيفنت")},{value:"committee_leader",label:tr("ليدر لجنة في الإيفنت")},{value:"committee_deputy",label:tr("نائب لجنة في الإيفنت")}]}/></span>}<AdminRating value={a.rating} onRate={rating=>void act(async()=>{await setVolunteerRating(token,a.volunteer_id,rating);const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},tr("اتحفظ التقييم."))}/>{["approved","rejected","pending"].map(st=><button type="button" key={st} className={btnGhost} onClick={()=>void act(async()=>{await setApplicationStatus(token,a.id,st);const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));},tr("اتحدثت الحالة."))}>{st==="approved"?tr("اعتماد"):st==="rejected"?tr("رفض"):tr("مراجعة")}</button>)}</>}
   />:null;})()}
  {tab==="events"&&selectedEventId===null&&<>
   {admin?.scopeAll&&<><div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] p-4 text-sm"><span><strong>{tr("إيميلات الموافقة والشهادات")}</strong><span className="block text-[var(--dim)]">{tr("الإيميلات بتتجهز تلقائيًا — الإرسال لسه مش مفعّل.")}</span></span>
   <button type="button" className={btnGhost} onClick={()=>void act(async()=>{const r=await processEmailOutbox(token) as Row;if(!r.configured)throw new Error(tr("الإرسال لسه مش مفعّل، الإيميلات بتتجهز وتستنى التفعيل."));},tr("اتعالجت قائمة الإيميلات."))}>{tr("معالجة الإيميلات دلوقتي")}</button></div>
   <form key={editEvent?.id||"new"} className="grid gap-3 rounded-2xl border border-[var(--border)] p-4 sm:grid-cols-2" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;const fd=new FormData(form);const d:Row=Object.fromEntries(fd.entries());try{await adminSaveEvent(token,{...d,id:editEvent?.id,capacity:d.capacity?Number(d.capacity):null});setMsg(editEvent?tr("اتعدلت الفعالية ✓"):tr("اتحفظت الفعالية ✓"));setError("");setEditEvent(null);form.reset();await load();}catch(err){setError(err instanceof Error?err.message:tr("حصلت مشكلة في حفظ الفعالية."));}}}>
    <strong className="sm:col-span-2">{editEvent?trf("تعديل فعالية: {0}", editEvent.title):tr("فعالية أو قافلة جديدة")}</strong>
    <input name="title" required defaultValue={editEvent?.title||""} className={inputCls} placeholder={tr("العنوان")}/>
    <FilterPicker label={tr("نوع الفعالية")} title={tr("نوع الفعالية")} name="kind" defaultValue={editEvent?.kind||"convoy"} options={Object.entries(KIND_LABELS).map(([k,t])=>({value:k,label:t}))}/>
    <label className="grid gap-1 text-sm font-semibold">{tr("تاريخ البداية")}<input name="date" type="date" required defaultValue={editEvent?.date||""} className={inputCls}/></label>
    <label className="grid gap-1 text-sm font-semibold">{tr("تاريخ النهاية (لو أكتر من يوم)")}<input name="end_date" type="date" defaultValue={editEvent?.end_date||editEvent?.date||""} className={inputCls}/></label>
    <input name="time" defaultValue={editEvent?.time||""} className={inputCls} placeholder={tr("الوقت")}/>
    <input name="location" defaultValue={editEvent?.location||""} className={inputCls} placeholder={tr("المكان")}/>
    <input name="capacity" type="number" min="1" defaultValue={editEvent?.capacity||""} className={inputCls} placeholder={tr("العدد المطلوب")}/>
    <textarea name="description" defaultValue={editEvent?.description||""} className={`${inputCls} sm:col-span-2`} placeholder={tr("الوصف")}/>
    <button type="button" className={btnPrimary}>{editEvent?tr("حفظ التعديل"):tr("حفظ")}</button>{editEvent&&<button type="button" className={btnGhost} onClick={()=>setEditEvent(null)}>{tr("إلغاء التعديل")}</button>}
   </form></>}
   {content.events.map((e:Row)=><article key={e.id} role="button" tabIndex={0} onClick={async()=>{const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));setSelectedEventId(e.id);window.scrollTo({top:0,behavior:"smooth"});}} onKeyDown={ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();(ev.currentTarget as HTMLElement).click();}}} className="cursor-pointer rounded-2xl border border-[var(--border)] p-4 transition hover:border-[var(--brand-500)]/60 hover:bg-[var(--surface-alt)]">
    <strong>{e.title}</strong><p className="text-sm text-[var(--dim)]">{kindLabel(e.kind,isEn())} · {dateRangeLabel(e.date,e.end_date)} · {trf("{0} مقبول · {1} قيد المراجعة", e.approvedCount, e.pendingCount)}</p>
    <div className="mt-2 flex flex-wrap gap-2">
     {admin?.scopeAll&&<button type="button" className={btnPrimary} onClick={ev=>{ev.stopPropagation();setEditEvent(e);window.scrollTo({top:0,behavior:"smooth"});}}><Icon d={ICONS.pencil} size={18} />{tr("تعديل الفعالية")}</button>}
     <button type="button" className={btnGhost} onClick={async ev=>{ev.stopPropagation();const r=await fetchApplications(token,e.id);setApps(prev=>({...prev,[e.id]:r.applications}));setSelectedEventId(e.id);}}>{tr("المتقدمين")}</button>
     {admin?.scopeAll&&<button type="button" data-hold title={tr("دوس مطولًا للتأكيد")} className={btnGhost} onClick={ev=>{ev.stopPropagation();if(confirm(tr("حذف الفعالية وطلباتها؟")))void act(()=>adminDelete(token,"events",e.id),tr("اتحذفت."));}}>{tr("حذف")}</button>}</div>
    {(apps[e.id]||[]).map((a:Row)=><div key={a.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-alt)] p-3 text-sm">
      <span>{a.name} · {tr(a.committee)} · <span dir="ltr">{a.phone}</span> · {eventStatusLabel(a.status)}</span>
      <span className="flex gap-1">{["approved","rejected","pending"].map(st=><button type="button" key={st} className={btnGhost} onClick={()=>void act(async()=>{await setApplicationStatus(token,a.id,st);const r=await fetchApplications(token,e.id);setApps({...apps,[e.id]:r.applications});},tr("اتحدثت الحالة."))}>{st==="approved"?tr("اعتماد"):st==="rejected"?tr("رفض"):tr("مراجعة")}</button>)}</span></div>)}
   </article>)}
  </>}
  {tab==="announcements"&&admin?.scopeAll&&<>
   <PushBroadcastCard token={token}/>
   <form className="grid gap-3 rounded-2xl border border-[var(--border)] p-4" onSubmit={e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget).entries());void act(()=>adminCreateAnnouncement(token,d),tr("اتنشر الإعلان."));e.currentTarget.reset();}}>
    <input name="title" required className={inputCls} placeholder={tr("عنوان الإعلان")}/>
    <textarea name="body" required rows={4} className={inputCls} placeholder={tr("نص الإعلان")}/>
    <FilterPicker label={tr("الإعلان يروح لمين؟")} title={tr("الإعلان يروح لمين؟")} name="audience" searchable defaultValue="all" options={[{value:"all",label:tr("كل المتطوعين")},...COMMITTEES.map(c=>({value:c,label:c}))]}/>
    <button className={btnPrimary}>{tr("نشر")}</button></form>
   {content.announcements.map((a:Row)=><article key={a.id} className="rounded-2xl border border-[var(--border)] p-4"><strong>{a.title}</strong>
    <p className="text-sm text-[var(--dim)]">{a.body} · {a.audience==="all"?tr("الكل"):tr(a.audience)}</p>
    <button type="button" data-hold title={tr("دوس مطولًا للتأكيد")} className={`${btnGhost} mt-2`} onClick={()=>void act(()=>adminDelete(token,"announcements",a.id),tr("اتحذف."))}>{tr("حذف")}</button></article>)}
  </>}
  {tab==="polls"&&<>
   <form className="grid gap-3 rounded-2xl border border-[var(--border)] p-4" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);void act(()=>adminCreatePoll(token,{question:fd.get("question"),options:String(fd.get("options")).split("\n")}),tr("اتعمل الاستطلاع."));e.currentTarget.reset();}}>
    <input name="question" required className={inputCls} placeholder={tr("سؤال الاستطلاع")}/>
    <textarea name="options" required rows={4} className={inputCls} placeholder={tr("كل اختيار في سطر\nاختيار 1\nاختيار 2")}/>
    <button className={btnPrimary}>{tr("إنشاء")}</button></form>
   {content.polls.map((p:Row)=><article key={p.id} className="rounded-2xl border border-[var(--border)] p-4"><strong>{p.question}</strong>
    <p className="text-sm text-[var(--dim)]">{p.options.map((o:Row)=>`${o.label}: ${o.votes}`).join(" · ")}</p>
    <div className="mt-2 flex gap-2"><button type="button" className={btnGhost} onClick={()=>void act(()=>adminPollStatus(token,p.id,p.status==="open"?"closed":"open"),tr("اتحدث."))}>{p.status==="open"?tr("قفل"):tr("فتح")}</button>
    <button type="button" data-hold title={tr("دوس مطولًا للتأكيد")} className={btnGhost} onClick={()=>void act(()=>adminDelete(token,"polls",p.id),tr("اتحذف."))}>{tr("حذف")}</button></div></article>)}
  </>}
  {tab==="editRequests"&&(editRequests.length?editRequests.map((r:Row)=>{const FIELD_LABELS:Record<string,string>={name:tr("الاسم"),birth_date:tr("تاريخ الميلاد"),phone:tr("رقم الموبايل"),email:tr("الإيميل"),nationality:tr("الجنسية"),governorate:tr("المحافظة"),address:tr("العنوان"),college:tr("الكلية والفرقة"),committee:tr("اللجنة"),experience:tr("الخبرة"),tshirt:tr("التيشيرت"),wants_to_learn:tr("عايز يتعلم"),heard_from:tr("عرف عننا منين"),emergency_name:tr("قريب الطوارئ"),emergency_relation:tr("صلة القرابة"),emergency_phone:tr("رقم الطوارئ"),availability:tr("الإتاحة"),has_health_issue:tr("مشكلة صحية"),health_issue_details:tr("تفاصيل الصحة"),travel_issue:tr("مشكلة سفر"),travel_issue_details:tr("تفاصيل السفر"),goals:tr("الأهداف"),id_photo:tr("صورة البطاقة"),personal_photo:tr("الصورة الشخصية")};return <article key={r.id} className="rounded-2xl border border-[var(--border)] p-4">
    <strong>{r.volunteerName}</strong><p className="text-sm text-[var(--dim)]">{tr(r.volunteerCommittee)} · <span dir="ltr">{r.volunteerPhone}</span> · {r.volunteerEmail}</p>
    <div className="mt-3 grid gap-2 text-sm">{Object.entries(r.changes||{}).map(([k,x]:[string,unknown])=><p key={k} className="rounded-xl bg-[var(--surface-alt)] p-3"><strong>{FIELD_LABELS[k]||k}:</strong> {k==="has_health_issue"?(x?tr("أيوه"):tr("لا")):tr(String(x??""))}</p>)}</div>
    <div className="mt-3 flex flex-wrap gap-2">
     <button type="button" className={btnPrimary} onClick={()=>void act(()=>decideProfileEdit(token,r.id,"approve"),tr("اتنفذ التعديل ✓"))}>{tr("موافقة وتنفيذ")}</button>
     <button type="button" className={btnGhost} onClick={()=>void act(()=>decideProfileEdit(token,r.id,"reject"),tr("اترفض طلب التعديل."))}>{tr("رفض")}</button>
    </div></article>;})
   :<p className="rounded-2xl border border-[var(--border)] p-4 text-sm text-[var(--dim)]">{tr("مفيش طلبات تعديل بيانات مستنية موافقة.")}</p>)}
  {tab==="feedback"&&feedback.map((f:Row)=><article key={f.id} className="rounded-2xl border border-[var(--border)] p-4">
    <strong>{f.kind==="complaint"?tr("شكوى"):tr("اقتراح")} — {f.name}</strong><p className="text-sm text-[var(--dim)]">{tr(f.committee)} · <span dir="ltr">{f.phone}</span></p><p className="mt-1">{f.message}</p></article>)}
  {tab==="cadre"&&admin?.role==="board"&&admin?.scopeAll&&<>
   <form key={editCadre?.id||"new"} className="grid gap-3 rounded-2xl border border-[var(--border)] p-4 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();const d:Row=Object.fromEntries(new FormData(e.currentTarget).entries());void act(()=>saveCadre(token,{...d,id:editCadre?.id}),tr("اتحفظ الكادر."));setEditCadre(null);e.currentTarget.reset();}}>
    <strong className="sm:col-span-2">{editCadre?tr("تعديل كادر"):tr("إضافة كادر")}</strong>
    <input name="name" required defaultValue={editCadre?.name||""} className={inputCls} placeholder={tr("الاسم")}/>
    <input name="email" type="email" required defaultValue={editCadre?.email||""} className={inputCls} placeholder={tr("الإيميل")}/>
    <FilterPicker label={tr("دور الكادر")} title={tr("دور الكادر")} name="role" defaultValue={editCadre?.role||"project"} options={[{value:"project",label:tr("قائد الإيفنت"),note:tr("لجنته بس")},{value:"board",label:tr("بورد"),note:tr("لجنته بس، وHR ومن غير لجنة يشوف الكل")}]}/>
    <FilterPicker label={tr("لجنة الكادر")} title={tr("لجنة الكادر")} name="committee" searchable defaultValue={editCadre?.committee||""} options={[{value:"",label:tr("من غير لجنة"),note:tr("ليدر فرع / نائب")},...COMMITTEES.map(c=>({value:c,label:c}))]}/>
    {admin?.committee==="الموارد البشرية (HR)"?<input name="password" type="password" className={inputCls} placeholder={editCadre?tr("باسورد جديد (اختياري)"):tr("الباسورد")} dir="ltr"/>:<p className="text-sm text-[var(--dim)]">{tr("تعيين وتغيير باسورد الكادر من بورد HR بس.")}</p>}
    <button type="button" className={btnPrimary}>{editEvent?tr("حفظ التعديل"):tr("حفظ")}</button>{editCadre&&<button type="button" className={btnGhost} onClick={()=>setEditCadre(null)}>{tr("إلغاء التعديل")}</button>}
   </form>
   {cadre.map((c:Row)=><article key={c.id} className="rounded-2xl border border-[var(--border)] p-4">
    <div className="flex flex-wrap justify-between gap-2"><strong>{c.name}</strong><span className="text-sm font-bold">{tr(c.roleLabel)}</span></div>
    <p className="text-sm text-[var(--dim)]">{c.email}{c.committee?` · ${tr(c.committee)}`:tr(" · ليدر فرع / نائب")}</p>
    <div className="mt-2 flex flex-wrap gap-2"><button type="button" className={btnGhost} onClick={()=>setEditCadre(c)}>{tr("تعديل")}</button>
    <button type="button" data-hold title={tr("دوس مطولًا للتأكيد")} className={btnGhost} onClick={()=>{if(confirm(tr("حذف الكادر ده؟")))void act(()=>deleteCadre(token,c.id),tr("اتحذف الكادر."));}}>{tr("حذف")}</button></div>
   </article>)}
  </>}
  {tab==="export"&&<><MfaCard token={token} admin={admin} onChange={()=>void load()}/><div className="grid gap-3 rounded-2xl border border-[var(--border)] p-4">
    <p className="text-sm text-[var(--dim)]">{tr("نسخة احتياطية وقائمة متطوعين، من غير باسوردات أو هاشات أو صور مستندات.")}</p>
    <button type="button" className={btnPrimary} onClick={async()=>download("qwafel-backup.json",JSON.stringify(await fetchExport(token),null,2),"application/json")}>{tr("تنزيل نسخة JSON")}</button>
    <button type="button" className={btnGhost} onClick={()=>{const rows=[[tr("الاسم"),tr("الموبايل"),tr("الإيميل"),tr("اللجنة"),tr("الحالة")],...volunteers.map((v:Row)=>[v.name,v.phone,v.email,v.committee,v.status])];
      download("volunteers.csv","\ufeff"+rows.map(r=>r.map((x:Row)=>`"${String(x??"").replaceAll('"','""')}"`).join(",")).join("\n"),"text/csv");}}>{tr("تنزيل المتطوعين Excel/CSV")}</button>
  </div></>}
  </div>
 </section>;
}
