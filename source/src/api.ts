import { API_BASE_URL } from "./config";
import { tr } from "./i18n";

export type VolunteerProfile = {
  name: string; phone: string; email: string; committee: string;
  birthDate?: string; nationality?: string; governorate?: string; address?: string;
  college?: string; experience?: string; tshirt?: string; wantsToLearn?: string;
  heardFrom?: string; availability?: string; hasHealthIssue?: boolean;
  healthIssueDetails?: string; travelIssue?: string; travelIssueDetails?: string;
  goals?: string; emergencyName?: string; emergencyRelation?: string;
  emergencyPhone?: string; createdAt?: string; personalPhoto?: string | null;
  status: "pending" | "approved" | "rejected" | "suspended"; statusLabel: string;
  isReturningVolunteer?: boolean;
  interviewStatus?: "required" | "skip_pending" | "skip_approved" | "attended" | "exempt";
  interviewRequired?: boolean; nextInterviewDate?: string;
  absenceCount?: number; banEventsRemaining?: number; bannedEvents?: {id:number;title:string;date:string;end_date?:string|null}[]; penaltyLabel?: string;
  rankLabel?: string; isBoard?: boolean;
  isCommitteeBoard?: boolean; boardCommittee?: string | null;
};
export type CommitteeVolunteer = { id:number; name:string; phone:string; committee:string; status:string; interviewStatus?:string; age?:number|null; governorate?:string|null; college?:string|null; availability?:string|null; experience?:string|null; tshirt?:string|null; participationCount?:number; absenceCount?:number; banEventsRemaining?:number; createdAt?:string|null; boardRank?:string|null };
export type AdminVolunteer = Record<string, any> & { id:number; name:string; phone:string; email:string; committee:string; status:string; created_at:string };
export type AdminProfile={id:number;name:string;email:string;role:'board'|'project';roleLabel:string;committee?:string|null;mfaEnabled?:boolean;scopeAll?:boolean;hasVolunteer?:boolean};

async function call<T>(path: string, init: RequestInit = {}, timeoutMs = 25000): Promise<T> {
  if (!API_BASE_URL) throw new Error(tr("ربط قاعدة البيانات لسه ما اتفعّلش. الإدارة بتجهزه دلوقتي."));
  let res: Response;
  // مهلة زمنية لكل طلب عشان الزر ما يفضلش واقف على «بنبعت…» لو النت علّق.
  const doFetch = async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(`${API_BASE_URL}${path}`, {
        credentials: 'include',
        ...init,
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json", ...(init.headers || {}) },
      });
    } finally { clearTimeout(timer); }
  };
  try {
    res = await doFetch();
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError")
      throw new Error(tr("الاتصال طول زيادة والطلب ما كملش. اتأكد من النت وجرّب تاني، ولو كنت بتسجل جرّب تسجيل الدخول برقمك الأول يمكن تسجيلك وصل."));
    // إعادة محاولة واحدة للطلبات الآمنة (قراءة أو سميع) لو الاتصال وقع لحظيًا
    const safeRetry = !init.method || init.method === "GET" || path.startsWith("/api/ai/");
    if (!safeRetry) throw new Error(tr("الاتصال بالسيرفر وقع. اتأكد من النت وجرّب تاني."));
    await new Promise((r) => setTimeout(r, 800));
    try { res = await doFetch(); }
    catch { throw new Error(tr("الاتصال بالسيرفر وقع. اتأكد من النت وجرّب تاني.")); }
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) throw new Error(tr(json?.error || "حصلت مشكلة، جرّب تاني."));
  return json.data as T;
}
const post = (path: string, data: unknown, timeoutMs?: number) => call(path, { method: "POST", body: JSON.stringify(data) }, timeoutMs);
const auth = (token: string): Record<string,string> => token && token !== 'cookie' ? { Authorization: `Bearer ${token}` } : {};

export type RegisterInput = Record<string, string>;
export const trackMetric=(event:string,source:string)=>{void post("/api/metrics/event",{event,source}).catch(()=>{});};
export const registerVolunteer = (input: RegisterInput) => post("/api/register", input, 90000) as Promise<{ token: string; profile: VolunteerProfile }>;
export const loginVolunteer = (identifier: string, password: string) =>
  post("/api/login", { identifier, password }) as Promise<{ token: string; profile: VolunteerProfile }>;
// افتراضيًا خفيف من غير صورة؛ الصورة بطلب صريح لوحدها عشان الدخول ما يعلّقش.
export const fetchMe = (token: string, light = true) => call(light ? "/api/me?light=1" : "/api/me?photo=1", { headers: auth(token) }) as Promise<{ profile: VolunteerProfile }>;
export const fetchMyPhoto = (token: string) => call("/api/me?photo=1", { headers: auth(token) }) as Promise<{ profile: VolunteerProfile }>;
// طلب تعديل بيانات المتطوع: بيروح للإدارة وما بيتنفذش غير بموافقتها (مهلة أطول عشان رفع الصور)
export const updateMyProfile = (token: string, data: Record<string, unknown>) =>
  call("/api/me", { method: "PATCH", headers: auth(token), body: JSON.stringify(data) }, 90000) as Promise<{ profile: VolunteerProfile; editRequest: { status: string; fields: string[] } | null; message: string }>;
