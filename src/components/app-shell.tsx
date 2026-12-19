"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Inbox,
  Kanban,
  LayoutDashboard,
  LogIn,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/components/app-provider";
import { NewTicketDialog } from "@/components/new-ticket-dialog";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ROLE_META } from "@/lib/types";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function AppShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    mode,
    supabaseReady,
    profiles,
    tickets,
    currentUser,
    isStaff,
    switchDemoUser,
    setNewTicketModalOpen,
  } = useApp();

  const openCount = tickets.filter((t) => t.status !== "resolved").length;
  const myOpenCount = tickets.filter(
    (t) => t.createdBy === currentUser.id && t.status !== "resolved"
  ).length;

  const navItems: NavItem[] = [
    { href: "/", label: "نمای کلی", icon: LayoutDashboard },
    {
      href: "/board",
      label: "کانبان برد",
      icon: Kanban,
      badge: openCount > 0 ? openCount : undefined,
    },
    {
      href: "/my-tickets",
      label: "تیکت‌های من",
      icon: Inbox,
      badge: myOpenCount > 0 ? myOpenCount : undefined,
    },
    { href: "/reports", label: "گزارش عملکرد", icon: BarChart3 },
    { href: "/team", label: "کارشناسان IT", icon: Users },
    { href: "/settings", label: "تنظیمات و دیپلوی", icon: Settings },
  ];

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand mark */}
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-5">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 group"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-white shadow-sm">
            <ShieldCheck className="size-4.5" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-tight text-white">
              رَستار ICT
            </span>
            <span className="text-[11px] text-slate-400">
              مدیریت تیکت و پشتیبانی
            </span>
          </div>
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="بستن منو"
            className="rounded-md p-1 text-slate-400 hover:bg-sidebar-accent hover:text-white lg:hidden"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {/* Primary Action */}
      <div className="px-4 pt-4 pb-2">
        <Button
          className="w-full justify-center shadow-sm"
          onClick={() => {
            onNavigate?.();
            setNewTicketModalOpen(true);
          }}
        >
          <Plus className="size-4" />
          ثبت تیکت جدید
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        <p className="px-2.5 pb-1.5 text-[10px] font-semibold text-slate-500">
          فضای کاری واحد فناوری اطلاعات
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                active
                  ? "bg-primary/15 text-white ring-1 ring-primary/35"
                  : "text-slate-300 hover:bg-sidebar-accent hover:text-white"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-blue-400" : "text-slate-400"
                  )}
                />
                {item.label}
              </span>
              {typeof item.badge === "number" && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    active
                      ? "bg-primary text-white"
                      : "bg-slate-800 text-slate-300"
                  )}
                >
                  {toPersianDigits(item.badge)}
                </span>
              )}
            </Link>
          );
        })}

        <div className="pt-4">
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold text-slate-500">
            حساب کاربری
          </p>
          <Link
            href="/login"
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
              pathname === "/login"
                ? "bg-primary/15 text-white"
                : "text-slate-300 hover:bg-sidebar-accent hover:text-white"
            )}
          >
            <LogIn className="size-4 text-slate-400" />
            ورود با ایمیل سازمانی
          </Link>
        </div>
      </nav>

      {/* Bottom Profile + Demo Role Switcher */}
      <div className="border-t border-sidebar-border p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={currentUser.fullName}
            color={currentUser.avatarColor}
            isOnline={currentUser.isOnline}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-white">
              {currentUser.fullName}
            </div>
            <div className="truncate text-[11px] text-slate-400">
              {ROLE_META[currentUser.role].label}
            </div>
          </div>
        </div>

        {mode === "demo" && (
          <div className="space-y-1">
            <label
              htmlFor="demo-user-switch"
              className="block text-[10px] font-medium text-slate-400"
            >
              تغییر سریع نقش (حالت دمو)
            </label>
            <Select
              id="demo-user-switch"
              value={currentUser.id}
              onChange={(e) => switchDemoUser(e.target.value)}
              className="h-8 border-slate-700 bg-slate-900 text-xs text-slate-100"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({ROLE_META[p.role].label})
                </option>
              ))}
            </Select>
          </div>
        )}

        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>وضعیت پایگاه‌داده</span>
          <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            {mode === "supabase"
              ? "Supabase زنده"
              : supabaseReady
                ? "دمو (Supabase آماده)"
                : "حالت دمو"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Fixed Right Sidebar (RTL Start) */}
      <aside className="hidden w-[252px] shrink-0 border-e border-sidebar-border lg:sticky lg:top-0 lg:block lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Drawer (outside sticky header!) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 start-0 z-50 w-[264px] shadow-2xl">
            {renderSidebarContent(() => setMobileMenuOpen(false))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 py-2.5 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="lg:hidden"
              aria-label="باز کردن منو"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="size-4" />
            </Button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-foreground sm:text-lg">
                  {title}
                </h1>
                {!isStaff && (
                  <Badge className="bg-zinc-100 text-zinc-700 border-zinc-200">
                    نمای کاربر
                  </Badge>
                )}
              </div>
              {description && (
                <p className="truncate text-xs text-muted-foreground mt-0.5">
                  {description}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <Button
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => setNewTicketModalOpen(true)}
            >
              <Plus className="size-4" />
              تیکت جدید
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Create Ticket Modal (mounted outside sticky header!) */}
      <NewTicketDialog />
    </div>
  );
}
