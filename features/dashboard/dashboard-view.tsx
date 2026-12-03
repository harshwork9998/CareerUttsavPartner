"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Mail, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

import { HeroSection } from "@/features/dashboard/hero-section";
import { PackageSection } from "@/features/dashboard/package-section";
import { SeminarSection } from "@/features/dashboard/seminar-section";
import {
  RepresentativesSection,
  hasRepresentativeAllocation,
} from "@/features/dashboard/representatives-section";
import { SubmissionsSection } from "@/features/dashboard/submissions-section";
import { PasswordModal } from "@/features/dashboard/password-modal";
import {
  applyCommittedPartnerToDashboard,
  applyRemovedDocumentToDashboard,
  mergeDashboardPayload,
  type PartnerDashboardCache,
} from "@/lib/portal-dashboard-merge";
import { shouldApplyPatchResult } from "@/lib/portal-patch-sequence";
import type { Partner } from "@/lib/types";

type DashboardPayload = PartnerDashboardCache;

async function fetchDashboard(): Promise<DashboardPayload> {
  const res = await fetch("/api/partner", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (res.status === 503 || res.headers.get("x-cu-auth") === "unavailable") {
    throw new Error("unavailable");
  }
  if (res.status === 401) {
    if (res.headers.get("x-cu-auth") === "stale") {
      throw new Error("stale");
    }
    throw new Error("unauthorized");
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "failed");
  }
  return res.json();
}

