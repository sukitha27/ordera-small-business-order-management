import { useCourierAccess } from "@/components/couriers/useCourierAccess";
import { CourierLab } from "@/components/couriers/CourierLab";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, Truck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CourierSetup } from "@/components/couriers/CourierSetup";
import { useDefaultCourier, useSaveDefault } from "@/components/couriers/useCourierSettings";
import { courierCopy } from "@/components/couriers/copy";
import { isCourier, partners } from "@/lib/couriers";
import { cn } from "@/lib/utils";
import { COURIERS } from "@/lib/i18n";

export const Route = createFileRoute("/_app/settings_/couriers")({
  component: CourierPage,
});

function CourierPage() {
  const { business, user, t, lang } = useAuth();
  const owner = business && business.user_id === user?.id;
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-7 lg:p-10" lang={lang}>
      <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/settings" className="inline-flex items-center gap-2 hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t("settings")}
        </Link>
        {owner && (
          <>
            <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{business.business_name}</span>
          </>
        )}
      </div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">
        {t("courierIntegrations")}
      </h1>
      {owner ? (
        <CourierHub key={business.id} businessId={business.id} />
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          {courierCopy[lang].loadError}
        </p>
      )}
    </div>
  );
}

function CourierHub({ businessId }: { businessId: string }) {
  const { lang } = useAuth();
  const copy = courierCopy[lang];
  const access = useCourierAccess(businessId);
  if (access.isPending)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {copy.loading}
      </p>
    );
  if (access.isError)
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-5 text-sm"
      >
        {copy.loadError}
        <Button variant="outline" disabled={access.isFetching} onClick={() => access.refetch()}>
          {copy.retry}
        </Button>
      </div>
    );
  if (!access.data.hub_enabled)
    return (
      <div className="rounded-xl border bg-card p-6">
        <h2 className="font-semibold">
          {lang === "si" ? "කුරියර් ඒකාබද්ධ කිරීම දැනට අක්‍රියයි" : "Courier integrations are unavailable"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {lang === "si"
            ? "ඔබට සුපුරුදු පරිදි ඇණවුම් සහ වේබිල් අංක ඇතුළත් කළ හැකිය."
            : "You can continue to manage orders and enter waybill numbers manually."}
        </p>
        <Button variant="outline" className="mt-4" asChild>
          <Link to="/settings">{lang === "si" ? "සැකසුම් වෙත" : "Back to settings"}</Link>
        </Button>
      </div>
    );
  return (
    <AvailableCourierHub
      businessId={businessId}
      setupEnabled={access.data.setup_enabled}
      testEnabled={access.data.test_enabled}
    />
  );
}

function AvailableCourierHub({
  businessId,
  setupEnabled,
  testEnabled,
}: {
  businessId: string;
  setupEnabled: boolean;
  testEnabled: boolean;
}) {
  const { lang } = useAuth();
  const copy = courierCopy[lang];
  const preference = useDefaultCourier(businessId);
  const save = useSaveDefault(businessId);

  return (
    <>
      <section className="relative isolate overflow-hidden rounded-2xl bg-[#103d34] p-5 text-white sm:p-7">
        <img
          src="/courier-route.svg"
          alt=""
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden h-[65%] w-[39%] object-contain object-right min-[380px]:block sm:h-full sm:w-[47%]"
        />
        <div className="w-full">
          <h2 className="flex items-center gap-2 text-base font-semibold min-[380px]:w-[65%] sm:w-[53%] sm:text-lg">
            <Truck className="size-5 text-emerald-300" aria-hidden="true" />
            {copy.defaultLabel}
          </h2>
          <p className="mb-4 mt-1 max-w-sm text-sm leading-relaxed text-emerald-50/85 min-[380px]:w-[65%] sm:w-[53%]">
            {copy.defaultHint}
          </p>
          {preference.isError ? (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
              {copy.loadError}
              <Button
                variant="secondary"
                disabled={preference.isFetching}
                onClick={() => preference.refetch()}
              >
                {copy.retry}
              </Button>
            </div>
          ) : preference.isPending ? (
            <p role="status" className="flex h-11 items-center text-sm">
              {copy.loading}
            </p>
          ) : (
            <Select
              value={preference.data ?? "none"}
              disabled={save.isPending}
              onValueChange={(value) => {
                if (value !== "none" && !isCourier(value)) return;
                save.mutate(value === "none" ? null : value, {
                  onSuccess: () => toast.success(copy.saved),
                });
              }}
            >
              <SelectTrigger
                aria-label={copy.defaultLabel}
                className="h-11 max-w-xs rounded-lg sm:w-[52%] border-white/30 bg-white/10 px-4 font-medium text-white hover:bg-white/15 focus:ring-emerald-300"
              >
                {save.isPending ? copy.saving : <SelectValue />}
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{copy.perOrder}</SelectItem>
                {COURIERS.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {save.isError && (
            <p role="alert" className="mt-3 text-sm text-amber-200">
              {copy.saveError}
            </p>
          )}
        </div>
      </section>

      {testEnabled && <CourierLab />}

      <section className="mt-8">
        <h2 className="text-lg font-semibold">{copy.partners}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{copy.manualHint}</p>
        <ul className="mt-4 divide-y overflow-hidden rounded-2xl border bg-card">
          {partners.map((partner) => (
            <li
              key={partner.name}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 p-3 min-[375px]:p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:gap-x-5 sm:px-6"
            >
              <div className="row-span-2 grid h-11 w-12 min-[375px]:w-16 shrink-0 place-items-center rounded-lg border bg-white px-1.5 sm:h-12 sm:w-24 sm:px-2">
                <img className="h-8 w-full object-contain" src={partner.logo} alt="" />
              </div>
              <div className="col-start-2 row-start-1 flex flex-wrap items-center gap-x-2 gap-y-1 self-end">
                <h3 className="text-sm font-semibold sm:text-base">{partner.name}</h3>
                {!preference.isError && preference.data === partner.name && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">
                    <Check className="size-3" aria-hidden="true" />
                    {copy.preferred}
                  </span>
                )}
              </div>
              {"setup" in partner && setupEnabled ? (
                <CourierSetup businessId={businessId} setup={partner.setup} />
              ) : (
                <span className="col-start-2 row-start-2 self-start text-xs leading-relaxed text-muted-foreground">
                  {copy.manual}
                </span>
              )}
              <Link
                to="/orders"
                search={{ courierFilter: partner.name }}
                aria-label={partner.name + " " + copy.viewOrders}
                className={cn(
                  "col-start-3 inline-flex min-h-9 items-center justify-end gap-1 text-right text-xs font-medium text-emerald-800 underline-offset-4 hover:underline sm:col-start-4 sm:row-span-2 sm:row-start-1 sm:text-sm dark:text-emerald-300",
                  "setup" in partner && setupEnabled ? "row-start-2" : "row-span-2 row-start-1",
                )}
              >
                {copy.viewOrders}
                <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
