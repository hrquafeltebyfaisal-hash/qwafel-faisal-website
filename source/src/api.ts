import { API_BASE_URL } from "./config";

export type VolunteerProfile = {
  name: string; phone: string; email: string; committee: string;
  birthDate?: string; nationality?: string; governorate?: string; address?: string;
  college?: string; experience?: string; tshirt?: string; wantsToLearn?: string;
  heardFrom?: string; availability?: string; hasHealthIssue?: boolean;
  healthIssueDetails?: string; travelIssue?: string; travelIssueDetails?: string;
  goals?: string; emergencyName?: string; emergencyRelation?: string;
  emergencyPhone?: string; createdAt?: string;
  status: "pending" | "approved" | "rejected"; statusLabel: string;
};
export type AdminVolunteer = {
  id: number; name: string; phone: string; email: string; committee: string;
  college?: string; governorate?: string; address?: string; status: string; created_at: string;
  emergency_name?: string; emergency_phone?: string;
};

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_BASE_URL) throw new Error("ربط قاعدة البيانات لسه ما اتفعّلش. الإدارة بتجهزه دلوقتي.");
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) throw new Error(json?.error || "حصلت مشكلة، جرّب تاني.");
  return json.data as T;
}
const post = (path: string, data: unknown) => call(path, { method: "POST", body: JSON.stringify(data) });
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export type RegisterInput = Record<string, string>;
export const registerVolunteer = (input: RegisterInput) => post("/api/register", input) as Promise<{ token: string; profile: VolunteerProfile }>;
export const loginVolunteer = (identifier: string, password: string) =>
  post("/api/login", { identifier, password }) as Promise<{ token: string; profile: VolunteerProfile }>;
export const fetchMe = (token: string) => call("/api/me", { headers: auth(token) }) as Promise<{ profile: VolunteerProfile }>;
export const loginAdmin = (email: string, password: string) =>
  post("/api/admin/login", { email, password }) as Promise<{ token: string; admin: { name: string; email: string } }>;
export const fetchAdminVolunteers = (token: string, status = "", q = "") =>
  call(`/api/admin/volunteers?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`, { headers: auth(token) }) as Promise<{ volunteers: AdminVolunteer[] }>;
export const setVolunteerStatus = (token: string, id: number, status: string) =>
  call("/api/admin/volunteers/status", { method: "PATCH", headers: auth(token), body: JSON.stringify({ id, status }) });

export type PortalEvent={id:number;title:string;kind:string;date:string;time:string|null;location:string|null;description:string|null;capacity:number|null;pendingCount:number;approvedCount:number;myStatus?:string|null};
export type Announcement={id:number;title:string;body:string;audience:string;created_at:string;isRead?:number};
export type Poll={id:number;question:string;status:string;myOptionId?:number|null;options:{id:number;label:string;votes:number}[]};
export type VolunteerHome={profile:VolunteerProfile;events:PortalEvent[];announcements:Announcement[];unreadCount:number;polls:Poll[]};
export const fetchPublicHome=()=>call("/api/public/home") as Promise<{volunteerCount:number;committeeCount:number;upcomingEvents:PortalEvent[]}>;
export const fetchHome=(token:string)=>call("/api/home",{headers:auth(token)}) as Promise<VolunteerHome>;
export const applyEvent=(token:string,eventId:number)=>postAuth(token,"/api/events/apply",{eventId});
export const cancelEvent=(token:string,eventId:number)=>postAuth(token,"/api/events/cancel",{eventId});
export const votePoll=(token:string,pollId:number,optionId:number)=>postAuth(token,"/api/polls/vote",{pollId,optionId});
export const readAnnouncement=(token:string,announcementId:number)=>postAuth(token,"/api/announcements/read",{announcementId});
export const sendFeedback=(token:string,kind:string,message:string)=>postAuth(token,"/api/feedback",{kind,message});
export const logoutApi=(token:string)=>postAuth(token,"/api/logout",{});
function postAuth(token:string,path:string,data:unknown){return call(path,{method:"POST",headers:auth(token),body:JSON.stringify(data)});}
export const fetchAdminContent=(token:string)=>call("/api/admin/content",{headers:auth(token)}) as Promise<{events:PortalEvent[];announcements:Announcement[];polls:Poll[]}>;
export const adminSaveEvent=(token:string,data:Record<string,unknown>)=>call("/api/admin/events",{method:data.id?"PATCH":"POST",headers:auth(token),body:JSON.stringify(data)});
export const adminDelete=(token:string,kind:string,id:number)=>call(`/api/admin/${kind}`,{method:"DELETE",headers:auth(token),body:JSON.stringify({id})});
export const adminCreateAnnouncement=(token:string,data:Record<string,unknown>)=>postAuth(token,"/api/admin/announcements",data);
export const adminCreatePoll=(token:string,data:Record<string,unknown>)=>postAuth(token,"/api/admin/polls",data);
export const adminPollStatus=(token:string,id:number,status:string)=>call("/api/admin/polls/status",{method:"PATCH",headers:auth(token),body:JSON.stringify({id,status})});
export const fetchApplications=(token:string,eventId:number)=>call(`/api/admin/applications?eventId=${eventId}`,{headers:auth(token)}) as Promise<{applications:any[]}>;
export const setApplicationStatus=(token:string,id:number,status:string)=>call("/api/admin/applications/status",{method:"PATCH",headers:auth(token),body:JSON.stringify({id,status})});
export const resetVolunteerPassword=(token:string,id:number,password:string)=>postAuth(token,"/api/admin/volunteers/reset-password",{id,password});
export const fetchFeedback=(token:string)=>call("/api/admin/feedback",{headers:auth(token)}) as Promise<{feedback:any[]}>;
export const fetchExport=(token:string)=>call("/api/admin/export",{headers:auth(token)}) as Promise<any>;