export function DashboardView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const patchSeq = useRef(0);
  const appliedPatchSeq = useRef(0);

  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: ["partner-dashboard"],
    queryFn: async () => {
      const payload = await fetchDashboard();
      const current = queryClient.getQueryData<DashboardPayload>([
        "partner-dashboard",
      ]);
      return mergeDashboardPayload(current, payload);
    },
    retry: false,
    staleTime: 60_000,
    refetchOnMount: false,
    placeholderData: (previous) => previous,
  });

  const openChangePassword = () => {
    setPasswordOpen(true);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
    router.replace("/login");
    router.refresh();
  };


  const applyCommittedPartner = (partner: Partner) => {
    queryClient.setQueryData<DashboardPayload>(["partner-dashboard"], (current) =>
      applyCommittedPartnerToDashboard(current, partner)
    );
  };

  const onStorageCommitted = (partner: Partner) => {
    applyCommittedPartner(partner);
  };

  useEffect(() => {
    if (isPending || error?.message !== "unauthorized") return;
    let cancelled = false;
    (async () => {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (cancelled) return;
      router.replace("/login");
      router.refresh();
    })();
    return () => {
      cancelled = true;
    };
  }, [isPending, error, router]);

  type PartnerPatchResult = DashboardPayload | { ok: true };

  const applyDashboardPayload = (payload: PartnerPatchResult) => {
    if (!payload || typeof payload !== "object" || !("partner" in payload)) return;
    queryClient.setQueryData<DashboardPayload>(["partner-dashboard"], (current) =>
      mergeDashboardPayload(current, payload)
    );
  };

  const patchMutation = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const seq = ++patchSeq.current;
      const res = await fetch("/api/partner", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        credentials: "same-origin",
      });
      const json = (await res.json().catch(() => null)) as
        | PartnerPatchResult
        | { error?: string }
        | null;
      if (!res.ok) {
        throw new Error(
          (json && "error" in json && json.error) ? json.error : "Save failed"
        );
      }
      return { payload: json as PartnerPatchResult, seq };
    },
    onSuccess: (result, variables) => {
      if (variables.action === "change_password") return;
      if (!shouldApplyPatchResult(appliedPatchSeq.current, result.seq)) return;
      appliedPatchSeq.current = result.seq;
      applyDashboardPayload(result.payload);
    },
  });

  const savingAction = patchMutation.isPending
    ? String(patchMutation.variables?.action ?? "patch")
    : null;
  const isSaving = (action: string) => savingAction === action;

  if (isPending && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cu-red" />
      </div>
    );
  }

  if (!data) {
    if (error?.message === "unauthorized") {
      return null;
    }
    if (error?.message === "unavailable" || error?.message === "stale") {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
          <p className="font-display text-2xl font-bold">
            {error.message === "stale"
              ? "Your session was updated"
              : "The portal is temporarily unavailable"}
          </p>
          <button type="button" onClick={() => void refetch()} className="cu-btn-primary">
            Retry
          </button>
        </div>
      );
    }
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-5 text-center">
        <p className="cu-eyebrow">Something went wrong</p>
        <h1 className="font-display text-3xl font-bold">
          Couldn&apos;t load your workspace
        </h1>
        <p className="max-w-sm text-sm font-medium text-ink-soft">
          {error?.message && error.message !== "failed"
            ? error.message
            : "Something went wrong while loading your package. You can retry or sign out and try again."}
        </p>
        <div className="flex gap-3">
          <button type="button" onClick={() => void refetch()} className="cu-btn-primary">
            Retry
          </button>
          <button type="button" onClick={logout} className="cu-btn-ghost !py-3">
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (data.mustChangePassword) {
    return (
      <div className="min-h-screen bg-paper">
        <PasswordModal
          open
          allowLater={false}
          onSave={async (password) => {
            await patchMutation.mutateAsync({
              action: "change_password",
              password,
            });
            setPasswordOpen(false);
            await refetch();
          }}
        />
        <div className="flex min-h-screen items-end justify-center pb-10">
          <button type="button" onClick={logout} className="cu-btn-ghost">
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const { partner, packages, seminarTopics, uploadStatus } = data;
  if (!uploadStatus) return null;

  return (
    <>
      {isFetching && data ? (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 bg-cu-red/30"
          aria-hidden
        >
          <div className="h-full w-1/3 animate-pulse bg-cu-red" />
        </div>
      ) : null}
      <div className="fixed inset-x-0 top-0 z-[60] bg-cu-red text-white">
        <div className="cu-wrap flex min-h-8 items-center justify-center gap-6 py-1.5 text-[12px] font-semibold">
          <a
            href="mailto:info@careeruttsav.in"
            className="opacity-95 transition hover:opacity-100"
          >
            info@careeruttsav.in
          </a>
          <span className="hidden text-white/40 sm:inline">·</span>
          <a
            href="https://www.careeruttsav.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden opacity-95 transition hover:opacity-100 sm:inline"
          >
            www.careeruttsav.in
          </a>
        </div>
      </div>

      <header className="cu-nav sticky top-8 z-50 pt-4">
        <div className="cu-wrap relative z-10 grid grid-cols-[auto_1fr] items-center gap-4 sm:gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/career-uttsav-logo.png"
            alt="Career Uttsav"
            className="h-14 w-auto sm:h-16 lg:h-[68px]"
          />

          <div className="cu-nav-pill flex min-w-0 items-center justify-between gap-2 px-2.5 py-2 sm:gap-4 sm:px-4 sm:py-2.5 sm:pl-5">
            <p className="min-w-0 truncate pl-1 text-sm font-semibold text-ink sm:pl-0 sm:text-base">
              {partner.name}
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={openChangePassword}
                className="h-10 rounded-full border border-line bg-white px-3 text-xs font-bold text-ink-soft transition hover:border-ink hover:text-ink sm:px-4 sm:text-sm"
              >
                Change password
              </button>
              <button
                type="button"
                onClick={logout}
                className="h-10 rounded-full border-2 border-ink px-4 text-sm font-bold transition hover:bg-ink hover:text-paper"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="cu-wrap pb-20 pt-14 sm:pt-16">
        <HeroSection
          partner={partner}
          packages={packages}
          onCommitted={onStorageCommitted}
          onLogoRemove={async () => {
            queryClient.setQueryData<DashboardPayload>(
              ["partner-dashboard"],
              (current) => applyRemovedDocumentToDashboard(current, "logo")
            );
            await patchMutation.mutateAsync({
              action: "remove_document",
              kind: "logo",
            });
          }}
        />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.5 }}
          className="mt-12 grid gap-6 lg:grid-cols-[1.25fr_0.9fr] lg:items-start"
        >
          <div className="min-w-0 space-y-6">
            <PackageSection packages={packages} />
            <SeminarSection
              packages={packages}
              catalog={seminarTopics ?? null}
              saving={isSaving("seminar_topics")}
              onRefresh={() => void refetch()}
              onSaveTopics={async (topics, confirm) => {
                const res = await fetch("/api/partner", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "seminar_topics",
                    topics,
                    confirm,
                  }),
                  credentials: "same-origin",
                });
                const payload = (await res.json().catch(() => null)) as
                  | (DashboardPayload & { error?: string })
                  | null;
                if (!res.ok) {
                  throw new Error(payload?.error ?? "Could not save topics.");
                }
                if (payload?.partner) {
                  applyDashboardPayload(payload);
                }
              }}
            />
            {hasRepresentativeAllocation(packages) ? (
              <RepresentativesSection
                partner={partner}
                packages={packages}
                saving={isSaving("representatives")}
                onSave={async (payload) => {
                  await patchMutation.mutateAsync({
                    action: "representatives",
                    eventId: payload.eventId,
                    count: payload.count,
                    representatives: payload.representatives,
                  });
                }}
              />
            ) : null}
          </div>

          <div className="min-w-0 lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
            <SubmissionsSection
              partner={partner}
              packages={packages}
              uploadStatus={uploadStatus}
              saving={Boolean(
                savingAction &&
                  !["representatives", "seminar_topics", "change_password"].includes(
                    savingAction
                  )
              )}
              onSaveText={async (field, value) => {
                await patchMutation.mutateAsync({
                  action: "text_field",
                  field,
                  value,
                });
              }}
              onStorageCommitted={onStorageCommitted}
              onAdCreativeCommitted={onStorageCommitted}
              onSaveSpeakers={async (eventId, seminarId, speakers) => {
                await patchMutation.mutateAsync({
                  action: "seminar_speakers",
                  eventId,
                  seminarId,
                  speakers,
                });
              }}
            />
          </div>
        </motion.div>

        <footer className="mt-16 border-t border-line pt-8 text-center">
          <p className="font-display text-2xl font-bold tracking-tight">
            Questions about your submissions?{" "}
            <em className="not-italic text-cu-red">We&apos;re here to help.</em>
          </p>
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-medium text-ink-soft">
            <a
              href="mailto:info@careeruttsav.in"
              className="inline-flex items-center gap-1.5 font-bold text-cu-red hover:underline"
            >
              <Mail className="h-4 w-4" strokeWidth={2.25} />
              info@careeruttsav.in
            </a>
            <a
              href="tel:+919113064877"
              className="inline-flex items-center gap-1.5 font-bold text-cu-red hover:underline"
            >
              <Phone className="h-4 w-4" strokeWidth={2.25} />
              9113064877
            </a>
          </p>
        </footer>
      </main>

      <PasswordModal
        open={passwordOpen}
        allowLater={false}
        onClose={() => {
          setPasswordOpen(false);
        }}
        onSave={async (password) => {
          await patchMutation.mutateAsync({
            action: "change_password",
            password,
          });
          setPasswordOpen(false);
          await refetch();
        }}
      />
    </>
  );
}
