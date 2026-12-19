"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DEMO_PROFILES, buildSeedEvents, buildSeedTickets } from "@/lib/seed-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  PRIORITY_META,
  STATUS_META,
  type CreateTicketInput,
  type Profile,
  type Ticket,
  type TicketCategory,
  type TicketEvent,
  type TicketPriority,
  type TicketStatus,
  type UserRole,
} from "@/lib/types";

const STORAGE_KEY = "rastar_it_desk_state_v1";

interface ToastItem {
  id: string;
  message: string;
  tone: "success" | "info" | "error";
}

interface PersistedState {
  profiles: Profile[];
  tickets: Ticket[];
  events: TicketEvent[];
  currentUserId: string;
  nextCode: number;
}

interface DbProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  department: string;
  job_title: string | null;
  specialties: TicketCategory[] | null;
  is_online: boolean;
  avatar_color: string;
}

interface DbTicketRow {
  id: string;
  ticket_code: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  department: string;
  created_by: string;
  assigned_to: string | null;
  sla_due_at: string;
  first_response_at: string | null;
  resolved_at: string | null;
  ai_suggested_category: TicketCategory | null;
  ai_suggested_priority: TicketPriority | null;
  ai_confidence: number | null;
  ai_summary: string | null;
  created_at: string;
  updated_at: string;
}

interface DbEventRow {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  event_type: TicketEvent["eventType"];
  body: string | null;
  meta: Record<string, string> | null;
  is_internal: boolean;
  created_at: string;
}

function mapProfileRow(row: DbProfileRow): Profile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    department: row.department,
    jobTitle: row.job_title ?? undefined,
    specialties: row.specialties ?? [],
    isOnline: row.is_online,
    avatarColor: row.avatar_color,
  };
}

