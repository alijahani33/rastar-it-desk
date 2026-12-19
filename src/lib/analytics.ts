import { toPersianDigits } from "./format";
import {
  CATEGORY_META,
  PERIOD_META,
  type Profile,
  type ReportPeriod,
  type Ticket,
  type TicketCategory,
} from "./types";

export interface PeriodSeriesPoint {
  label: string;
  created: number;
  resolved: number;
}

export interface AgentPerformanceRow {
  agentId: string;
  agentName: string;
  jobTitle: string;
  avatarColor: string;
  isOnline: boolean;
  specialties: TicketCategory[];
  assigned: number;
  resolved: number;
  inProgress: number;
  waiting: number;
  newCount: number;
  completionRate: number;
  slaCompliance: number;
  avgResolutionHours: number;
}

export interface CategoryStatRow {
  category: TicketCategory;
  label: string;
  count: number;
  resolved: number;
}

export interface AnalyticsSnapshot {
  period: ReportPeriod;
  periodLabel: string;
  periodSubtitle: string;
  totalCreated: number;
  totalResolved: number;
  openCount: number;
  slaCompliance: number;
  avgResolutionHours: number;
  series: PeriodSeriesPoint[];
  agents: AgentPerformanceRow[];
  categories: CategoryStatRow[];
}

