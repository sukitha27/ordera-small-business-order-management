import JsBarcode from "jsbarcode";
import { payload, type Sample } from "./simulator";

// A shared 12 dots/mm label keeps the screen, PDF and printer in sync.
export function labelImage(order: Sample) {
  const data = payload(order, order.waybill);
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1800;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "white";
  c.fillRect(0, 0, 1200, 1800);
  c.strokeStyle = "#111";
  c.lineWidth = 4;
  c.strokeRect(48, 48, 1104, 1704);
  function text(value: string, x: number, y: number, size: number, bold = false, center = false) {
    c.font = (bold ? "bold " : "") + size + "px Arial, sans-serif";
    c.textAlign = center ? "center" : "left";
    c.fillText(value, x, y, center ? 1000 : 1090 - x);
  }
  function rule(y: number) {
    c.fillRect(48, y, 1104, 4);
  }
  c.fillStyle = "#111";
  c.fillRect(48, 48, 1104, 120);
  c.fillStyle = "white";
  text("DEMO   /   NOT FOR SHIPPING", 600, 128, 58, true, true);
  c.fillStyle = "#111";
  text("ORDERA   /   TEST MODE", 94, 254, 44, true);
  text(order.id, 830, 254, 48, true);
  rule(300);
  const bars = document.createElement("canvas");
  JsBarcode(bars, data.waybill_id, {
    format: "CODE128",
    displayValue: false,
    width: 9,
    height: 252,
    margin: 0,
  });
  c.drawImage(bars, Math.round((1200 - bars.width) / 2), 360);
  text(data.waybill_id, 600, 708, 72, true, true);
  rule(756);
  c.save();
  c.translate(600, 1060);
  c.rotate(-0.35);
  c.fillStyle = "#ededed";
  text("DEMO", 0, 85, 300, true, true);
  c.restore();
  text("DELIVER TO", 96, 842, 40, true);
  text(data.customer_name, 96, 938, 70, true);
  text(data.customer_address, 96, 1015, 52);
  text(order.city + "   " + order.postal, 96, 1102, 65, true);
  text("Tel   " + data.customer_phone, 96, 1180, 48);
  rule(1230);
  text("FROM   /   Ordera Sample Shop", 96, 1310, 50, true);
  text("01 Sample Road, Colombo 00100", 96, 1382, 45);
  text("Tel   0000000000", 96, 1446, 42);
  rule(1498);
  text("CASH ON DELIVERY", 96, 1580, 40, true);
  text("LKR " + order.amount.toLocaleString("en-US"), 96, 1694, 88, true);
  return canvas.toDataURL("image/png");
}
export function paper(thermal: boolean) {
  return thermal
    ? { w: 100, h: 150, count: 1, lw: 100, lh: 150 }
    : { w: 210, h: 297, count: 4, lw: 94, lh: 141 };
}
export async function downloadLabels(images: string[], thermal: boolean, name: string) {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const mm = 72 / 25.4;
  const { w, h, count, lw, lh } = paper(thermal);
  for (let i = 0; i < images.length; i += count) {
    const page = doc.addPage([w * mm, h * mm]);
    for (const [j, src] of images.slice(i, i + count).entries()) {
      const image = await doc.embedPng(src);
      page.drawImage(image, {
        x: thermal ? 0 : (9 + (j % 2) * 98) * mm,
        y: thermal ? 0 : (150.5 - Math.floor(j / 2) * 145) * mm,
        width: lw * mm,
        height: lh * mm,
      });
    }
  }
  const bytes = await doc.save();
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "Ordera_DEMO_" + name + (thermal ? "_100x150" : "_A4") + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
