import { toPersianDigits } from "./format";
import {
  CATEGORY_META,
  PRIORITY_META,
  type AITriageResult,
  type Profile,
  type Ticket,
  type TicketCategory,
  type TicketPriority,
} from "./types";

const CATEGORY_KEYWORDS: Record<TicketCategory, string[]> = {
  network: [
    "اینترنت",
    "شبکه",
    "وای‌فای",
    "وایفای",
    "wifi",
    "vpn",
    "وی پی ان",
    "سوئیچ",
    "روتر",
    "ip",
    "پورت",
    "کابل شبکه",
    "آنتن",
    "سرور",
    "لینک",
    "vlan",
    "dns",
  ],
  hardware: [
    "لپ‌تاپ",
    "لپتاپ",
    "سیستم",
    "کامپیوتر",
    "پرینتر",
    "چاپگر",
    "اسکنر",
    "مانیتور",
    "کیبورد",
    "ماوس",
    "موس",
    "تونر",
    "کاغذ",
    "هارد",
    "رم",
    "ssd",
    "باتری",
    "شارژ",
    "آداپتور",
    "hdmi",
    "کابل",
    "داغ",
    "فریز",
    "درایو",
  ],
  software: [
    "نرم‌افزار",
    "نرم افزار",
    "برنامه",
    "نصب",
    "آپدیت",
    "به‌روزرسانی",
    "خطا",
    "ارور",
    "error",
    "اتوماسیون",
    "اکسل",
    "excel",
    "ورد",
    "outlook",
    "مرورگر",
    "کروم",
    "ویندوز",
    "windows",
    "power bi",
    "crm",
    "لایسنس",
    "امضای دیجیتال",
    "۵۰۰",
  ],
  access: [
    "دسترسی",
    "رمز",
    "پسورد",
    "password",
    "لاگین",
    "ورود",
    "حساب",
    "اکانت",
    "کاربری",
    "ایمیل",
    "مجوز",
    "پوشه مشترک",
    "بازنشانی",
    "ریست",
    "دومرحله‌ای",
    "2fa",
    "نقش",
  ],
  security: [
    "فیشینگ",
    "مشکوک",
    "ویروس",
    "بدافزار",
    "آنتی‌ویروس",
    "هک",
    "نفوذ",
    "امنیت",
    "ssl",
    "گواهی",
    "فایروال",
    "باج‌افزار",
    "نشت",
    "اطلاعات حساس",
  ],
  communications: [
    "تلفن",
    "داخلی",
    "voip",
    "sip",
    "تماس",
    "ویدئوکنفرانس",
    "ویدیوکنفرانس",
    "میکروفن",
    "اسپیکر",
    "جلسه",
    "آنلاین",
    "ivr",
    "مکالمه",
    "صدا",
    "فکس",
    "چت",
  ],
};

const CRITICAL_KEYWORDS = [
  "قطعی کامل",
  "همه سیستم",
  "تمام سیستم",
  "فیشینگ",
  "هک",
  "بدافزار",
  "باج‌افزار",
  "نفوذ",
  "امنیتی",
  "بحرانی",
  "فوری",
  "سرور اصلی",
  "متوقف",
];

const HIGH_KEYWORDS = [
  "قطع",
  "کار نمی‌کند",
  "خطای ۵۰۰",
  "گیر می‌کند",
  "ندارد",
  "هیئت مدیره",
  "ارور",
  "اختلال",
  "مهم",
  "خراب",
];

