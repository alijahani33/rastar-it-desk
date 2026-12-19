"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Download,
  FileBarChart2,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/app-shell";
import { useApp } from "@/components/app-provider";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { buildAnalyticsSnapshot } from "@/lib/analytics";
import { exportToCsvFa, formatNumberFa, toPersianDigits } from "@/lib/format";
import { PERIOD_META, type ReportPeriod } from "@/lib/types";

export default function ReportsPage() {
  const { tickets, profiles, toast } = useApp();
  const [period, setPeriod] = useState<ReportPeriod>("monthly");

  const report = useMemo(
    () => buildAnalyticsSnapshot(tickets, profiles, period),
    [tickets, profiles, period]
  );

  function handleExportCsv() {
    exportToCsvFa(
      `rastar-it-report-${period}.csv`,
      [
        "نام کارشناس",
        "سمت",
        "تیکت‌های ارجاع‌شده در بازه",
        "حل‌شده در بازه",
        "در حال بررسی",
        "منتظر کاربر",
        "جدید",
        "نرخ تکمیل (٪)",
        "پایبندی SLA (٪)",
        "میانگین زمان حل (ساعت)",
      ],
      report.agents.map((a) => [
        a.agentName,
        a.jobTitle,
        a.assigned,
        a.resolved,
        a.inProgress,
        a.waiting,
        a.newCount,
        a.completionRate,
        a.slaCompliance,
        a.avgResolutionHours,
      ])
    );
    toast(`گزارش ${report.periodLabel} با فرمت سازگار با Excel دانلود شد.`);
  }

  return (
    <AppShell
      title="گزارش عملکرد واحد IT و کارشناسان"
      description="مقایسه کامل کارهای انجام‌شده در بازه‌های روزانه، هفتگی، ماهانه و سالانه به تفکیک هر کارشناس"
      actions={
        <Button variant="outline" size="sm" onClick={handleExportCsv}>
          <Download className="size-4" />
          خروجی Excel (CSV)
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Period Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={period}
            onValueChange={(v) => setPeriod(v as ReportPeriod)}
          >
            <TabsList>
              {(Object.keys(PERIOD_META) as ReportPeriod[]).map((p) => (
                <TabsTrigger key={p} value={p}>
                  {PERIOD_META[p].label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <span className="text-xs font-medium text-muted-foreground">
            {report.periodSubtitle}
          </span>
        </div>

        {/* Summary KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardContent className="p-5 flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  تیکت‌های ثبت‌شده ({report.periodLabel})
                </p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">
                  {formatNumberFa(report.totalCreated)}
                </p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-primary">
                <FileBarChart2 className="size-4.5" />
              </span>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  تیکت‌های حل‌شده ({report.periodLabel})
                </p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-700">
                  {formatNumberFa(report.totalResolved)}
                </p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="size-4.5" />
              </span>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  پایبندی به SLA
                </p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">
                  {toPersianDigits(report.slaCompliance)}٪
                </p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <TrendingUp className="size-4.5" />
              </span>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  میانگین زمان حل
                </p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">
                  {formatNumberFa(report.avgResolutionHours, 1)}
                  <span className="ms-1 text-sm font-medium text-muted-foreground">
                    ساعت
                  </span>
                </p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Clock className="size-4.5" />
              </span>
            </CardContent>
          </Card>
        </section>

        {/* Charts Row */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle>
                نمودار تیکت‌های ثبت‌شده و حل‌شده ({report.periodLabel})
              </CardTitle>
              <CardDescription>
                مقایسه حجم ورودی و خروجی واحد فناوری اطلاعات در بازه انتخابی
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[290px] w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={report.series}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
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
                    <Bar
                      dataKey="created"
                      name="ثبت‌شده"
                      fill="#1D4ED8"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="resolved"
                      name="حل‌شده"
                      fill="#059669"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>توزیع بر اساس دسته‌بندی</CardTitle>
              <CardDescription>
                پرتکرارترین حوزه‌های پشتیبانی در بازه {report.periodLabel}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {report.categories.map((cat) => {
                const maxCat = Math.max(
                  1,
                  ...report.categories.map((c) => c.count)
                );
                const pct = Math.round((cat.count / maxCat) * 100);
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">
                        {cat.label}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        <strong className="text-foreground">
                          {toPersianDigits(cat.count)}
                        </strong>{" "}
                        ثبت‌شده / {toPersianDigits(cat.resolved)} حل‌شده
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>

        {/* Specialist Performance Breakdown Table */}
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>
                جدول عملکرد کارشناسان ({report.periodLabel})
              </CardTitle>
              <CardDescription>
                آمار دقیق تیکت‌های تحویل‌گرفته‌شده، حل‌شده، در جریان، نرخ تکمیل و پایبندی SLA هر کارشناس
              </CardDescription>
            </div>
            <Badge variant="outline" className="tabular-nums">
              {toPersianDigits(report.agents.length)} کارشناس
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>کارشناس</TableHead>
                  <TableHead>ثبت‌شده ({report.periodLabel})</TableHead>
                  <TableHead>حل‌شده ({report.periodLabel})</TableHead>
                  <TableHead>در حال بررسی</TableHead>
                  <TableHead>منتظر کاربر</TableHead>
                  <TableHead>نرخ تکمیل</TableHead>
                  <TableHead>پایبندی SLA</TableHead>
                  <TableHead>میانگین حل</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.agents.map((agent) => (
                  <TableRow key={agent.agentId}>
                    <TableCell>
                      <Link
                        href={`/board?agent=${agent.agentId}`}
                        className="flex items-center gap-2.5 group"
                      >
                        <UserAvatar
                          name={agent.agentName}
                          color={agent.avatarColor}
                          isOnline={agent.isOnline}
                          size="sm"
                        />
                        <div>
                          <div className="text-xs font-semibold text-foreground group-hover:text-primary">
                            {agent.agentName}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {agent.jobTitle}
                          </div>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell className="tabular-nums font-medium">
                      {toPersianDigits(agent.assigned)}
                    </TableCell>
                    <TableCell className="tabular-nums font-bold text-emerald-700">
                      {toPersianDigits(agent.resolved)}
                    </TableCell>
                    <TableCell className="tabular-nums text-blue-700 font-medium">
                      {toPersianDigits(agent.inProgress)}
                    </TableCell>
                    <TableCell className="tabular-nums text-amber-700 font-medium">
                      {toPersianDigits(agent.waiting)}
                    </TableCell>
                    <TableCell className="min-w-[140px]">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-600"
                            style={{ width: `${agent.completionRate}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold tabular-nums text-foreground w-9">
                          {toPersianDigits(agent.completionRate)}٪
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          agent.slaCompliance >= 90
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 tabular-nums"
                            : agent.slaCompliance >= 75
                              ? "bg-amber-50 text-amber-800 border-amber-200 tabular-nums"
                              : "bg-rose-50 text-rose-700 border-rose-200 tabular-nums"
                        }
                      >
                        {toPersianDigits(agent.slaCompliance)}٪
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums text-xs text-muted-foreground">
                      {agent.avgResolutionHours > 0
                        ? `${formatNumberFa(agent.avgResolutionHours, 1)} ساعت`
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