export function buildAnalyticsSnapshot(
  tickets: Ticket[],
  profiles: Profile[],
  period: ReportPeriod
): AnalyticsSnapshot {
  const now = Date.now();
  const days = PERIOD_META[period].days;
  const windowStart = now - days * 86400000;

  const createdInPeriod = tickets.filter(
    (t) => new Date(t.createdAt).getTime() >= windowStart
  );
  const resolvedInPeriod = tickets.filter(
    (t) => t.resolvedAt && new Date(t.resolvedAt).getTime() >= windowStart
  );

  // Build time series buckets
  const series: PeriodSeriesPoint[] = [];
  if (period === "daily") {
    // 6 buckets of 4 hours each across the last 24h
    const nowDate = new Date(now);
    for (let i = 5; i >= 0; i--) {
      const endMs = nowDate.getTime() - i * 4 * 3600000;
      const startMs = endMs - 4 * 3600000;
      const hourLabel = new Date(endMs).getHours();
      series.push({
        label: `${toPersianDigits(hourLabel.toString().padStart(2, "0"))}:۰۰`,
        created: tickets.filter((t) => {
          const ts = new Date(t.createdAt).getTime();
          return ts >= startMs && ts < endMs;
        }).length,
        resolved: tickets.filter((t) => {
          if (!t.resolvedAt) return false;
          const ts = new Date(t.resolvedAt).getTime();
          return ts >= startMs && ts < endMs;
        }).length,
      });
    }
  } else if (period === "weekly") {
    const formatter = new Intl.DateTimeFormat("fa-IR", { weekday: "short" });
    for (let i = 6; i >= 0; i--) {
      const endMs = now - i * 86400000;
      const startMs = endMs - 86400000;
      series.push({
        label: formatter.format(new Date(endMs)),
        created: tickets.filter((t) => {
          const ts = new Date(t.createdAt).getTime();
          return ts >= startMs && ts < endMs;
        }).length,
        resolved: tickets.filter((t) => {
          if (!t.resolvedAt) return false;
          const ts = new Date(t.resolvedAt).getTime();
          return ts >= startMs && ts < endMs;
        }).length,
      });
    }
  } else if (period === "monthly") {
    // 6 buckets of 5 days each
    const formatter = new Intl.DateTimeFormat("fa-IR", {
      month: "short",
      day: "numeric",
    });
    for (let i = 5; i >= 0; i--) {
      const endMs = now - i * 5 * 86400000;
      const startMs = endMs - 5 * 86400000;
      series.push({
        label: formatter.format(new Date(endMs)),
        created: tickets.filter((t) => {
          const ts = new Date(t.createdAt).getTime();
          return ts >= startMs && ts < endMs;
        }).length,
        resolved: tickets.filter((t) => {
          if (!t.resolvedAt) return false;
          const ts = new Date(t.resolvedAt).getTime();
          return ts >= startMs && ts < endMs;
        }).length,
      });
    }
  } else {
    // Yearly: 12 distinct Persian (Jalali) monthly windows anchored mid-month to prevent duplicate labels
    const formatter = new Intl.DateTimeFormat("fa-IR", { month: "short" });
    const monthStarts: Array<{ label: string; endMs: number }> = [];
    const seenLabels = new Set<string>();

    for (let i = 0; i < 400 && monthStarts.length < 12; i++) {
      const probe = new Date(now - i * 86400000);
      const lbl = formatter.format(probe);
      if (!seenLabels.has(lbl)) {
        seenLabels.add(lbl);
        const end = new Date(probe);
        end.setHours(23, 59, 59, 999);
        monthStarts.push({ label: lbl, endMs: end.getTime() });
      }
    }

    // Reverse chronologically and compute exact boundaries
    const ordered = monthStarts.reverse();
    for (let i = 0; i < ordered.length; i++) {
      const current = ordered[i];
      const endMs = current.endMs;
      const startMs =
        i === 0 ? endMs - 30 * 86400000 : ordered[i - 1].endMs + 1;
      series.push({
        label: current.label,
        created: tickets.filter((t) => {
          const ts = new Date(t.createdAt).getTime();
          return ts >= startMs && ts <= endMs;
        }).length,
        resolved: tickets.filter((t) => {
          if (!t.resolvedAt) return false;
          const ts = new Date(t.resolvedAt).getTime();
          return ts >= startMs && ts <= endMs;
        }).length,
      });
    }
  }

  // Overall KPI metrics for the period
  const slaMetCount = resolvedInPeriod.filter(
    (t) =>
      t.resolvedAt &&
      new Date(t.resolvedAt).getTime() <= new Date(t.slaDueAt).getTime()
  ).length;
  const slaCompliance =
    resolvedInPeriod.length > 0
      ? Math.round((slaMetCount / resolvedInPeriod.length) * 100)
      : 100;

  const avgResolutionHours =
    resolvedInPeriod.length > 0
      ? Number(
          (
            resolvedInPeriod.reduce((sum, t) => {
              const start = new Date(t.createdAt).getTime();
              const end = new Date(t.resolvedAt!).getTime();
              return sum + Math.max(0.1, (end - start) / 3600000);
            }, 0) / resolvedInPeriod.length
          ).toFixed(1)
        )
      : 0;

  // Specialist breakdown table (single pass grouping)
  const agentsList = profiles.filter(
    (p) => p.role === "agent" || p.role === "admin"
  );
  const byAgent = new Map<string, Ticket[]>();
  for (const t of tickets) {
    if (!t.assignedTo) continue;
    const list = byAgent.get(t.assignedTo) ?? [];
    list.push(t);
    byAgent.set(t.assignedTo, list);
  }

  const agents: AgentPerformanceRow[] = agentsList
    .map((agent) => {
      const assignedAll = byAgent.get(agent.id) ?? [];
      const createdForAgentInWindow = assignedAll.filter(
        (t) => new Date(t.createdAt).getTime() >= windowStart
      );
      const resolvedForAgentInWindow = assignedAll.filter(
        (t) => t.resolvedAt && new Date(t.resolvedAt).getTime() >= windowStart
      );

      // Active workload counts are always live current state
      const inProgress = assignedAll.filter((t) => t.status === "in_progress").length;
      const waiting = assignedAll.filter((t) => t.status === "waiting_user").length;
      const newCount = assignedAll.filter((t) => t.status === "new").length;

      const assignedCount = createdForAgentInWindow.length;
      const resolvedCount = resolvedForAgentInWindow.length;
      const denom = Math.max(assignedCount, resolvedCount);
      const completionRate =
        denom > 0 ? Math.min(100, Math.round((resolvedCount / denom) * 100)) : 0;

      const agentSlaMet = resolvedForAgentInWindow.filter(
        (t) =>
          t.resolvedAt &&
          new Date(t.resolvedAt).getTime() <= new Date(t.slaDueAt).getTime()
      ).length;
      const agentSla =
        resolvedForAgentInWindow.length > 0
          ? Math.round((agentSlaMet / resolvedForAgentInWindow.length) * 100)
          : 100;

      const avgHours =
        resolvedForAgentInWindow.length > 0
          ? Number(
              (
                resolvedForAgentInWindow.reduce((sum, t) => {
                  const start = new Date(t.createdAt).getTime();
                  const end = new Date(t.resolvedAt!).getTime();
                  return sum + Math.max(0.1, (end - start) / 3600000);
                }, 0) / resolvedForAgentInWindow.length
              ).toFixed(1)
            )
          : 0;

      return {
        agentId: agent.id,
        agentName: agent.fullName,
        jobTitle: agent.jobTitle ?? "کارشناس فناوری اطلاعات",
        avatarColor: agent.avatarColor,
        isOnline: agent.isOnline,
        specialties: agent.specialties,
        assigned: assignedCount,
        resolved: resolvedCount,
        inProgress,
        waiting,
        newCount,
        completionRate,
        slaCompliance: agentSla,
        avgResolutionHours: avgHours,
      };
    })
    .sort((a, b) => b.resolved - a.resolved || b.assigned - a.assigned);

  // Category breakdown
  const catCount = new Map<TicketCategory, { count: number; resolved: number }>();
  for (const cat of Object.keys(CATEGORY_META) as TicketCategory[]) {
    catCount.set(cat, { count: 0, resolved: 0 });
  }
  for (const t of createdInPeriod) {
    const cur = catCount.get(t.category)!;
    cur.count += 1;
    if (t.status === "resolved") cur.resolved += 1;
  }

  const categories: CategoryStatRow[] = (
    Object.keys(CATEGORY_META) as TicketCategory[]
  )
    .map((cat) => ({
      category: cat,
      label: CATEGORY_META[cat].shortLabel,
      count: catCount.get(cat)?.count ?? 0,
      resolved: catCount.get(cat)?.resolved ?? 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    period,
    periodLabel: PERIOD_META[period].label,
    periodSubtitle: PERIOD_META[period].subtitle,
    totalCreated: createdInPeriod.length,
    totalResolved: resolvedInPeriod.length,
    openCount: tickets.filter((t) => t.status !== "resolved").length,
    slaCompliance,
    avgResolutionHours,
    series,
    agents,
    categories,
  };
}
