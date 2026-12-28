export type PublicEvent = {
  id: number;
  title: string;
  kind: string;
  date: string;
  end_date?: string | null;
  time: string | null;
  location: string | null;
  description: string | null;
  capacity?: number | null;
  pendingCount?: number;
  approvedCount?: number;
};

export type PublicHome = {
  committees: string[];
  volunteerCount: number;
  branchVolunteerRecords?: number;
  upcomingEvents: PublicEvent[];
};

/**
 * Public snapshot copied from the live public page on 2026-12-25.
 * It contains only the public aggregate already shown in the hero and the
 * public events list (empty at copy time) — no volunteer records.
 */
export const STATIC_PUBLIC_HOME: PublicHome = {
  committees: [],
  volunteerCount: 0,
  branchVolunteerRecords: 309,
  upcomingEvents: [],
};

/** Login input limits. */
export const FIELDS = {
  loginWithPassword: {
    identifier: { minLength: 2, maxLength: 120, required: true },
    password: { minLength: 6, maxLength: 128, required: true },
  },
} as const;

/** The branch's 14 committees, in the order of Osama's committees
 * presentation, with exploration and nutrition merged into one committee:
 * «لجنة استكشاف وتغذية». */
export const COMMITTEES = [
  "استكشاف وتغذية",
  "الدعاية",
  "العيادات",
  "مكافحة العدوى (الانفكشن)",
  "دكاترة",
  "تنظيم",
  "المعمل",
  "الصيدلية",
  "التوعية والفحص المبدئي",
  "الميديا",
  "حفلة الأطفال (كيدزينيا)",
  "الورشة",
  "الأسنان",
  "الموارد البشرية (HR)",
  "أخرى",
];

/** لجان مكتملة: التسجيل الجديد فيها مقفول (المتطوعين الحاليين ما يتأثروش) */
export const FULL_COMMITTEES = ["العيادات", "دكاترة", "الموارد البشرية (HR)"];

/** الأنواع اللي تظهر للزائر برا البوابة بس: كامبات وقوافل وحفلات (نشاط) وكورسات (تدريب).
 * الانترفيو والاجتماعات داخلية وما تظهرش برا. */
export const PUBLIC_EVENT_KINDS = ["camp", "convoy", "activity", "training"];

export const KIND_LABELS: Record<string, string> = {
  convoy: "قافلة طبية",
  camp: "كامب",
  training: "تدريب",
  activity: "نشاط",
  meeting: "اجتماع",
  interview: "مقابلة",
};

export const STATUS_LABELS: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};

export const inputCls =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-base text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--brand-500)] focus:outline-none focus:ring-[3px] focus:ring-[var(--brand-500)]/15";

export const labelCls =
  "mb-1.5 block text-sm font-semibold text-[var(--text)]";

export const btnPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-base font-semibold text-[var(--on-accent)] shadow-[0_10px_22px_-14px_rgba(1,58,117,0.95)] transition hover:bg-[var(--brand-700)] disabled:cursor-not-allowed disabled:opacity-50";

export const btnAmber =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--teal)] px-5 py-2.5 text-base font-semibold text-white transition hover:bg-[var(--teal-dark)] disabled:cursor-not-allowed disabled:opacity-50";

export const btnGhost =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--accent)] transition hover:border-[var(--brand-500)] hover:bg-[var(--brand-50)] disabled:cursor-not-allowed disabled:opacity-50";

export const cardCls =
  "rounded-[18px] border border-[var(--border)]/70 bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(1,42,85,0.06)]";

export const chipCls =
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold";

/** "2026-12-11" → "الجمعة 11 ديسمبر 2026" (Gregorian, Arabic month names). */
export function formatDateAr(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat("ar-EG-u-nu-latn-ca-gregory", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

/** Event date range: one day, or "من ... إلى ..." for multi-day events. */
export function formatDateRangeAr(start: string, end?: string | null): string {
  if (!end || end === start) return formatDateAr(start);
  const a = new Date(`${start}T00:00:00`);
  const b = new Date(`${end}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return `${start} – ${end}`;
  const day = new Intl.DateTimeFormat("ar-EG-u-nu-latn-ca-gregory", { day: "numeric" });
  const dayMonth = new Intl.DateTimeFormat("ar-EG-u-nu-latn-ca-gregory", { day: "numeric", month: "long" });
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
    return `${day.format(a)} – ${formatDateAr(end)}`;
  }
  if (a.getFullYear() === b.getFullYear()) {
    return `${dayMonth.format(a)} – ${formatDateAr(end)}`;
  }
  return `${formatDateAr(start)} – ${formatDateAr(end)}`;
}

/** ISO instant → "11 ديسمبر 2026" for announcement timestamps. */
export function formatInstantAr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("ar-EG-u-nu-latn-ca-gregory", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

/** Today as a YYYY-MM-DD string in Africa/Cairo, for past/upcoming splits. */
export function todayCairo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
