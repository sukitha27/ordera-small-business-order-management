import { useState } from "react";
import { ArrowUpRight, ChevronRight, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { setupStages, type Setup, type SetupStage } from "@/lib/couriers";
import { courierCopy } from "./copy";
import { useCourierSetup } from "./useCourierSettings";

export function CourierSetup({ businessId, setup }: { businessId: string; setup: Setup }) {
  const { lang, t } = useAuth();
  const copy = courierCopy[lang];
  const { status, save } = useCourierSetup(businessId, setup.provider);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<SetupStage>("not_started");

  if (status.isError) {
    return (
      <div
        role="alert"
        className="col-start-2 row-start-2 flex flex-wrap items-center gap-2 text-xs"
      >
        {copy.loadError}
        <Button
          variant="outline"
          size="sm"
          disabled={status.isFetching}
          onClick={() => status.refetch()}
        >
          {copy.retry}
        </Button>
      </div>
    );
  }
  if (status.isPending)
    return (
      <span role="status" className="col-start-2 row-start-2 text-xs">
        {copy.loading}
      </span>
    );

  const current = status.data;
  const started = current !== "not_started";
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (save.isPending) return;
        if (next) {
          setDraft(current);
          save.reset();
        }
        setOpen(next);
      }}
    >
      <span className="col-start-2 row-start-2 self-start text-xs leading-relaxed text-muted-foreground">
        {started ? copy.stages[current] : copy.manual}
      </span>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="col-start-3 row-start-1 h-9 justify-self-end gap-1 rounded-lg sm:row-span-2 border-emerald-700/25 px-3 text-emerald-800 hover:bg-emerald-50 dark:border-emerald-300/25 dark:text-emerald-300 dark:hover:bg-emerald-300/10"
        >
          {started ? copy.manage : copy.prepare}
          <ChevronRight aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent
        lang={lang}
        className="max-h-[92dvh] w-[calc(100%-1.5rem)] gap-5 overflow-y-auto rounded-2xl p-5 sm:rounded-2xl sm:p-7"
      >
        <DialogHeader className="text-left">
          <DialogTitle className="pr-4 text-xl leading-snug">{copy.setupTitle}</DialogTitle>
          <DialogDescription className="leading-relaxed">{copy.setupHint}</DialogDescription>
        </DialogHeader>
        <fieldset disabled={save.isPending}>
          <legend className="mb-2 text-sm font-medium">{copy.prompt}</legend>
          <div className="divide-y overflow-hidden rounded-xl border">
            {setupStages.map((stage) => (
              <label
                key={stage}
                className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 text-sm transition-colors hover:bg-muted has-checked:bg-emerald-50 has-checked:text-emerald-950 dark:has-checked:bg-emerald-400/10 dark:has-checked:text-emerald-200"
              >
                <input
                  type="radio"
                  className="size-4 shrink-0 accent-emerald-700 dark:accent-emerald-400"
                  name="setupStage"
                  value={stage}
                  checked={draft === stage}
                  onChange={() => {
                    save.reset();
                    setDraft(stage);
                  }}
                />
                {copy.stages[stage]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2 rounded-xl bg-muted/60 p-4 text-sm leading-relaxed">
          <p aria-live="polite">{copy.next[draft]}</p>
          <a
            href={setup.portal}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-emerald-800 underline-offset-4 hover:underline dark:text-emerald-300"
          >
            {copy.portal} <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </div>
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {copy.privacy}
        </p>
        {save.isError && (
          <p role="alert" className="text-sm text-destructive">
            {copy.saveError}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" disabled={save.isPending} onClick={() => setOpen(false)}>
            {t("cancel")}
          </Button>
          <Button
            disabled={save.isPending || current === draft}
            className="rounded-lg bg-emerald-800 text-white hover:bg-emerald-900"
            onClick={() =>
              save.mutate(draft, {
                onSuccess: () => {
                  setOpen(false);
                  toast.success(copy.savedProgress);
                },
              })
            }
          >
            {save.isPending ? copy.saving : copy.saveProgress}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