export const fetchProfileEditRequests=(token:string)=>call("/api/admin/profile-edit-requests",{headers:auth(token)}) as Promise<{requests:Record<string,unknown>[]}>;
// بورد اللجنة يشوف متطوعين لجنته من جوه بوابته، من غير صفحة إدارية تانية.
export const fetchMyCommitteeVolunteers=(token:string,q="")=>call(`/api/my-committee/volunteers?q=${encodeURIComponent(q)}`,{headers:auth(token)}) as Promise<{committee:string;volunteers:CommitteeVolunteer[]}>;
export const decideProfileEdit=(token:string,id:number,action:"approve"|"reject")=>call("/api/admin/profile-edit-requests",{method:"PATCH",headers:auth(token),body:JSON.stringify({id,action})});
export const loginAdmin = (email: string, password: string, mfaCode = "") =>
  post("/api/admin/login", { email, password, mfaCode }) as Promise<{ token: string; admin: AdminProfile }>;
export const mfaSetup=(token:string,password:string)=>postAuth(token,"/api/admin/mfa/setup",{password}) as Promise<{secret:string;otpauth:string}>;
export const mfaConfirm=(token:string,code:string,password:string)=>postAuth(token,"/api/admin/mfa/confirm",{code,password}) as Promise<{enabled:boolean;recoveryCodes:string[]}>;
export const mfaDisable=(token:string,password:string,code:string)=>postAuth(token,"/api/admin/mfa/disable",{password,code});
export const fetchAdminMe=(token:string)=>call('/api/admin/me',{headers:auth(token)}) as Promise<{admin:AdminProfile}>;
export const fetchAdminVolunteers = (token: string, status = "", q = "", committee="") =>
  call(`/api/admin/volunteers?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}&committee=${encodeURIComponent(committee)}`, { headers: auth(token) }) as Promise<{ volunteers: AdminVolunteer[]; committeeCounts:Record<string,number> }>;
export const fetchAdminVolunteerPhotos=(token:string,id:number)=>call(`/api/admin/volunteers/photos?id=${id}`,{headers:auth(token)}) as Promise<{idPhoto:string|null;personalPhoto:string|null}>;
export const fetchCadre=(token:string)=>call('/api/admin/cadre',{headers:auth(token)}) as Promise<{cadre:AdminProfile[]}>;
export const saveCadre=(token:string,data:Record<string,unknown>)=>call('/api/admin/cadre',{method:data.id?'PATCH':'POST',headers:auth(token),body:JSON.stringify(data)});
export const deleteCadre=(token:string,id:number)=>call('/api/admin/cadre',{method:'DELETE',headers:auth(token),body:JSON.stringify({id})});
export const setVolunteerStatus = (token: string, id: number, status: string) =>
  call("/api/admin/volunteers/status", { method: "PATCH", headers: auth(token), body: JSON.stringify({ id, status }) });
export const deleteVolunteer = (token: string, id: number) =>
  call("/api/admin/volunteers", { method: "DELETE", headers: auth(token), body: JSON.stringify({ id }) });
export const setVolunteerRole = (token: string, id: number, board: boolean, rank?: string, committee?: string) =>
  call("/api/admin/volunteers/role", { method: "PATCH", headers: auth(token), body: JSON.stringify({ id, board, rank, committee }) });
export const setVolunteerInterview = (token: string, id: number, action: "skip_approve" | "attended" | "required") =>
  call("/api/admin/volunteers/interview", { method: "PATCH", headers: auth(token), body: JSON.stringify({ id, action }) });

