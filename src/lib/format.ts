export function toPersianDigits(value: string | number): string {
  const str = String(value);
  return str.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

export function formatNumberFa(value: number, fractionDigits = 0): string {
  try {
    return new Intl.NumberFormat("fa-IR", {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(value);
  } catch {
    return toPersianDigits(value.toFixed(fractionDigits));
  }
}

export function formatDateFa(iso: string): string {
  const date = new Date(iso);
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return toPersianDigits(date.toLocaleDateString());
  }
}

export function formatDateTimeFa(iso: string): string {
  const date = new Date(iso);
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return toPersianDigits(date.toLocaleString());
  }
}

export function formatRelativeTimeFa(iso: string): string {
  const now = Date.now();
  const diffMs = now - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "همین الان";
  if (diffMin < 60) return `${toPersianDigits(diffMin)} دقیقه پیش`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${toPersianDigits(diffHours)} ساعت پیش`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${toPersianDigits(diffDays)} روز پیش`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${toPersianDigits(diffMonths)} ماه پیش`;
  const diffYears = Math.floor(diffMonths / 12);
  return `${toPersianDigits(diffYears)} سال پیش`;
}

export interface SlaBadgeInfo {
  label: string;
  state: "met" | "ok" | "warning" | "breached";
  badgeClass: string;
  remainingHours: number;
}

export function getSlaInfo(
  slaDueAt: string,
  status: string,
  resolvedAt?: string | null
): SlaBadgeInfo {
  const due = new Date(slaDueAt).getTime();
  if (status === "resolved") {
    const resolved = resolvedAt ? new Date(resolvedAt).getTime() : due;
    if (resolved <= due) {
      return {
        label: "در مهلت SLA",
        state: "met",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        remainingHours: 0,
      };
    }
    return {
      label: "خارج از مهلت SLA",
      state: "breached",
      badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
      remainingHours: 0,
    };
  }

  const diffMs = due - Date.now();
  const hours = diffMs / 3600000;
  if (diffMs < 0) {
    const lateHours = Math.max(1, Math.round(Math.abs(hours)));
    return {
      label: `${toPersianDigits(lateHours)} ساعت تأخیر`,
      state: "breached",
      badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
      remainingHours: hours,
    };
  }
  if (hours <= 2) {
    const mins = Math.max(1, Math.round(diffMs / 60000));
    const text =
      mins < 60
        ? `${toPersianDigits(mins)} دقیقه مانده`
        : `${toPersianDigits(Math.round(hours * 10) / 10)} ساعت مانده`;
    return {
      label: text,
      state: "warning",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
      remainingHours: hours,
    };
  }
  if (hours < 24) {
    return {
      label: `${toPersianDigits(Math.round(hours))} ساعت مانده`,
      state: "ok",
      badgeClass: "bg-zinc-50 text-zinc-600 border-zinc-200",
      remainingHours: hours,
    };
  }
  const days = Math.round(hours / 24);
  return {
    label: `${toPersianDigits(days)} روز مانده`,
    state: "ok",
    badgeClass: "bg-zinc-50 text-zinc-600 border-zinc-200",
    remainingHours: hours,
  };
}

export function getInitialsFa(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`;
}

export function neutralizeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportToCsvFa(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): void {
  // UTF-8 with BOM so Microsoft Excel displays Persian RTL text properly
  const lines = [
    headers.map(neutralizeCsvCell).join(","),
    ...rows.map((r) => r.map(neutralizeCsvCell).join(",")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
