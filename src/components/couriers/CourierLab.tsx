import { DemoWaybills } from "./DemoWaybills";
import type { Sample } from "./simulator";
import { useState } from "react";
import { FlaskConical, ArrowRight, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { sampleOrders, dispatch, advance, next, type Stage } from "./simulator";

export function CourierLab() {
  const { lang } = useAuth();
  const si = lang === "si";
  const [open, setOpen] = useState(false);
  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-amber-500/40 bg-card">
      <div className="flex flex-wrap items-center gap-3 bg-amber-500/5 p-4 sm:px-6">
        <FlaskConical aria-hidden className="size-5 text-amber-700 dark:text-amber-300" />
        <div className="min-w-44 flex-1">
          <h2 className="font-semibold">Koombiyo · Test Mode</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {si
              ? "ආදර්ශ ඇණවුම් පමණයි. Koombiyo වෙත කිසිවක් යවන්නේ නැහැ."
              : "Practice with sample orders. Nothing is sent to Koombiyo."}
          </p>
        </div>
        <Button
          variant={open ? "outline" : "default"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? (
            <>
              {si ? "ඉවත් වන්න" : "Exit test"} <X />
            </>
          ) : (
            <>
              {si ? "අත්හදා බලන්න" : "Try Test Mode"} <ArrowRight />
            </>
          )}
        </Button>
      </div>
      {open && <Simulation si={si} />}
    </section>
  );
}

function Simulation({ si }: { si: boolean }) {
  const [connected, connect] = useState(false);
  const [rows, setRows] = useState(sampleOrders);
  const [ids, select] = useState<string[]>([]);
  const [result, report] = useState("");
  const labels: Record<Stage, string> = si
    ? {
        booked: "වෙන් කළා",
        transit: "ප්‍රවාහනයේ",
        out: "බෙදාහැරීමට පිටත් විය",
        delivered: "භාර දුන්නා",
        failed: "භාර දීමට නොහැකි විය",
        returned: "ආපසු එවීය",
      }
    : {
        booked: "Booked",
        transit: "In transit",
        out: "Out for delivery",
        delivered: "Delivered",
        failed: "Delivery failed",
        returned: "Returned",
      };
  const [preview, show] = useState<Sample[]>([]);
  const booked = rows.filter((o) => o.waybill);
  const pending = rows.filter((o) => !o.waybill);
  function book() {
    const updated = dispatch(rows, ids);
    const rejected = updated.filter((o) => ids.includes(o.id) && o.error);
    setRows(updated);
    select(rejected.map((o) => o.id));
    report(
      si
        ? ids.length - rejected.length + " සාර්ථකයි · " + rejected.length + " නිවැරදි කළ යුතුයි"
        : ids.length - rejected.length + " booked · " + rejected.length + " need review",
    );
  }
  return (
    <div className="border-t p-4 sm:p-6">
      <p className="text-sm text-muted-foreground">
        {si
          ? "API යතුරක් අවශ්‍ය නැහැ. මෙය වසා දැමූ විට හෝ පිටුව නැවත විවෘත කළ විට සියලු අත්හදා බැලීම් මැකේ."
          : "No API key needed. Exiting or refreshing clears this practice session."}
      </p>
      {!connected ? (
        <Button className="mt-4" onClick={() => connect(true)}>
          {si ? "ආදර්ශ ගිණුම සම්බන්ධ කරන්න" : "Connect demo account"}
        </Button>
      ) : (
        <>
          <div className="my-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <strong className="text-emerald-700 dark:text-emerald-300">
              {si ? "ආදර්ශ ගිණුම සම්බන්ධයි" : "Demo account connected"}
            </strong>
            <Button
              variant="ghost"
              onClick={() => {
                setRows(sampleOrders());
                select([]);
                report("");
                connect(false);
              }}
            >
              <RotateCcw />
              {si ? "නැවත අරඹන්න" : "Reset test"}
            </Button>
          </div>
          {preview.length > 0 && <DemoWaybills orders={preview} si={si} close={() => show([])} />}
          {booked.length > 1 && (
            <Button className="mb-3" onClick={() => show(booked)}>
              {si ? "සියලු වේබිල්" : "Bulk waybills"} ({booked.length})
            </Button>
          )}
          {pending.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted p-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-emerald-700"
                  checked={ids.length === pending.length}
                  onChange={(e) => select(e.target.checked ? pending.map((o) => o.id) : [])}
                />
                {si ? "සියල්ල තෝරන්න" : "Select all pending"}
              </label>
              <Button disabled={!ids.length} onClick={book}>
                {si ? "ආදර්ශ ඇණවුම් යවන්න" : "Simulate booking"} ({ids.length})
              </Button>
            </div>
          )}
          <p role="status" className="mt-3 text-sm font-medium">
            {result}
          </p>
          {pending.some((o) => o.id === "TEST003" && o.amount < 100) && (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {si
                ? "TEST003 හි COD අගය අඩුයි. එය යවා දෝෂය නිවැරදි කර නැවත උත්සාහ කරන්න."
                : "TEST003 has a low COD amount. Include it to practice correcting a rejected booking."}
            </p>
          )}
          <div className="divide-y">
            {rows.map((o) => {
              const stage = o.events.at(-1);
              return (
                <article key={o.id} className="space-y-3 py-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 font-medium">
                      {!stage && (
                        <input
                          type="checkbox"
                          className="size-4 accent-emerald-700"
                          aria-label={o.id}
                          checked={ids.includes(o.id)}
                          onChange={(e) =>
                            select(
                              e.target.checked ? [...ids, o.id] : ids.filter((id) => id !== o.id),
                            )
                          }
                        />
                      )}
                      {o.id} · {o.city}
                    </label>
                    {stage ? (
                      <span>COD · Rs. {o.amount}</span>
                    ) : (
                      <label className="flex items-center gap-2">
                        COD · Rs.
                        <input
                          type="number"
                          aria-label={o.id + " COD"}
                          min={100}
                          max={500000}
                          className="h-9 w-28 rounded-lg border bg-background px-2"
                          value={o.amount || ""}
                          onChange={(e) => {
                            const amount = Number(e.target.value);
                            setRows(
                              rows.map((r) => (r === o ? { ...r, amount, error: false } : r)),
                            );
                            report("");
                          }}
                        />
                      </label>
                    )}
                  </div>
                  {o.error && (
                    <p role="alert" className="text-amber-800 dark:text-amber-300">
                      {si
                        ? "රු. 100 සිට 500,000 දක්වා පූර්ණ අගයක් ඇතුළත් කරන්න."
                        : "Enter a whole COD amount from Rs. 100 to Rs. 500,000 and retry."}
                    </p>
                  )}
                  {stage && (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-amber-500/10 px-2 py-1 font-mono text-xs">
                          DEMO · {o.waybill}
                        </span>
                        <strong aria-live="polite">{labels[stage]}</strong>
                        <Button variant="outline" size="sm" onClick={() => show([o])}>
                          {si ? "වේබිල බලන්න" : "View waybill"}
                        </Button>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {o.events.map((s) => labels[s]).join(" → ")}
                      </p>
                      {next[stage].length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {si ? "ඊළඟ සිදුවීම" : "Simulate next"}
                          </span>
                          {next[stage].map((s) => (
                            <Button
                              variant="outline"
                              size="sm"
                              key={s}
                              onClick={() =>
                                setRows(rows.map((r) => (r === o ? advance(r, s) : r)))
                              }
                            >
                              {stage === "failed" && s === "out"
                                ? si
                                  ? "නැවත බෙදාහරින්න"
                                  : "Retry delivery"
                                : labels[s]}
                            </Button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