function mapTicketRow(row: DbTicketRow, profileMap: Map<string, Profile>): Ticket {
  const creator = profileMap.get(row.created_by);
  return {
    id: row.id,
    ticketCode: row.ticket_code,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    status: row.status,
    department: row.department,
    createdBy: row.created_by,
    creatorName: creator?.fullName ?? "کاربر",
    creatorEmail: creator?.email ?? "",
    assignedTo: row.assigned_to,
    slaDueAt: row.sla_due_at,
    firstResponseAt: row.first_response_at,
    resolvedAt: row.resolved_at,
    aiSuggestedCategory: row.ai_suggested_category,
    aiSuggestedPriority: row.ai_suggested_priority,
    aiConfidence: row.ai_confidence,
    aiSummary: row.ai_summary,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapEventRow(row: DbEventRow, profileMap: Map<string, Profile>): TicketEvent {
  const actor = row.actor_id ? profileMap.get(row.actor_id) : undefined;
  return {
    id: row.id,
    ticketId: row.ticket_id,
    actorId: row.actor_id,
    actorName: actor?.fullName ?? "سیستم",
    actorRole: actor?.role,
    eventType: row.event_type,
    body: row.body ?? undefined,
    meta: row.meta ?? undefined,
    isInternal: row.is_internal,
    createdAt: row.created_at,
  };
}

interface AppContextValue {
  mode: "demo" | "supabase";
  supabaseReady: boolean;
  isLiveSession: boolean;
  hydrated: boolean;
  profiles: Profile[];
  tickets: Ticket[];
  events: TicketEvent[];
  currentUser: Profile;
  isStaff: boolean;
  isAdmin: boolean;
  specialists: Profile[];
  newTicketModalOpen: boolean;
  setNewTicketModalOpen: (open: boolean) => void;
  // Actions
  switchDemoUser: (userId: string) => void;
  signInWithEmail: (
    email: string,
    options?: {
      password?: string;
      fullName?: string;
      department?: string;
      role?: UserRole;
    }
  ) => Promise<{ ok: boolean; message: string }>;
  signOut: () => Promise<void>;
  createTicket: (input: CreateTicketInput) => Ticket;
  updateTicketStatus: (ticketId: string, status: TicketStatus) => void;
  assignTicket: (ticketId: string, agentId: string | null) => void;
  updateTicketPriority: (ticketId: string, priority: TicketPriority) => void;
  updateTicketCategory: (ticketId: string, category: TicketCategory) => void;
  addTicketMessage: (ticketId: string, body: string, isInternal?: boolean) => void;
  resetDemoData: () => void;
  getProfileById: (id: string | null | undefined) => Profile | undefined;
  toast: (message: string, tone?: "success" | "info" | "error") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeInitialState(): PersistedState {
  return {
    profiles: DEMO_PROFILES,
    tickets: buildSeedTickets(),
    events: buildSeedEvents(),
    currentUserId: "admin-1",
    nextCode: 1051,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const supabaseReady = isSupabaseConfigured();
  const [state, setState] = useState<PersistedState>(() => makeInitialState());
  const [liveUserId, setLiveUserId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [newTicketModalOpen, setNewTicketModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isLiveSession = Boolean(supabaseReady && liveUserId);
  const mode: "demo" | "supabase" = isLiveSession ? "supabase" : "demo";

  const toast = useCallback(
    (message: string, tone: "success" | "info" | "error" = "success") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const loadSupabaseData = useCallback(async (userId: string) => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const [{ data: profileRows }, { data: ticketRows }, { data: eventRows }] =
      await Promise.all([
        supabase.from("profiles").select("*"),
        supabase
          .from("tickets")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("ticket_events")
          .select("*")
          .order("created_at", { ascending: true }),
      ]);

    const mappedProfiles = ((profileRows as DbProfileRow[] | null) ?? []).map(
      mapProfileRow
    );
    if (mappedProfiles.length === 0) return;

    const profileMap = new Map(mappedProfiles.map((p) => [p.id, p]));
    const mappedTickets = ((ticketRows as DbTicketRow[] | null) ?? []).map((r) =>
      mapTicketRow(r, profileMap)
    );
    const mappedEvents = ((eventRows as DbEventRow[] | null) ?? []).map((r) =>
      mapEventRow(r, profileMap)
    );

    setState({
      profiles: mappedProfiles,
      tickets: mappedTickets,
      events: mappedEvents,
      currentUserId: userId,
      nextCode: 1051 + mappedTickets.length,
    });
  }, []);

  // Hydrate persisted demo state + listen to live Supabase auth session
  useEffect(() => {
    let active = true;

    async function init() {
      if (supabaseReady) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          // Support PKCE ?code= redirect callbacks when no server route exists
          const params = new URLSearchParams(window.location.search);
          const code = params.get("code");
          if (code) {
            try {
              await supabase.auth.exchangeCodeForSession(code);
              params.delete("code");
              const nextSearch = params.toString();
              const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
              window.history.replaceState({}, "", cleanUrl);
            } catch {
              // Ignore invalid/expired code
            }
          }

          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user && active) {
            setLiveUserId(user.id);
            await loadSupabaseData(user.id);
            setHydrated(true);
            return;
          }
        }
      }

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as PersistedState;
          if (
            Array.isArray(parsed.tickets) &&
            Array.isArray(parsed.profiles) &&
            Array.isArray(parsed.events) &&
            parsed.currentUserId
          ) {
            setState(parsed);
          }
        }
      } catch {
        // Ignore corrupt storage
      } finally {
        if (active) setHydrated(true);
      }
    }

    init();

    if (supabaseReady) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user) {
            setLiveUserId(session.user.id);
            void loadSupabaseData(session.user.id);
          } else {
            setLiveUserId(null);
            setState(makeInitialState());
          }
        });
        return () => {
          active = false;
          subscription.unsubscribe();
        };
      }
    }

    return () => {
      active = false;
    };
  }, [supabaseReady, loadSupabaseData]);

  // Persist changes to localStorage only in demo mode
  useEffect(() => {
    if (!hydrated || isLiveSession) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state, hydrated, isLiveSession]);

  const currentUser = useMemo(() => {
    return (
      state.profiles.find((p) => p.id === state.currentUserId) ??
      state.profiles[0] ??
      DEMO_PROFILES[0]
    );
  }, [state.profiles, state.currentUserId]);

  const isStaff = currentUser.role === "agent" || currentUser.role === "admin";
  const isAdmin = currentUser.role === "admin";

  const specialists = useMemo(
    () => state.profiles.filter((p) => p.role === "agent" || p.role === "admin"),
    [state.profiles]
  );

  const getProfileById = useCallback(
    (id: string | null | undefined) => {
      if (!id) return undefined;
      return state.profiles.find((p) => p.id === id);
    },
    [state.profiles]
  );

  const switchDemoUser = useCallback(
    (userId: string) => {
      if (isLiveSession) return;
      const target = state.profiles.find((p) => p.id === userId);
      if (!target) return;
      setState((prev) => ({ ...prev, currentUserId: userId }));
      toast(`حساب فعال به «${target.fullName}» تغییر یافت.`, "info");
    },
    [isLiveSession, state.profiles, toast]
  );

  const signInWithEmail = useCallback(
    async (
      email: string,
      options?: {
        password?: string;
        fullName?: string;
        department?: string;
        role?: UserRole;
      }
    ): Promise<{ ok: boolean; message: string }> => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || !normalized.includes("@")) {
        return { ok: false, message: "لطفاً یک نشانی ایمیل معتبر وارد کنید." };
      }

      if (supabaseReady) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          if (options?.password) {
            const { data, error } = await supabase.auth.signInWithPassword({
              email: normalized,
              password: options.password,
            });
            if (error) {
              // Offer clean sign-up hint when account does not exist yet
              return { ok: false, message: "ایمیل یا رمز عبور نامعتبر است." };
            }
            if (data.user) {
              setLiveUserId(data.user.id);
              await loadSupabaseData(data.user.id);
            }
            toast("ورود زنده با Supabase انجام شد.", "success");
            return { ok: true, message: "ورود با موفقیت انجام شد." };
          }
          const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
          const { error } = await supabase.auth.signInWithOtp({
            email: normalized,
            options: {
              emailRedirectTo: `${window.location.origin}${basePath}/my-tickets/`,
            },
          });
          if (error) {
            return {
              ok: false,
              message: "ارسال لینک ورود ناموفق بود؛ تنظیمات ایمیل Supabase را بررسی کنید.",
            };
          }
          toast("لینک ورود یک‌بارمصرف به ایمیل شما ارسال شد.", "success");
          return {
            ok: true,
            message: "لینک ورود یک‌بارمصرف به ایمیل شما ارسال شد. صندوق ورودی را بررسی کنید.",
          };
        }
      }

      // Demo fallback
      let createdProfile: Profile | null = null;
      setState((prev) => {
        const existing = prev.profiles.find(
          (p) => p.email.toLowerCase() === normalized
        );
        if (existing) {
          createdProfile = existing;
          return { ...prev, currentUserId: existing.id };
        }
        const nameGuess =
          options?.fullName?.trim() ||
          normalized.split("@")[0].replace(/[._-]/g, " ");
        const newProfile: Profile = {
          id: `user-${Date.now()}`,
          email: normalized,
          fullName: nameGuess,
          role: options?.role ?? "user",
          department: options?.department ?? "عمومی",
          jobTitle: "کاربر سازمانی",
          specialties: [],
          isOnline: true,
          avatarColor: "#334155",
        };
        createdProfile = newProfile;
        return {
          ...prev,
          profiles: [...prev.profiles, newProfile],
          currentUserId: newProfile.id,
        };
      });

      toast(
        createdProfile
          ? `خوش آمدید! ورود با ایمیل ${normalized} انجام شد.`
          : "ورود با موفقیت انجام شد.",
        "success"
      );
      return { ok: true, message: "ورود با موفقیت انجام شد." };
    },
    [supabaseReady, loadSupabaseData, toast]
  );

  const signOut = useCallback(async () => {
    if (supabaseReady) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) await supabase.auth.signOut();
    }
    setLiveUserId(null);
    toast("از حساب کاربری خارج شدید.", "info");
  }, [supabaseReady, toast]);

  const createTicket = useCallback(
    (input: CreateTicketInput): Ticket => {
      const nowIso = new Date().toISOString();
      const slaHours = PRIORITY_META[input.priority].slaHours;
      const slaDueAt = new Date(Date.now() + slaHours * 3600000).toISOString();
      const tempId = `t-${Date.now()}`;
      const ticketCode = `IT-${state.nextCode}`;

      const newTicket: Ticket = {
        id: tempId,
        ticketCode,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        priority: input.priority,
        status: "new",
        department: input.department || currentUser.department || "عمومی",
        createdBy: currentUser.id,
        creatorName: currentUser.fullName,
        creatorEmail: currentUser.email,
        assignedTo: input.assignedTo ?? null,
        slaDueAt,
        firstResponseAt: null,
        resolvedAt: null,
        aiSuggestedCategory: input.aiSuggestedCategory ?? null,
        aiSuggestedPriority: input.aiSuggestedPriority ?? null,
        aiConfidence: input.aiConfidence ?? null,
        aiSummary: input.aiSummary ?? null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const createdEvent: TicketEvent = {
        id: `e-${Date.now()}-1`,
        ticketId: tempId,
        actorId: currentUser.id,
        actorName: currentUser.fullName,
        actorRole: currentUser.role,
        eventType: "created",
        body: `تیکت ${ticketCode} با اولویت «${PRIORITY_META[input.priority].label}» ثبت شد.`,
        isInternal: false,
        createdAt: nowIso,
      };

      setState((prev) => ({
        ...prev,
        nextCode: prev.nextCode + 1,
        tickets: [newTicket, ...prev.tickets],
        events: [...prev.events, createdEvent],
      }));

      if (isLiveSession) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          void supabase
            .from("tickets")
            .insert({
              title: newTicket.title,
              description: newTicket.description,
              category: newTicket.category,
              priority: newTicket.priority,
              status: "new",
              department: newTicket.department,
              created_by: currentUser.id,
              assigned_to: newTicket.assignedTo,
              sla_due_at: slaDueAt,
              ai_suggested_category: newTicket.aiSuggestedCategory,
              ai_suggested_priority: newTicket.aiSuggestedPriority,
              ai_confidence: newTicket.aiConfidence,
              ai_summary: newTicket.aiSummary,
            })
            .select()
            .single()
            .then(({ data, error }) => {
              if (!error && data) {
                const realRow = data as DbTicketRow;
                void supabase.from("ticket_events").insert({
                  ticket_id: realRow.id,
                  actor_id: currentUser.id,
                  event_type: "created",
                  body: `تیکت ${realRow.ticket_code} ثبت شد.`,
                  is_internal: false,
                });
                void loadSupabaseData(currentUser.id);
              }
            });
        }
      }

      toast(`تیکت ${ticketCode} با موفقیت ثبت شد.`, "success");
      return newTicket;
    },
    [state.nextCode, currentUser, isLiveSession, loadSupabaseData, toast]
  );

  const updateTicketStatus = useCallback(
    (ticketId: string, status: TicketStatus) => {
      const nowIso = new Date().toISOString();
      let changedLabel = "";
      let changedCode = "";

      setState((prev) => {
        const target = prev.tickets.find((t) => t.id === ticketId);
        if (!target || target.status === status) return prev;
        changedCode = target.ticketCode;
        changedLabel = STATUS_META[status].shortLabel;

        const nextTickets = prev.tickets.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            status,
            firstResponseAt:
              t.firstResponseAt ?? (isStaff && status !== "new" ? nowIso : null),
            resolvedAt: status === "resolved" ? nowIso : null,
            updatedAt: nowIso,
          };
        });

        const ev: TicketEvent = {
          id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          ticketId,
          actorId: currentUser.id,
          actorName: currentUser.fullName,
          actorRole: currentUser.role,
          eventType: status === "resolved" ? "resolved" : "status_changed",
          body: `وضعیت از «${STATUS_META[target.status].shortLabel}» به «${STATUS_META[status].shortLabel}» تغییر کرد.`,
          isInternal: false,
          createdAt: nowIso,
        };

        return {
          ...prev,
          tickets: nextTickets,
          events: [...prev.events, ev],
        };
      });

      if (isLiveSession && !ticketId.startsWith("t-")) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          void supabase
            .from("tickets")
            .update({ status })
            .eq("id", ticketId)
            .then(() => {
              void supabase.from("ticket_events").insert({
                ticket_id: ticketId,
                actor_id: currentUser.id,
                event_type: status === "resolved" ? "resolved" : "status_changed",
                body: `وضعیت به «${STATUS_META[status].shortLabel}» تغییر کرد.`,
                is_internal: false,
              });
            });
        }
      }

      if (changedCode) {
        toast(`تیکت ${changedCode} به مرحله «${changedLabel}» منتقل شد.`, "info");
      }
    },
    [currentUser, isStaff, isLiveSession, toast]
  );

  const assignTicket = useCallback(
    (ticketId: string, agentId: string | null) => {
      const nowIso = new Date().toISOString();
      const agent = agentId
        ? state.profiles.find((p) => p.id === agentId)
        : undefined;

      setState((prev) => {
        const target = prev.tickets.find((t) => t.id === ticketId);
        if (!target || target.assignedTo === agentId) return prev;

        const nextTickets = prev.tickets.map((t) =>
          t.id === ticketId ? { ...t, assignedTo: agentId, updatedAt: nowIso } : t
        );

        const ev: TicketEvent = {
          id: `e-${Date.now()}-a`,
          ticketId,
          actorId: currentUser.id,
          actorName: currentUser.fullName,
          actorRole: currentUser.role,
          eventType: "assigned",
          body: agent
            ? `تیکت به «${agent.fullName}» تخصیص داده شد.`
            : "تخصیص کارشناس برداشته شد.",
          isInternal: false,
          createdAt: nowIso,
        };

        return {
          ...prev,
          tickets: nextTickets,
          events: [...prev.events, ev],
        };
      });

      if (isLiveSession && !ticketId.startsWith("t-")) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          void supabase
            .from("tickets")
            .update({ assigned_to: agentId })
            .eq("id", ticketId);
        }
      }

      toast(
        agent ? `تیکت به ${agent.fullName} ارجاع شد.` : "تخصیص تیکت لغو شد.",
        "info"
      );
    },
    [state.profiles, currentUser, isLiveSession, toast]
  );

  const updateTicketPriority = useCallback(
    (ticketId: string, priority: TicketPriority) => {
      const nowIso = new Date().toISOString();
      let newDueIso = nowIso;

      setState((prev) => {
        const target = prev.tickets.find((t) => t.id === ticketId);
        if (!target || target.priority === priority) return prev;

        newDueIso = new Date(
          new Date(target.createdAt).getTime() +
            PRIORITY_META[priority].slaHours * 3600000
        ).toISOString();

        const nextTickets = prev.tickets.map((t) =>
          t.id === ticketId
            ? { ...t, priority, slaDueAt: newDueIso, updatedAt: nowIso }
            : t
        );

        const ev: TicketEvent = {
          id: `e-${Date.now()}-p`,
          ticketId,
          actorId: currentUser.id,
          actorName: currentUser.fullName,
          actorRole: currentUser.role,
          eventType: "priority_changed",
          body: `اولویت به «${PRIORITY_META[priority].label}» تغییر کرد.`,
          isInternal: false,
          createdAt: nowIso,
        };

        return {
          ...prev,
          tickets: nextTickets,
          events: [...prev.events, ev],
        };
      });

      if (isLiveSession && !ticketId.startsWith("t-")) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          void supabase
            .from("tickets")
            .update({ priority, sla_due_at: newDueIso })
            .eq("id", ticketId);
        }
      }

      toast(`اولویت تیکت به «${PRIORITY_META[priority].label}» به‌روزرسانی شد.`);
    },
    [currentUser, isLiveSession, toast]
  );

  const updateTicketCategory = useCallback(
    (ticketId: string, category: TicketCategory) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId ? { ...t, category, updatedAt: nowIso } : t
        ),
      }));

      if (isLiveSession && !ticketId.startsWith("t-")) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          void supabase.from("tickets").update({ category }).eq("id", ticketId);
        }
      }

      toast("دسته‌بندی تیکت به‌روزرسانی شد.");
    },
    [isLiveSession, toast]
  );

  const addTicketMessage = useCallback(
    (ticketId: string, body: string, isInternal = false) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      const nowIso = new Date().toISOString();

      setState((prev) => {
        const target = prev.tickets.find((t) => t.id === ticketId);
        if (!target) return prev;

        const nextTickets = prev.tickets.map((t) => {
          if (t.id !== ticketId) return t;
          return {
            ...t,
            firstResponseAt:
              t.firstResponseAt ?? (isStaff && !isInternal ? nowIso : null),
            updatedAt: nowIso,
          };
        });

        const ev: TicketEvent = {
          id: `e-${Date.now()}-m`,
          ticketId,
          actorId: currentUser.id,
          actorName: currentUser.fullName,
          actorRole: currentUser.role,
          eventType: isInternal ? "internal_note" : "comment",
          body: trimmed,
          isInternal,
          createdAt: nowIso,
        };

        return {
          ...prev,
          tickets: nextTickets,
          events: [...prev.events, ev],
        };
      });

      if (isLiveSession && !ticketId.startsWith("t-")) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          void supabase.from("ticket_events").insert({
            ticket_id: ticketId,
            actor_id: currentUser.id,
            event_type: isInternal ? "internal_note" : "comment",
            body: trimmed,
            is_internal: isInternal,
          });
        }
      }

      toast(
        isInternal ? "یادداشت داخلی ثبت شد." : "پاسخ شما با موفقیت ارسال شد.",
        "success"
      );
    },
    [currentUser, isStaff, isLiveSession, toast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = makeInitialState();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    toast("داده‌های نمونه به حالت اولیه بازنشانی شدند.", "info");
  }, [toast]);

  const value = useMemo<AppContextValue>(
    () => ({
      mode,
      supabaseReady,
      isLiveSession,
      hydrated,
      profiles: state.profiles,
      tickets: state.tickets,
      events: state.events,
      currentUser,
      isStaff,
      isAdmin,
      specialists,
      newTicketModalOpen,
      setNewTicketModalOpen,
      switchDemoUser,
      signInWithEmail,
      signOut,
      createTicket,
      updateTicketStatus,
      assignTicket,
      updateTicketPriority,
      updateTicketCategory,
      addTicketMessage,
      resetDemoData,
      getProfileById,
      toast,
    }),
    [
      mode,
      supabaseReady,
      isLiveSession,
      hydrated,
      state.profiles,
      state.tickets,
      state.events,
      currentUser,
      isStaff,
      isAdmin,
      specialists,
      newTicketModalOpen,
      switchDemoUser,
      signInWithEmail,
      signOut,
      createTicket,
      updateTicketStatus,
      assignTicket,
      updateTicketPriority,
      updateTicketCategory,
      addTicketMessage,
      resetDemoData,
      getProfileById,
      toast,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {/* Crisp RTL Toast stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 start-4 z-[90] flex flex-col gap-2"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-xs font-medium shadow-lg transition-all ${
              item.tone === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : item.tone === "info"
                  ? "border-slate-700 bg-slate-900 text-white"
                  : "border-emerald-200 bg-white text-slate-900"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                item.tone === "error"
                  ? "bg-rose-500"
                  : item.tone === "info"
                    ? "bg-blue-400"
                    : "bg-emerald-500"
              }`}
            />
            <span>{item.message}</span>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
