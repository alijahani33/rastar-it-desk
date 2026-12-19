"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DEPARTMENTS, ROLE_META } from "@/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const { mode, profiles, signInWithEmail, switchDemoUser } = useApp();

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState<string>(DEPARTMENTS[1]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function handleEmailLogin(usePassword: boolean, e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    const res = await signInWithEmail(email, {
      password: usePassword ? password : undefined,
      fullName,
      department,
    });
    setLoading(false);
    if (!res.ok) {
      setStatusMsg({ type: "err", text: res.message });
      return;
    }
    setStatusMsg({ type: "ok", text: res.message });
    if (mode === "demo" || usePassword) {
      router.push("/my-tickets");
    }
  }

  function handleQuickDemo(userId: string, destination: string) {
    switchDemoUser(userId);
    router.push(destination);
  }

  const demoShortcuts = [
    profiles.find((p) => p.id === "admin-1"),
    profiles.find((p) => p.id === "agent-1"),
    profiles.find((p) => p.id === "user-1"),
  ].filter(Boolean);

  return (
    <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-12">
      {/* Right Brand Panel (RTL Start) */}
      <div className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:col-span-5 lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-white">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <div className="text-base font-bold text-white">رَستار ICT</div>
            <div className="text-xs text-slate-400">
              سامانه مدیریت تیکت و پشتیبانی فناوری اطلاعات
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-3xl font-bold leading-snug text-white">
            یک میز خدمت ساده، دقیق و هوشمند برای تمام واحدهای سازمان
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            با ایمیل خود وارد شوید، مشکل فنی را در چند ثانیه ثبت کنید و مرحله به مرحله تا حل کامل آن را پیگیری نمایید.
          </p>

          <ul className="space-y-3 text-sm text-slate-200">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
              ورود سریع با ایمیل (بدون نیاز به مراحل پیچیده ثبت‌نام)
            </li>
            <li className="flex items-center gap-2.5">
              <Sparkles className="size-4 text-blue-400 shrink-0" />
              تشخیص هوشمند دسته‌بندی، اولویت و کارشناس پیشنهادی با AI
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
              کانبان برد زنده، پایش SLA و گزارش عملکرد روزانه تا سالانه
            </li>
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          طراحی‌شده با Next.js، shadcn/ui، Tailwind CSS و Supabase PostgreSQL — آماده استقرار روی Vercel
        </p>
      </div>

      {/* Left Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-2.5 lg:hidden">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-white">
              <ShieldCheck className="size-4.5" />
            </span>
            <span className="text-base font-bold text-foreground">رَستار ICT</span>
          </div>

          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-lg">ورود به سامانه</CardTitle>
                <Badge className="bg-blue-50 text-blue-700 border-blue-200">
                  {mode === "supabase" ? "Supabase Auth" : "حالت دمو"}
                </Badge>
              </div>
              <CardDescription>
                برای ثبت تیکت جدید و مشاهده وضعیت درخواست‌هایتان با ایمیل وارد شوید.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="email-link">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="email-link">
                    <Mail className="size-3.5" />
                    ورود سریع با ایمیل
                  </TabsTrigger>
                  <TabsTrigger value="password">
                    <KeyRound className="size-3.5" />
                    ایمیل و رمز عبور
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="email-link" className="pt-4">
                  <form
                    onSubmit={(e) => handleEmailLogin(false, e)}
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="login-email">ایمیل سازمانی یا شخصی</Label>
                      <Input
                        id="login-email"
                        type="email"
                        dir="ltr"
                        placeholder="you@company.ir"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    {mode === "demo" && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="login-name">نام و نام خانوادگی</Label>
                          <Input
                            id="login-name"
                            placeholder="مثلاً: رضا محمدی"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="login-dept">واحد سازمانی</Label>
                          <Select
                            id="login-dept"
                            value={department}
                            onChange={(e) => setDepartment(e.target.value)}
                          >
                            {DEPARTMENTS.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </div>
                    )}

                    <Button type="submit" className="w-full" disabled={loading}>
                      {loading ? "در حال بررسی..." : "ورود و مشاهده تیکت‌های من"}
                      <ArrowLeft className="size-4" />
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="password" className="pt-4">
                  <form
                    onSubmit={(e) => handleEmailLogin(true, e)}
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="login-email-pw">ایمیل</Label>
                      <Input
                        id="login-email-pw"
                        type="email"
                        dir="ltr"
                        placeholder="you@company.ir"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="login-pw">رمز عبور</Label>
                      <Input
                        id="login-pw"
                        type="password"
                        dir="ltr"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={loading}>
                      {loading ? "در حال ورود..." : "ورود به پنل"}
                      <ArrowLeft className="size-4" />
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>

              {statusMsg && (
                <p
                  className={`mt-4 rounded-md border px-3 py-2 text-xs ${
                    statusMsg.type === "err"
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {statusMsg.text}
                </p>
              )}
            </CardContent>
          </Card>

          {/* One-click Demo Switcher */}
          {mode === "demo" && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground">
                  ورود سریع با حساب‌های آماده دمو (برای ارائه و تست)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {demoShortcuts.map((p) => {
                  if (!p) return null;
                  const dest = p.role === "user" ? "/my-tickets" : "/board";
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleQuickDemo(p.id, dest)}
                      className="flex w-full items-center justify-between rounded-md border border-border bg-card px-3 py-2.5 text-start transition-colors hover:border-primary/40 hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          name={p.fullName}
                          color={p.avatarColor}
                          isOnline={p.isOnline}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground">
                            {p.fullName}
                          </div>
                          <div
                            className="text-[11px] text-muted-foreground truncate"
                            dir="ltr"
                          >
                            {p.email}
                          </div>
                        </div>
                      </div>
                      <Badge className={ROLE_META[p.role].badgeClass}>
                        {ROLE_META[p.role].label}
                      </Badge>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
