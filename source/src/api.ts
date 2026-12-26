import { API_BASE_URL } from "./config";

export type VolunteerProfile = {
  name: string; phone: string; email: string; committee: string;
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
export const registerVolunteer = (input: RegisterInput) => post("/api/register", input) as Promise<{ profile: VolunteerProfile }>;
export const loginVolunteer = (identifier: string, password: string) =>
  post("/api/login", { identifier, password }) as Promise<{ token: string; profile: VolunteerProfile }>;
export const fetchMe = (token: string) => call("/api/me", { headers: auth(token) }) as Promise<{ profile: VolunteerProfile }>;
export const loginAdmin = (email: string, password: string) =>
  post("/api/admin/login", { email, password }) as Promise<{ token: string; admin: { name: string; email: string } }>;
export const fetchAdminVolunteers = (token: string, status = "", q = "") =>
  call(`/api/admin/volunteers?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`, { headers: auth(token) }) as Promise<{ volunteers: AdminVolunteer[] }>;
export const setVolunteerStatus = (token: string, id: number, status: string) =>
  call("/api/admin/volunteers/status", { method: "PATCH", headers: auth(token), body: JSON.stringify({ id, status }) });
