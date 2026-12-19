"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Kanban,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/app-shell";
import { useApp } from "@/components/app-provider";
import {
  CategoryBadge,
  PriorityBadge,
  SlaBadge,
  StatusBadge,
} from "@/components/ticket-badges";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { buildAnalyticsSnapshot } from "@/lib/analytics";
import {
  formatNumberFa,
  formatRelativeTimeFa,
  getSlaInfo,
  toPersianDigits,
} from "@/lib/format";
import {
  PRIORITY_META,
  STATUS_META,
  TICKET_STATUSES,
} from "@/lib/types";

export default function OverviewPage() {
  const { tickets, profiles, events, getProfileById } = useApp();

  const weekly = buildAnalyticsSnapshot(tickets, profiles, "weekly");
  const daily = buildAnalyticsSnapshot(tickets, profiles, "daily");

  const breachedOpenCount = tickets.filter(
    (t) =>
      t.status !== "resolved" &&
      getSlaInfo(t.slaDueAt, t.status, t.resolvedAt).state === "breached"
  ).length;

  const urgentQueue = [...tickets]
    .filter((t) => t.status !== "resolved")
    .sort((a, b) => {
      const aBreach =
        getSlaInfo(a.slaDueAt, a.status).state === "breached" ? 10 : 0;
      const bBreach =
        getSlaInfo(b.slaDueAt, b.status).state === "breached" ? 10 : 0;
      const scoreA = aBreach + PRIORITY_META[a.priority].order;
      const scoreB = bBreach + PRIORITY_META[b.priority].order;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .slice(0, 6);

  const stageCounts = TICKET_STATUSES.map((st) => ({
    status: st,
    count: tickets.filter((t) => t.status === st).length,
  }));

  const recentEvents = [...events]
    .filter((e) => !e.isInternal)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  const maxLoad = Math.max(
    4,
    ...weekly.agents.map((a) => a.newCount + a.inProgress + a.waiting)
  );

  return (
    <AppShell
      title="مرکز کنترل پشتیبانی فناوری اطلاعات"
      description="پایش لحظه‌ای تیکت‌ها، وضعیت SLA، بار کاری کارشناسان و روند حل درخواست‌ها"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/board">
            <Kanban className="size-4" />
            باز کردن کانبان
          </Link>
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Top KPI Row */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    تیکت‌های باز فعال
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-foreground">
                    {formatNumberFa(weekly.openCount)}
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-primary">
                  <Activity className="size-4.5" />
                </span>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-xs">
                {breachedOpenCount > 0 ? (
                  <span className="inline-flex items-center gap-1 font-medium text-rose-700">
                    <AlertTriangle className="size-3.5" />
                    {toPersianDigits(breachedOpenCount)} مورد دارای تأخیر SLA
                  </span>
                ) : (
                  <span className="text-emerald-700 font-medium">
                    تمام تیکت‌های باز در مهلت استاندارد هستند
                  </span>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    حل‌شده در ۲۴ ساعت گذشته
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-foreground">
                    {formatNumberFa(daily.totalResolved)}
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="size-4.5" />
                </span>
              </div>
              <p className="mt-3 text-xs text-muted-foreground tabular-nums">
                مجموع هفته جاری:{" "}
                <strong className="text-foreground">
                  {formatNumberFa(weekly.totalResolved)} تیکت
                </strong>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    نرخ پایبندی به SLA (هفتگی)
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-foreground">
                    {toPersianDigits(weekly.slaCompliance)}٪
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                  <TrendingUp className="size-4.5" />
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${weekly.slaCompliance}%` }}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    میانگین زمان حل تیکت
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-foreground">
                    {formatNumberFa(weekly.avgResolutionHours, 1)}
                    <span className="ms-1 text-sm font-medium text-muted-foreground">
                      ساعت
                    </span>
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <Clock className="size-4.5" />
                </span>
              </div>
              <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
                <Sparkles className="size-3.5 text-primary" />
                مجهز به دسته‌بندی هوشمند AI
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Pipeline Strip */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stageCounts.map(({ status, count }) => {
            const meta = STATUS_META[status];
            return (
              <Link
                key={status}
                href={`/board?status=${status}`}
                className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 transition-all hover:border-primary/40 hover:shadow-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-8 w-1 rounded-full ${meta.columnAccent}`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-foreground truncate">
                      {meta.shortLabel}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      مرحله {toPersianDigits(meta.stepIndex + 1)} از ۴
                    </div>
                  </div>
                </div>
                <span className="text-2xl font-bold tabular-nums text-foreground group-hover:text-primary transition-colors">
                  {toPersianDigits(count)}
                </span>
              </Link>
            );
          })}
        </section>

        {/* Main Grid: Trend Chart + Specialist Workload */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <div>
                <CardTitle>روند ثبت و حل تیکت‌ها (۷ روز گذشته)</CardTitle>
                <CardDescription>
                  مقایسه روزانه تعداد تیکت‌های ورودی با درخواست‌های تکمیل‌شده
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-xs">
                <Link href="/reports">
                  گزارش کامل
                  <ArrowLeft className="size-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[260px] w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={weekly.series}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "8px",
                        border: "1px solid #E2E6EC",
                        fontSize: "12px",
                        direction: "rtl",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="created"
                      name="ثبت‌شده"
                      stroke="#1D4ED8"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorCreated)"
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      name="حل‌شده"
                      stroke="#059669"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorResolved)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex items-center justify-center gap-6 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-primary" />
                  تیکت‌های ثبت‌شده
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-emerald-600" />
                  تیکت‌های حل‌شده
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle>بار کاری فعلی کارشناسان</CardTitle>
                <CardDescription>تعداد تیکت‌های باز در اختیار هر نفر</CardDescription>
              </div>
              <Link
                href="/team"
                className="text-xs font-medium text-primary hover:underline"
              >
                همه تیم
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {weekly.agents.map((agent) => {
                const active = agent.newCount + agent.inProgress + agent.waiting;
                const widthPct = Math.min(100, Math.round((active / maxLoad) * 100));
                return (
                  <Link
                    key={agent.agentId}
                    href={`/board?agent=${agent.agentId}`}
                    className="block group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          name={agent.agentName}
                          color={agent.avatarColor}
                          isOnline={agent.isOnline}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-foreground group-hover:text-primary">
                            {agent.agentName}
                          </div>
                          <div className="truncate text-[11px] text-muted-foreground">
                            {agent.jobTitle}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">
                        {toPersianDigits(active)}{" "}
                        <span className="font-normal text-muted-foreground">باز</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        </section>

        {/* Bottom Grid: Priority Queue Table + Recent Activity */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2 overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>صف تیکت‌های نیازمند اقدام فوری</CardTitle>
                <CardDescription>
                  مرتب‌شده بر اساس تأخیر SLA و سطح اولویت
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm" className="text-xs">
                <Link href="/board">مشاهده همه</Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>کد و عنوان</TableHead>
                    <TableHead>دسته</TableHead>
                    <TableHead>اولویت</TableHead>
                    <TableHead>مرحله</TableHead>
                    <TableHead>کارشناس</TableHead>
                    <TableHead>وضعیت SLA</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {urgentQueue.map((ticket) => {
                    const assignee = getProfileById(ticket.assignedTo);
                    return (
                      <TableRow key={ticket.id}>
                        <TableCell className="max-w-[260px]">
                          <Link
                            href={`/tickets?id=${encodeURIComponent(ticket.id)}`}
                            className="block group"
                          >
                            <span className="text-[11px] font-semibold text-primary tabular-nums">
                              {ticket.ticketCode}
                            </span>
                            <div className="truncate text-xs font-medium text-foreground group-hover:text-primary mt-0.5">
                              {ticket.title}
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell>
                          <CategoryBadge category={ticket.category} />
                        </TableCell>
                        <TableCell>
                          <PriorityBadge priority={ticket.priority} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={ticket.status} />
                        </TableCell>
                        <TableCell>
                          {assignee ? (
                            <div className="flex items-center gap-1.5">
                              <UserAvatar
                                name={assignee.fullName}
                                color={assignee.avatarColor}
                                size="xs"
                              />
                              <span className="text-xs text-foreground">
                                {assignee.fullName}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              ارجاع‌نشده
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <SlaBadge
                            slaDueAt={ticket.slaDueAt}
                            status={ticket.status}
                            resolvedAt={ticket.resolvedAt}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>آخرین رویدادها</CardTitle>
              <CardDescription>تغییرات اخیر وضعیت و پاسخ کارشناسان</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentEvents.map((ev) => {
                const ticket = tickets.find((t) => t.id === ev.ticketId);
                return (
                  <div
                    key={ev.id}
                    className="relative border-s-2 border-border ps-3.5 text-xs"
                  >
                    <span className="absolute -start-[5px] top-1 size-2 rounded-full bg-primary" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground truncate">
                        {ev.actorName}
                      </span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatRelativeTimeFa(ev.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-muted-foreground leading-relaxed line-clamp-2">
                      {ev.body}
                    </p>
                    {ticket && (
                      <Link
                        href={`/tickets?id=${encodeURIComponent(ticket.id)}`}
                        className="mt-1 inline-block text-[11px] font-medium text-primary hover:underline tabular-nums"
                      >
                        {ticket.ticketCode} — مشاهده جزئیات
                      </Link>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
