// This module owns only fictional orders. No transport, credentials or persistent storage.
export const stages = ["booked", "transit", "out", "failed", "delivered", "returned"] as const;
export type Stage = (typeof stages)[number];
export const next: Record<Stage, Stage[]> = {
  booked: ["transit"],
  transit: ["out"],
  out: ["delivered", "failed"],
  failed: ["out", "returned"],
  delivered: [],
  returned: [],
};
const samples = [
  ["Kandy", "20000", "10", "105", 2450],
  ["Kesbewa", "10306", "5", "4054", 3200],
  ["Kandy", "20000", "10", "105", 50],
  ["Kesbewa", "10306", "5", "4054", 1750],
] as const;
export function sampleOrders() {
  return samples.map(([city, postal, district, cityId, amount], index) => ({
    id: "TEST00" + (index + 1),
    city,
    postal,
    district,
    cityId,
    amount: Number(amount),
    events: [] as Stage[],
    waybill: "",
    error: false,
  }));
}
export type Sample = ReturnType<typeof sampleOrders>[number];
export function payload(o: Sample, waybill: string) {
  return {
    order_number: o.id,
    waybill_id: waybill,
    customer_name: "Sample " + o.id,
    customer_phone: "0000000000",
    customer_address: "Demo address",
    customer_city_name: o.city,
    customer_city_id: o.cityId,
    customer_district_id: o.district,
    customer_postal_code: o.postal,
    product_value: String(o.amount),
    cod_amount: String(o.amount),
    description: "Sample parcel",
    special_note: "",
  };
}
// Simulate /active_waybills and per order results from /add_bulk_orders.
// Invalid COD does not consume an active waybill.
export function dispatch(rows: Sample[], ids: string[]) {
  const available = samples
    .map((_, i) => String(900000001 + i))
    .filter((id) => !rows.some((o) => o.waybill === id));
  return rows.map((o) => {
    if (o.waybill || !ids.includes(o.id)) return o;
    const req = payload(o, available[0]);
    const amount = Number(req.cod_amount);
    if (!Number.isInteger(amount) || amount < 100 || amount > 500000) return { ...o, error: true };
    available.shift();
    return { ...o, waybill: req.waybill_id, error: false, events: ["booked" as const] };
  });
}
export function advance(o: Sample, stage: Stage) {
  const current = o.events.at(-1);
  if (!current || !next[current].includes(stage)) return o;
  return { ...o, events: [...o.events, stage] };
}
