import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Sample } from "./simulator";
import { downloadLabels, labelImage, paper } from "./demoLabel";

export function DemoWaybills({
  orders,
  si,
  close,
}: {
  orders: Sample[];
  si: boolean;
  close: () => void;
}) {
  const [thermal, setThermal] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const images = useMemo(() => orders.map(labelImage), [orders]);
  const { w, h, count, lw, lh } = paper(thermal);
  const pages = Array.from({ length: Math.ceil(images.length / count) }, (_, i) =>
    images.slice(i * count, i * count + count),
  );
  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      await downloadLabels(images, thermal, orders.length === 1 ? orders[0].waybill : "batch");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent className="max-h-[94dvh] w-[95vw] max-w-2xl gap-3 overflow-y-auto rounded-xl p-4 sm:p-6">
        <DialogTitle className="pr-7">
          {si ? "ආදර්ශ වේබිල්" : "Demo waybills"} ({orders.length})
        </DialogTitle>
        <DialogDescription>
          {si
            ? "මුද්‍රණයේදී 100% පරිමාණය තෝරන්න. සැබෑ බෙදාහැරීම් සඳහා භාවිත නොකරන්න."
            : "Print at 100% scale. These sample labels are for testing only."}
        </DialogDescription>
        <div className="flex flex-wrap gap-2">
          {["100 × 150 mm", "A4"].map((s, i) => (
            <Button
              key={s}
              aria-pressed={thermal === (i === 0)}
              variant={thermal === (i === 0) ? "default" : "outline"}
              onClick={() => setThermal(i === 0)}
            >
              {s}
            </Button>
          ))}
        </div>
        <div className="max-h-[49dvh] overflow-y-auto rounded-xl bg-muted p-3">
          {pages.map((page, i) => (
            <div
              key={i}
              className="mx-auto mb-3 grid bg-white shadow-sm last:mb-0"
              style={{
                aspectRatio: w + "/" + h,
                maxWidth: thermal ? 315 : 530,
                gridTemplateColumns: thermal ? "100%" : "repeat(2,44.762%)",
                gridTemplateRows: thermal ? "100%" : "repeat(2,47.475%)",
                justifyContent: "center",
                alignContent: "center",
                columnGap: "1.905%",
                rowGap: "1.347%",
              }}
            >
              {page.map((src, j) => {
                const o = orders[i * count + j];
                return (
                  <img
                    key={o.id}
                    className="w-full"
                    src={src}
                    alt={"Demo " + o.id + " · " + o.waybill + " · " + o.city + " · LKR " + o.amount}
                  />
                );
              })}
            </div>
          ))}
        </div>
        {failed && (
          <p role="alert">
            {si ? "PDF සෑදිය නොහැක. නැවත උත්සාහ කරන්න." : "Could not generate the PDF. Please retry."}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer />
            {si ? "මුද්‍රණය" : "Print"}
          </Button>
          <Button disabled={busy} onClick={download}>
            <Download />
            {busy ? "…" : si ? "PDF බාගන්න" : "Download PDF"}
          </Button>
        </div>
      </DialogContent>
      {createPortal(
        <div id="demo-print" className="hidden" aria-hidden>
          <style>{`@media print {
 @page {size:${w}mm ${h}mm;margin:0}
 body > :not(#demo-print){display:none!important}
 html,body,html body[data-scroll-locked] {margin-right:0!important;margin:0!important;padding:0!important;overflow:visible!important;background:white!important}
 #demo-print {display:block!important}
 #demo-print section{display:grid;grid-template-columns:repeat(${thermal ? 1 : 2},${lw}mm);grid-auto-rows:${lh}mm;gap:4mm;justify-content:center;align-content:center;width:${w}mm;height:${h}mm;break-inside:avoid}
 #demo-print section+section{break-before:page}
 #demo-print img{width:${lw}mm;height:${lh}mm}
 }`}</style>
          {pages.map((page, i) => (
            <section key={i}>
              {page.map((src, j) => (
                <img key={j} src={src} alt="" />
              ))}
            </section>
          ))}
        </div>,
        document.body,
      )}
    </Dialog>
  );
}
