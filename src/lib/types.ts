export type UserRole = "user" | "agent" | "admin";

export type TicketStatus = "new" | "in_progress" | "waiting_user" | "resolved";

export type TicketPriority = "low" | "medium" | "high" | "critical";

export type TicketCategory =
  | "network"
  | "hardware"
  | "software"
  | "access"
  | "security"
  | "communications";

export type TicketEventType =
  | "created"
  | "status_changed"
  | "assigned"
  | "priority_changed"
  | "comment"
  | "internal_note"
  | "resolved";

export type ReportPeriod = "daily" | "weekly" | "monthly" | "yearly";

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  department: string;
  jobTitle?: string;
  specialties: TicketCategory[];
  isOnline: boolean;
  avatarColor: string;
}

export interface TicketEvent {
  id: string;
  ticketId: string;
  actorId: string | null;
  actorName: string;
  actorRole?: UserRole;
  eventType: TicketEventType;
  body?: string;
  meta?: Record<string, string>;
  isInternal: boolean;
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketCode: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  department: string;
  createdBy: string;
  creatorName: string;
  creatorEmail: string;
  assignedTo: string | null;
  slaDueAt: string;
  firstResponseAt?: string | null;
  resolvedAt?: string | null;
  aiSuggestedCategory?: TicketCategory | null;
  aiSuggestedPriority?: TicketPriority | null;
  aiConfidence?: number | null;
  aiSummary?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AITriageResult {
  category: TicketCategory;
  priority: TicketPriority;
  confidence: number;
  estimatedHours: number;
  suggestedAgentId: string | null;
  suggestedAgentName: string | null;
  summary: string;
  draftReply: string;
  reasons: string[];
  duplicateTicket: {
    id: string;
    ticketCode: string;
    title: string;
    similarity: number;
  } | null;
  provider: "local-rules" | "openai";
}

export interface CreateTicketInput {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  department: string;
  assignedTo?: string | null;
  aiSuggestedCategory?: TicketCategory | null;
  aiSuggestedPriority?: TicketPriority | null;
  aiConfidence?: number | null;
  aiSummary?: string | null;
}

export const TICKET_STATUSES: TicketStatus[] = [
  "new",
  "in_progress",
  "waiting_user",
  "resolved",
];

export const STATUS_META: Record<
  TicketStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    stepIndex: number;
    badgeClass: string;
    dotClass: string;
    columnAccent: string;
  }
> = {
  new: {
    label: "جدید / ثبت شده",
    shortLabel: "جدید",
    description: "در انتظار بررسی اولیه و ارجاع به کارشناس",
    stepIndex: 0,
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    dotClass: "bg-slate-500",
    columnAccent: "bg-slate-400",
  },
  in_progress: {
    label: "در حال بررسی",
    shortLabel: "در حال بررسی",
    description: "کارشناس در حال تشخیص و رفع مشکل است",
    stepIndex: 1,
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    dotClass: "bg-blue-600",
    columnAccent: "bg-blue-600",
  },
  waiting_user: {
    label: "منتظر پاسخ کاربر",
    shortLabel: "منتظر کاربر",
    description: "نیاز به اطلاعات تکمیلی یا تأیید کاربر",
    stepIndex: 2,
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
    columnAccent: "bg-amber-500",
  },
  resolved: {
    label: "حل‌شده / بسته",
    shortLabel: "حل‌شده",
    description: "مشکل برطرف شده و تیکت تکمیل گردید",
    stepIndex: 3,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-600",
    columnAccent: "bg-emerald-600",
  },
};

export const PRIORITY_META: Record<
  TicketPriority,
  {
    label: string;
    slaHours: number;
    badgeClass: string;
    barClass: string;
    order: number;
  }
> = {
  critical: {
    label: "بحرانی",
    slaHours: 2,
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    barClass: "bg-rose-600",
    order: 4,
  },
  high: {
    label: "بالا",
    slaHours: 6,
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
    barClass: "bg-orange-500",
    order: 3,
  },
  medium: {
    label: "متوسط",
    slaHours: 24,
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    barClass: "bg-sky-500",
    order: 2,
  },
  low: {
    label: "پایین",
    slaHours: 48,
    badgeClass: "bg-zinc-100 text-zinc-600 border-zinc-200",
    barClass: "bg-zinc-400",
    order: 1,
  },
};

export const CATEGORY_META: Record<
  TicketCategory,
  {
    label: string;
    shortLabel: string;
    description: string;
  }
> = {
  network: {
    label: "شبکه و اینترنت",
    shortLabel: "شبکه",
    description: "قطعی اینترنت، VPN، وای‌فای، IP و سوئیچ‌ها",
  },
  hardware: {
    label: "سخت‌افزار و تجهیزات",
    shortLabel: "سخت‌افزار",
    description: "لپ‌تاپ، پرینتر، مانیتور، اسکنر و سرور فیزیکی",
  },
  software: {
    label: "نرم‌افزار و سیستم‌ها",
    shortLabel: "نرم‌افزار",
    description: "نصب برنامه، خطای سیستم‌عامل، اتوماسیون و ایمیل",
  },
  access: {
    label: "حساب کاربری و دسترسی",
    shortLabel: "دسترسی",
    description: "رمز عبور، ایجاد حساب، سطح دسترسی فایل و پنل",
  },
  security: {
    label: "امنیت سایبری",
    shortLabel: "امنیت",
    description: "فیشینگ، بدافزار، آنتی‌ویروس و دسترسی مشکوک",
  },
  communications: {
    label: "تلفن و ارتباطات",
    shortLabel: "ارتباطات",
    description: "تلفن VoIP، داخلی‌ها، ویدئوکنفرانس و چت سازمانی",
  },
};

export const DEPARTMENTS = [
  "فناوری اطلاعات و ارتباطات",
  "مالی و حسابداری",
  "منابع انسانی",
  "فروش و بازاریابی",
  "عملیات و لجستیک",
  "مدیریت و اجرایی",
  "پشتیبانی مشتریان",
  "حقوقی و قراردادها",
] as const;

export const PERIOD_META: Record<
  ReportPeriod,
  { label: string; subtitle: string; days: number }
> = {
  daily: {
    label: "روزانه",
    subtitle: "گزارش ۲۴ ساعت گذشته (تفکیک ساعتی)",
    days: 1,
  },
  weekly: {
    label: "هفتگی",
    subtitle: "گزارش ۷ روز گذشته",
    days: 7,
  },
  monthly: {
    label: "ماهانه",
    subtitle: "گزارش ۳۰ روز گذشته",
    days: 30,
  },
  yearly: {
    label: "سالانه",
    subtitle: "گزارش ۱۲ ماه گذشته",
    days: 365,
  },
};

export const ROLE_META: Record<UserRole, { label: string; badgeClass: string }> = {
  user: {
    label: "کاربر سازمانی",
    badgeClass: "bg-zinc-100 text-zinc-700 border-zinc-200",
  },
  agent: {
    label: "کارشناس IT",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  admin: {
    label: "مدیر واحد ICT",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
};
