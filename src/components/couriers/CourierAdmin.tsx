import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  Search,
  Settings2,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { courierAccessKey } from "./useCourierAccess";

type Platform = Tables<"courier_platform_controls">;
type MerchantControl = Tables<"courier_merchant_controls">;
type Merchant = {
  id: string;
  business_name: string;
  plan: string;
  is_suspended: boolean;
  deletion_scheduled_at: string | null;
};
type Access = "inherit" | "allow" | "block";
type GlobalDraft = Pick<Platform, "enabled" | "all_merchants" | "koombiyo_setup" | "koombiyo_test">;
type MerchantDraft = { access: Access; allow_setup: boolean; allow_test: boolean };

function merchantDraft(row?: MerchantControl): MerchantDraft {
  return {
    access: row?.access === "allow" || row?.access === "block" ? row.access : "inherit",
    allow_setup: row?.allow_setup ?? true,
    allow_test: row?.allow_test ?? true,
  };
}
function globalDraft(row: Platform): GlobalDraft {
  return {
    enabled: row.enabled,
    all_merchants: row.all_merchants,
    koombiyo_setup: row.koombiyo_setup,
    koombiyo_test: row.koombiyo_test,
  };
}
function effective(global: GlobalDraft, tenant: MerchantDraft) {
  const hub =
    global.enabled &&
    (tenant.access === "allow" || (tenant.access === "inherit" && global.all_merchants));
  return {
    hub,
    setup: hub && global.koombiyo_setup && tenant.allow_setup,
    test: hub && global.koombiyo_test && tenant.allow_test,
  };
}
function hasChanged<T>(a: T, b: T) {
  return JSON.stringify(a) !== JSON.stringify(b);
}

function Flag({ enabled, on, off }: { enabled: boolean; on: string; off: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        enabled
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : "bg-muted text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          enabled ? "bg-emerald-500" : "bg-muted-foreground/60",
        )}
        aria-hidden
      />
      {enabled ? on : off}
    </span>
  );
}

function Control({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-3">
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
          {description}
        </span>
      </span>
      <Switch aria-label={label} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  );
}

const accessLabels: Record<Access, string> = {
  inherit: "Follow global",
  allow: "Allow access",
  block: "Block access",
};

