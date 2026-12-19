"use client";

import {
  CheckCircle2,
  Database,
  Rocket,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useApp } from "@/components/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SettingsPage() {
  const { mode, resetDemoData } = useApp();

  return (
    <AppShell
      title="تنظیمات و راهنمای استقرار روی Vercel"
      description="وضعیت اتصال دیتابیس، موتور هوش مصنوعی و مراحل انتشار واقعی با Supabase"
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Status Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="size-4 text-primary" />
              وضعیت پایگاه‌داده و احراز هویت
            </CardTitle>
            <CardDescription>
              سامانه از دو حالت «دمو محلی» و «Supabase زنده» پشتیبانی می‌کند.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 p-3.5">
              <span className="text-xs font-medium text-foreground">
                حالت فعلی اجرا
              </span>
              <Badge
                className={
                  mode === "supabase"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-blue-50 text-blue-700 border-blue-200"
                }
              >
                {mode === "supabase"
                  ? "Supabase PostgreSQL (زنده)"
                  : "دمو تعاملی (ذخیره در مرورگر)"}
              </Badge>
            </div>

            <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p className="font-semibold text-foreground">
                اسکریپت کامل دیتابیس آماده شده است:
              </p>
              <code
                dir="ltr"
                className="block rounded-md border border-border bg-slate-950 px-3 py-2 text-[11px] text-slate-100"
              >
                supabase/migrations/001_init.sql
              </code>
              <p>
                شامل جداول <code>profiles</code>، <code>tickets</code> و{" "}
                <code>ticket_events</code>، ایندکس‌های بهینه گزارش‌گیری، قوانین
                امنیتی RLS و ویوی <code>agent_performance_daily</code>.
              </p>
            </div>

            {mode === "demo" && (
              <div className="pt-2">
                <Button variant="outline" size="sm" onClick={resetDemoData}>
                  <RotateCcw className="size-4" />
                  بازنشانی داده‌های نمونه به حالت اولیه
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Triage Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              موتور تحلیل هوشمند تیکت (AI Triage)
            </CardTitle>
            <CardDescription>
              مسیر API آماده در <code>/api/ai/triage</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <div className="flex items-center gap-2 text-emerald-700 font-medium">
              <CheckCircle2 className="size-4 shrink-0" />
              موتور طبقه‌بندی فارسی/انگلیسی فعال (تشخیص دسته، اولویت، SLA، کارشناس پیشنهادی و تیکت مشابه)
            </div>
            <p>
              برای اتصال به مدل‌های زبانی OpenAI در محیط سرور، کافی است متغیر{" "}
              <code dir="ltr" className="rounded bg-muted px-1 py-0.5 text-foreground">
                OPENAI_API_KEY
              </code>{" "}
              را در تنظیمات Vercel اضافه کنید تا به صورت خودکار ارتقا یابد.
            </p>
          </CardContent>
        </Card>

        {/* Vercel Deployment Checklist */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Rocket className="size-4 text-primary" />
              چک‌لیست دیپلوی در ۳ دقیقه روی Vercel + Supabase
            </CardTitle>
            <CardDescription>
              بدون نیاز به سرور جداگانه یا پیکربندی پیچیده DevOps
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ol className="space-y-3 text-xs leading-relaxed text-foreground">
              <li className="flex gap-3 rounded-lg border border-border p-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                  ۱
                </span>
                <div>
                  <strong>ساخت پروژه رایگان Supabase:</strong> در داشبورد
                  Supabase یک پروژه بسازید و محتوای فایل{" "}
                  <code dir="ltr" className="rounded bg-muted px-1.5 py-0.5">
                    supabase/migrations/001_init.sql
                  </code>{" "}
                  را در بخش SQL Editor اجرا کنید.
                </div>
              </li>
              <li className="flex gap-3 rounded-lg border border-border p-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                  ۲
                </span>
                <div>
                  <strong>تنظیم متغیرهای محیطی در Vercel:</strong> پروژه را روی
                  GitHub قرار دهید و در Vercel ایمپورت کنید. این دو کلید را اضافه
                  نمایید:
                  <pre
                    dir="ltr"
                    className="mt-2 overflow-x-auto rounded-md bg-slate-950 p-3 text-[11px] text-slate-100"
                  >
{`NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY`}
                  </pre>
                </div>
              </li>
              <li className="flex gap-3 rounded-lg border border-border p-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                  ۳
                </span>
                <div>
                  <strong>دیپلوی و معرفی کارشناسان:</strong> دکمه Deploy را
                  بزنید. پس از اولین ورود هر کاربر با ایمیل، نقش مدیر یا کارشناس
                  را در جدول <code>profiles</code> تغییر دهید.
                </div>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