export type PortalEvent={id:number;title:string;kind:string;date:string;end_date?:string|null;time:string|null;location:string|null;description:string|null;capacity?:number|null;pendingCount?:number;approvedCount?:number;myStatus?:string|null;myAttendance?:string|null};
export type Announcement={id:number;title:string;body:string;audience:string;created_at:string;isRead?:number};
export type Poll={id:number;question:string;status:string;myOptionId?:number|null;options:{id:number;label:string;votes:number}[]};
export type VolunteerHome={profile:VolunteerProfile;events:PortalEvent[];announcements:Announcement[];unreadCount:number;polls:Poll[]};
export const fetchPublicHome=()=>call("/api/public/home") as Promise<{volunteerCount:number;approvedVolunteerCount?:number;branchVolunteerRecords?:number;committeeCount:number;upcomingEvents:PortalEvent[]}>;
export const fetchHome=(token:string)=>call("/api/home",{headers:auth(token)}) as Promise<VolunteerHome>;
export const applyEvent=(token:string,eventId:number)=>postAuth(token,"/api/events/apply",{eventId});
export const cancelEvent=(token:string,eventId:number)=>postAuth(token,"/api/events/cancel",{eventId});
export const votePoll=(token:string,pollId:number,optionId:number)=>postAuth(token,"/api/polls/vote",{pollId,optionId});
export const readAnnouncement=(token:string,announcementId:number)=>postAuth(token,"/api/announcements/read",{announcementId});
export const sendFeedback=(token:string,kind:string,message:string)=>postAuth(token,"/api/feedback",{kind,message});
export const logoutApi=(token:string)=>postAuth(token,"/api/logout",{});
export const exchangeSessionCookie=(token:string)=>postAuth(token,"/api/session/cookie",{});
export const switchSession=(token:string,to:"admin"|"volunteer")=>postAuth(token,"/api/session/switch",{to}) as Promise<{token:string;profile?:VolunteerProfile;admin?:AdminProfile}>;
function postAuth(token:string,path:string,data:unknown){return call(path,{method:"POST",headers:auth(token),body:JSON.stringify(data)});}
export const fetchAdminContent=(token:string)=>call("/api/admin/content",{headers:auth(token)}) as Promise<{events:PortalEvent[];announcements:Announcement[];polls:Poll[]}>;
export const adminSaveEvent=(token:string,data:Record<string,unknown>)=>call("/api/admin/events",{method:data.id?"PATCH":"POST",headers:auth(token),body:JSON.stringify(data)});
export const adminDelete=(token:string,kind:string,id:number)=>call(`/api/admin/${kind}`,{method:"DELETE",headers:auth(token),body:JSON.stringify({id})});
export const adminCreateAnnouncement=(token:string,data:Record<string,unknown>)=>postAuth(token,"/api/admin/announcements",data);
export const adminCreatePoll=(token:string,data:Record<string,unknown>)=>postAuth(token,"/api/admin/polls",data);
export const adminPollStatus=(token:string,id:number,status:string)=>call("/api/admin/polls/status",{method:"PATCH",headers:auth(token),body:JSON.stringify({id,status})});
export const fetchApplications=(token:string,eventId:number)=>call(`/api/admin/applications?eventId=${eventId}`,{headers:auth(token)}) as Promise<{applications:Record<string,unknown>[]}>;
export const setApplicationAttendance=(token:string,id:number,attendance:"present"|"absent"|null)=>call("/api/admin/applications/attendance",{method:"PATCH",headers:auth(token),body:JSON.stringify({id,attendance})});
export const resetVolunteerPenalty=(token:string,id:number)=>call("/api/admin/volunteers/penalty-reset",{method:"PATCH",headers:auth(token),body:JSON.stringify({id})});
export const setApplicationEventRole=(token:string,id:number,eventRole:string|null,committee?:string)=>call("/api/admin/applications/event-role",{method:"PATCH",headers:auth(token),body:JSON.stringify({id,eventRole,committee})});
export const setApplicationStatus=(token:string,id:number,status:string)=>call("/api/admin/applications/status",{method:"PATCH",headers:auth(token),body:JSON.stringify({id,status})});
export const resetVolunteerPassword=(token:string,id:number,password:string)=>postAuth(token,"/api/admin/volunteers/reset-password",{id,password});
export const fetchFeedback=(token:string)=>call("/api/admin/feedback",{headers:auth(token)}) as Promise<{feedback:Record<string,unknown>[]}>;
export const fetchExport=(token:string)=>call("/api/admin/export",{headers:auth(token)}) as Promise<Record<string,unknown>>;
export const setVolunteerRating=(token:string,id:number,rating:number|null)=>call("/api/admin/volunteers/rating",{method:"PATCH",headers:auth(token),body:JSON.stringify({id,rating})});
export const setVolunteerNote=(token:string,id:number,note:string)=>call("/api/admin/volunteers/note",{method:"PATCH",headers:auth(token),body:JSON.stringify({id,note})});

export const fetchPushPublicKey=()=>call("/api/push/public-key") as Promise<{publicKey:string}>;
export const subscribePush=(token:string,subscription:unknown)=>postAuth(token,"/api/push/subscribe",subscription);
export const unsubscribePush=(token:string,endpoint:string)=>postAuth(token,"/api/push/unsubscribe",{endpoint});
export const subscribePublicPush=(subscription:unknown)=>post("/api/push/subscribe-public",{...(subscription as Record<string,unknown>),topics:["stories","donations","events"]});
export const unsubscribePublicPush=(endpoint:string)=>post("/api/push/unsubscribe-public",{endpoint});
export const askAi=(messages:{role:string;content:string}[])=>post("/api/ai/chat",{messages}) as Promise<{reply:string;remainingToday?:number}>;

export const processEmailOutbox=(token:string)=>postAuth(token,"/api/admin/email/process",{});

export type PushStats={topics:Record<string,{total:number;volunteers:number;visitors:number}>};
export const fetchPushStats=(token:string)=>call("/api/admin/push/stats",{headers:auth(token)}) as Promise<PushStats>;
export const sendPushBroadcast=(token:string,data:{topic:string;title:string;body:string;url?:string})=>postAuth(token,"/api/admin/push/send",data) as Promise<{topic:string;audience:number;sent:number;failed:number;removed:number}>;
