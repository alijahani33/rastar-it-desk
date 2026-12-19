"use client";

import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useApp } from "@/components/app-provider";
import { CategoryBadge } from "@/components/ticket-badges";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { buildAnalyticsSnapshot } from "@/lib/analytics";
import { formatNumberFa, toPersianDigits } from "@/lib/format";
import { ROLE_META } from "@/lib/types";

export default function TeamPage() {
  const { tickets, profiles, specialists } = useApp();
  const monthly = buildAnalyticsSnapshot(tickets, profiles, "monthly");

  return (
    <AppShell
      title="تیم کارشناسان فناوری اطلاعات"
      description="تخصص‌ها، وضعیت آنلاین، بار کاری فعلی و عملکرد ۳۰ روز اخیر کارشناسان واحد ICT"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {specialists.map((agent) => {
          const stats = monthly.agents.find((a) => a.agentId === agent.id);
          const activeLoad =
            (stats?.newCount ?? 0) +
            (stats?.inProgress ?? 0) +
            (stats?.waiting ?? 0);

          return (
            <Card
              key={agent.id}
              className="transition-all hover:border-primary/40 hover:shadow-md"
            >
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      name={agent.fullName}
                      color={agent.avatarColor}
                      isOnline={agent.isOnline}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-foreground">
                        {agent.fullName}
                      </h3>
                      <p className="truncate text-xs text-muted-foreground">
                        {agent.jobTitle ?? "کارشناس IT"}
                      </p>
                      <div
                        className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground"
                        dir="ltr"
                      >
                        <Mail className="size-3 shrink-0" />
                        <span className="truncate">{agent.email}</span>
                      </div>
                    </div>
                  </div>
                  <Badge className={ROLE_META[agent.role].badgeClass}>
                    {agent.isOnline ? "آنلاین" : "آفلاین"}
                  </Badge>
                </div>

                {/* Specialties */}
                <div className="flex flex-wrap gap-1.5">
                  {agent.specialties.map((cat) => (
                    <CategoryBadge key={cat} category={cat} />
                  ))}
                </div>

                {/* Mini Metrics */}
                <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-3 text-center">
                  <div>
                    <div className="text-lg font-bold tabular-nums text-foreground">
                      {toPersianDigits(activeLoad)}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      تیکت باز
                    </div>
                  </div>
                  <div className="border-x border-border">
                    <div className="text-lg font-bold tabular-nums text-emerald-700">
                      {toPersianDigits(stats?.resolved ?? 0)}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      حل‌شده (۳۰ روز)
                    </div>
                  </div>
                  <div>
                    <div className="text-lg font-bold tabular-nums text-primary">
                      {toPersianDigits(stats?.slaCompliance ?? 100)}٪
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      پایبندی SLA
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    میانگین حل:{" "}
                    {stats && stats.avgResolutionHours > 0
                      ? `${formatNumberFa(stats.avgResolutionHours, 1)} ساعت`
                      : "ثبت نشده"}
                  </span>
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                    <Link href={`/board?agent=${agent.id}`}>
                      تیکت‌ها روی کانبان
                      <ArrowLeft className="size-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