const LOW_KEYWORDS = [
  "درخواست نصب",
  "آموزش",
  "تحویل",
  "پیشنهاد",
  "کیبورد",
  "ماوس",
  "زیباسازی",
  "آینده",
  "عادی",
];

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[.,!؟?،؛:"'()\[\]{}\\/\-_]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function runLocalTriage(
  title: string,
  description: string,
  profiles: Profile[],
  existingTickets: Ticket[]
): AITriageResult {
  const combined = `${title} ${description}`.toLowerCase();
  const reasons: string[] = [];

  // 1) Category scoring
  let bestCategory: TicketCategory = "software";
  let bestScore = 0;
  const matchedKeywords: string[] = [];

  for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS) as Array<
    [TicketCategory, string[]]
  >) {
    let score = 0;
    const catHits: string[] = [];
    for (const w of words) {
      if (combined.includes(w.toLowerCase())) {
        // Title hits carry extra weight
        score += title.toLowerCase().includes(w.toLowerCase()) ? 2.2 : 1;
        catHits.push(w);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = cat;
      matchedKeywords.length = 0;
      matchedKeywords.push(...catHits.slice(0, 3));
    }
  }

  if (matchedKeywords.length > 0) {
    reasons.push(
      `تشخیص دسته «${CATEGORY_META[bestCategory].shortLabel}» بر اساس کلیدواژه‌های: ${matchedKeywords.join("، ")}`
    );
  } else {
    reasons.push(
      `ارجاع پیش‌فرض به دسته «${CATEGORY_META[bestCategory].shortLabel}» برای بررسی اولیه.`
    );
  }

  // 2) Priority scoring
  let priority: TicketPriority = "medium";
  if (CRITICAL_KEYWORDS.some((k) => combined.includes(k))) {
    priority = "critical";
    reasons.push("شناسایی نشانه‌های توقف سراسری یا ریسک امنیتی فوری.");
  } else if (HIGH_KEYWORDS.some((k) => combined.includes(k))) {
    priority = "high";
    reasons.push("شناسایی اختلال مستقیم در عملکرد روزمره کاربر.");
  } else if (LOW_KEYWORDS.some((k) => combined.includes(k))) {
    priority = "low";
    reasons.push("درخواست خدماتی/تجهیزاتی غیربحرانی.");
  }

  // Security threats default at least to high
  if (bestCategory === "security" && (priority === "low" || priority === "medium")) {
    priority = "high";
  }

  // 3) Pick best specialist (specialty match + online bonus + lowest active workload)
  const agents = profiles.filter((p) => p.role === "agent" || p.role === "admin");
  const workloadMap = new Map<string, number>();
  for (const t of existingTickets) {
    if (t.assignedTo && t.status !== "resolved") {
      workloadMap.set(t.assignedTo, (workloadMap.get(t.assignedTo) ?? 0) + 1);
    }
  }

  let suggestedAgent: Profile | null = null;
  let bestAgentScore = -999;

  for (const agent of agents) {
    const load = workloadMap.get(agent.id) ?? 0;
    const specialtyMatch = agent.specialties.includes(bestCategory) ? 10 : 0;
    const onlineBonus = agent.isOnline ? 3 : 0;
    const roleBonus = agent.role === "agent" ? 2 : 0; // prefer agents over admin manager
    const score = specialtyMatch + onlineBonus + roleBonus - load * 2.5;
    if (score > bestAgentScore) {
      bestAgentScore = score;
      suggestedAgent = agent;
    }
  }

  if (suggestedAgent) {
    const load = workloadMap.get(suggestedAgent.id) ?? 0;
    reasons.push(
      `پیشنهاد ${suggestedAgent.fullName} (تخصص منطبق با ${toPersianDigits(load)} تیکت فعال).`
    );
  }

  // 4) Duplicate ticket detection against open tickets
  const queryTokens = tokenize(`${title} ${description}`);
  let duplicateTicket: AITriageResult["duplicateTicket"] = null;
  let topSim = 0;

  for (const t of existingTickets) {
    if (t.status === "resolved") continue;
    const sim = jaccardSimilarity(queryTokens, tokenize(`${t.title} ${t.description}`));
    if (sim > 0.34 && sim > topSim) {
      topSim = sim;
      duplicateTicket = {
        id: t.id,
        ticketCode: t.ticketCode,
        title: t.title,
        similarity: Math.round(sim * 100),
      };
    }
  }

  // 5) Confidence, ETA, summary & draft reply
  const confidence = Math.min(0.97, Math.max(0.62, 0.64 + bestScore * 0.08));
  const estimatedHours = PRIORITY_META[priority].slaHours;
  const cleanTitle = title.trim() || "درخواست پشتیبانی";

  const summary = `تیکت مرتبط با «${CATEGORY_META[bestCategory].label}» با اولویت «${PRIORITY_META[priority].label}» ارزیابی شد؛ مهلت هدف پاسخ‌گویی ${toPersianDigits(estimatedHours)} ساعت است.`;

  const draftReplies: Record<TicketCategory, string> = {
    network: `سلام، گزارش «${cleanTitle}» دریافت شد و به تیم شبکه ارجاع گردید. در حال بررسی وضعیت لینک و تجهیزات مرتبط هستیم و نتیجه به‌زودی اعلام می‌شود.`,
    hardware: `سلام، درخواست مربوط به «${cleanTitle}» ثبت شد. کارشناس سخت‌افزار جهت بررسی حضوری یا تست دستگاه با شما هماهنگ خواهد کرد.`,
    software: `سلام، خطای نرم‌افزاری گزارش‌شده در حال بررسی است. در صورت امکان، تصویر پیام خطا و نسخه مرورگر/برنامه را در ادامه ارسال بفرمایید.`,
    access: `سلام، درخواست دسترسی «${cleanTitle}» ثبت شد. پس از بررسی تأییدیه مدیر واحد، مجوز مربوطه فعال و اطلاع‌رسانی خواهد شد.`,
    security: `سلام، سپاس از گزارش سریع شما. تیم امنیت موضوع را با اولویت بالا در دست بررسی قرار داده است. لطفاً تا اطلاع ثانوی از کلیک روی لینک یا باز کردن پیوست خودداری نمایید.`,
    communications: `سلام، اختلال ارتباطی گزارش‌شده به کارشناس VoIP و ارتباطات ارجاع شد. بررسی داخلی و خط تلفن هم‌اکنون در حال انجام است.`,
  };

  return {
    category: bestCategory,
    priority,
    confidence: Number(confidence.toFixed(2)),
    estimatedHours,
    suggestedAgentId: suggestedAgent?.id ?? null,
    suggestedAgentName: suggestedAgent?.fullName ?? null,
    summary,
    draftReply: draftReplies[bestCategory],
    reasons,
    duplicateTicket,
    provider: "local-rules",
  };
}