export function CourierAdmin({ merchants }: { merchants: Merchant[] }) {
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["courier-admin-controls", user?.id] as const;
  const query = useQuery({
    queryKey,
    enabled: !!user && isAdmin,
    retry: false,
    queryFn: async ({ signal }) => {
      const platform = await supabase
        .from("courier_platform_controls")
        .select("*")
        .eq("id", true)
        .abortSignal(signal)
        .single();
      if (platform.error) throw platform.error;
      const controls: MerchantControl[] = [];
      for (let from = 0; ; from += 500) {
        const result = await supabase
          .from("courier_merchant_controls")
          .select("*")
          .order("business_id")
          .range(from, from + 499)
          .abortSignal(signal);
        if (result.error) throw result.error;
        controls.push(...result.data);
        if (result.data.length < 500) break;
      }
      return { platform: platform.data, controls };
    },
  });
  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      queryClient.invalidateQueries({ queryKey: courierAccessKey }),
    ]);
  };
  const [search, setSearch] = useState("");
  const [chosen, choose] = useState<string | null>(null);

  if (!isAdmin) return null;
  if (query.isPending)
    return (
      <p role="status" className="rounded-xl border p-6 text-sm">
        Loading courier controls…
      </p>
    );
  if (query.isError)
    return (
      <div role="alert" className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-6">
        <p className="text-sm">Courier controls could not be loaded. No changes were made.</p>
        <Button variant="outline" disabled={query.isFetching} onClick={() => query.refetch()}>
          Retry
        </Button>
      </div>
    );

  const { platform, controls } = query.data;
  const controlMap = new Map(controls.map((row) => [row.business_id, row]));
  const active = merchants.filter((m) => !m.is_suspended && !m.deletion_scheduled_at);
  const count = active.filter(
    (m) => effective(platform, merchantDraft(controlMap.get(m.id))).hub,
  ).length;
  const demoCount = active.filter(
    (m) => effective(platform, merchantDraft(controlMap.get(m.id))).test,
  ).length;
  const filtered = merchants.filter((m) =>
    (m.business_name + " " + m.plan).toLowerCase().includes(search.trim().toLowerCase()),
  );
  const selected = active.find((m) => m.id === chosen);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Truck className="size-5 text-primary" aria-hidden />
              <h2 className="text-xl font-semibold tracking-tight">Courier control</h2>
            </div>
            <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
              Manage access to courier integrations without interrupting manual orders.
            </p>
          </div>
          <Flag enabled={platform.enabled} on="Integrations enabled" off="Integrations paused" />
        </div>
        <div className="mt-5 grid grid-cols-1 divide-y rounded-xl border bg-muted/20 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Merchant access</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {count}
              <span className="text-sm font-normal text-muted-foreground"> / {active.length}</span>
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Test Mode access</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {demoCount}
              <span className="text-sm font-normal text-muted-foreground"> / {active.length}</span>
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Live API connections</p>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold">
              <LockKeyhole className="size-4 text-muted-foreground" aria-hidden /> Not connected
            </p>
          </div>
        </div>
      </section>

      <GlobalEditor key={platform.updated_at} platform={platform} invalidate={invalidate} />

      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold">Merchant access</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Allow selected shops, restrict access or follow the global policy.
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              aria-label="Search merchants"
              placeholder="Search shops or plans"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="divide-y border-t sm:hidden">
          {filtered.map((m) => {
            const draft = merchantDraft(controlMap.get(m.id));
            const state = effective(platform, draft);
            const unavailable = m.is_suspended || !!m.deletion_scheduled_at;
            return (
              <article key={m.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold">{m.business_name}</p>
                    <p className="mt-1 text-xs capitalize text-muted-foreground">
                      {unavailable ? (m.is_suspended ? "Suspended" : "Deletion pending") : m.plan}
                    </p>
                  </div>
                  <Button
                    aria-label={"Manage " + m.business_name}
                    variant="outline"
                    size="sm"
                    disabled={unavailable}
                    onClick={() => choose(m.id)}
                  >
                    Manage
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{accessLabels[draft.access]}</p>
                <div className="flex flex-wrap gap-2">
                  <Flag enabled={state.hub && !unavailable} on="Hub available" off="Hub blocked" />
                  <Flag
                    enabled={state.test && !unavailable}
                    on="Test Mode on"
                    off="Test Mode off"
                  />
                  <Flag enabled={state.setup && !unavailable} on="Setup on" off="Setup off" />
                </div>
              </article>
            );
          })}
          {!filtered.length && (
            <p className="p-6 text-center text-sm text-muted-foreground">No matching merchants.</p>
          )}
        </div>
        <div className="relative hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[690px] text-left text-sm">
            <thead className="border-y bg-muted/30 text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-medium">Business</th>
                <th className="px-3 py-3 font-medium">Access policy</th>
                <th className="px-3 py-3 font-medium">Integration hub</th>
                <th className="px-3 py-3 font-medium">Test Mode</th>
                <th className="px-3 py-3 font-medium">Setup</th>
                <th aria-label="Manage" className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((m) => {
                const draft = merchantDraft(controlMap.get(m.id));
                const state = effective(platform, draft);
                const unavailable = m.is_suspended || !!m.deletion_scheduled_at;
                return (
                  <tr key={m.id} className="hover:bg-muted/20">
                    <td className="px-5 py-4">
                      <p className="font-medium">{m.business_name}</p>
                      <p className="mt-1 text-xs capitalize text-muted-foreground">
                        {unavailable ? (m.is_suspended ? "Suspended" : "Deletion pending") : m.plan}
                      </p>
                    </td>
                    <td className="px-3 py-4 text-xs">{accessLabels[draft.access]}</td>
                    <td className="px-3 py-4">
                      <Flag enabled={state.hub && !unavailable} on="Available" off="Blocked" />
                    </td>
                    <td className="px-3 py-4">
                      <Flag enabled={state.test && !unavailable} on="On" off="Off" />
                    </td>
                    <td className="px-3 py-4">
                      <Flag enabled={state.setup && !unavailable} on="On" off="Off" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        aria-label={"Manage " + m.business_name}
                        variant="outline"
                        size="sm"
                        disabled={unavailable}
                        onClick={() => choose(m.id)}
                      >
                        Manage <ArrowRight />
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {!filtered.length && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-sm text-muted-foreground">
                    No matching merchants.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t px-5 py-3 text-xs text-muted-foreground">
          {filtered.length} of {merchants.length} businesses
        </div>
      </section>
      {selected && (
        <MerchantEditor
          key={selected.id + (controlMap.get(selected.id)?.updated_at ?? "")}
          merchant={selected}
          platform={platform}
          current={controlMap.get(selected.id)}
          close={() => choose(null)}
          invalidate={invalidate}
        />
      )}
    </div>
  );
}

function GlobalEditor({
  platform,
  invalidate,
}: {
  platform: Platform;
  invalidate: () => Promise<void>;
}) {
  const initial = globalDraft(platform);
  const [draft, setDraft] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  const dirty = hasChanged(initial, draft);
  const change = (field: keyof GlobalDraft) => (value: boolean) =>
    setDraft((old) => ({ ...old, [field]: value }));
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("courier_platform_controls")
        .update(draft)
        .eq("id", true)
        .eq("updated_at", platform.updated_at)
        .select("id")
        .single();
      if (error) throw error;
    },
    onSuccess: async () => {
      setConfirm(false);
      await invalidate();
      toast.success("Global courier policy saved");
    },
    onError: () => toast.error("Could not save global policy. Refresh and try again."),
  });

  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex items-center gap-3 border-b p-5 sm:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
          <ShieldCheck className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-semibold">Global policy</h2>
          <p className="text-xs text-muted-foreground">Applies across the entire platform</p>
        </div>
      </div>
      <div className="divide-y px-5 sm:px-6">
        <Control
          label="Enable courier integrations"
          description="Master switch for the integration hub. Overrides all merchant access settings."
          checked={draft.enabled}
          onChange={change("enabled")}
          disabled={save.isPending}
        />
        <div className="py-4">
          <p className="text-sm font-semibold">Merchant rollout</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {[true, false].map((all) => (
              <button
                key={String(all)}
                aria-pressed={draft.all_merchants === all}
                disabled={save.isPending}
                onClick={() => change("all_merchants")(all)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                  draft.all_merchants === all ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                    draft.all_merchants === all && "border-primary text-primary",
                  )}
                >
                  {draft.all_merchants === all && <CheckCircle2 className="size-4" aria-hidden />}
                </span>
                <span>
                  <span className="block text-sm font-medium">
                    {all ? "All merchants" : "Selected merchants only"}
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                    {all
                      ? "Available unless a shop is blocked."
                      : "Only shops with an explicit allow policy."}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="py-3">
          <div className="flex items-center gap-3 pt-2">
            <img
              className="h-10 w-20 rounded-lg border bg-white object-contain p-1.5"
              src="/koombiyo.png"
              alt=""
            />
            <div>
              <h3 className="font-semibold">Koombiyo</h3>
              <p className="text-xs text-muted-foreground">API approval pending</p>
            </div>
          </div>
          <Control
            label="Allow Koombiyo setup"
            description="Merchants can record their onboarding progress."
            checked={draft.koombiyo_setup}
            onChange={change("koombiyo_setup")}
            disabled={save.isPending}
          />
          <Control
            label="Allow Koombiyo Test Mode"
            description="Sample bookings, delivery scenarios and demo waybills."
            checked={draft.koombiyo_test}
            onChange={change("koombiyo_test")}
            disabled={save.isPending}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-5 py-4 sm:px-6">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <LockKeyhole className="size-4" aria-hidden /> Live API booking remains disabled.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!dirty || save.isPending}
            onClick={() => setDraft(initial)}
          >
            Discard
          </Button>
          <Button disabled={!dirty || save.isPending} onClick={() => setConfirm(true)}>
            {save.isPending ? "Saving…" : "Save global policy"}
          </Button>
        </div>
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="w-[calc(100%-2rem)] rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Apply platform policy?</AlertDialogTitle>
            <AlertDialogDescription>
              {!draft.enabled
                ? "The integration hub will close for every merchant."
                : draft.all_merchants
                  ? "Merchant access will follow the new global settings and individual restrictions."
                  : "Only explicitly allowed merchants will have access."}{" "}
              Manual orders and existing waybills are unaffected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => save.mutate()}>Apply policy</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function MerchantEditor({
  merchant,
  platform,
  current,
  close,
  invalidate,
}: {
  merchant: Merchant;
  platform: Platform;
  current?: MerchantControl;
  close: () => void;
  invalidate: () => Promise<void>;
}) {
  const initial = merchantDraft(current);
  const [draft, setDraft] = useState(initial);
  const state = effective(platform, draft);
  const save = useMutation({
    mutationFn: async () => {
      const result = current
        ? await supabase
            .from("courier_merchant_controls")
            .update(draft)
            .eq("business_id", merchant.id)
            .eq("updated_at", current.updated_at)
            .select("business_id")
            .single()
        : await supabase
            .from("courier_merchant_controls")
            .insert({ business_id: merchant.id, ...draft })
            .select("business_id")
            .single();
      if (result.error) throw result.error;
    },
    onSuccess: async () => {
      close();
      await invalidate();
      toast.success("Merchant courier access saved");
    },
    onError: () => toast.error("Could not save merchant access. Refresh and try again."),
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) close();
      }}
    >
      <DialogContent className="max-h-[94dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl p-5 sm:p-6">
        <DialogTitle className="pr-6">Courier access · {merchant.business_name}</DialogTitle>
        <DialogDescription>
          Individual settings cannot override a disabled global master switch.
        </DialogDescription>
        <fieldset disabled={save.isPending} className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Access policy</legend>
          {(["inherit", "allow", "block"] as const).map((access) => (
            <label
              key={access}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm",
                draft.access === access && "border-primary bg-primary/5",
              )}
            >
              <input
                type="radio"
                name="merchant-access"
                value={access}
                checked={draft.access === access}
                onChange={() => setDraft({ ...draft, access })}
                className="size-4 accent-primary"
              />
              {accessLabels[access]}
            </label>
          ))}
          <Control
            label="Koombiyo setup access"
            description="Permit setup when the global setup switch is enabled."
            checked={draft.allow_setup}
            onChange={(value) => setDraft({ ...draft, allow_setup: value })}
            disabled={save.isPending}
          />
          <Control
            label="Koombiyo Test Mode access"
            description="Permit the demo booking and waybill workflow when globally available."
            checked={draft.allow_test}
            onChange={(value) => setDraft({ ...draft, allow_test: value })}
            disabled={save.isPending}
          />
        </fieldset>
        <div className="space-y-2 rounded-xl border bg-muted/30 p-4 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <Settings2 className="size-4" aria-hidden /> Effective access after saving
          </p>
          <div className="flex flex-wrap gap-2">
            <Flag enabled={state.hub} on="Hub available" off="Hub blocked" />
            <Flag enabled={state.setup} on="Setup on" off="Setup off" />
            <Flag enabled={state.test} on="Test Mode on" off="Test Mode off" />
          </div>
          {!platform.enabled && (
            <p className="text-xs text-muted-foreground">Paused by the platform master switch.</p>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" disabled={save.isPending} onClick={close}>
            Cancel
          </Button>
          <Button
            disabled={!hasChanged(initial, draft) || save.isPending}
            onClick={() => save.mutate()}
          >
            {save.isPending ? "Saving…" : "Save merchant access"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
