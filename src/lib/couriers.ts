import { COURIERS } from "./i18n";

export type Courier = (typeof COURIERS)[number];

export const setupStages = ["not_started", "awaiting_approval", "approved", "key_saved"] as const;
export type SetupStage = (typeof setupStages)[number];

// Keep manual assignment separate from provider onboarding and any future verified connection.
type Partner = {
  name: Courier;
  logo: string;
  setup?: { provider: string; portal: string };
};

export const partners = [
  {
    name: "Koombiyo",
    logo: "/koombiyo.png",
    setup: { provider: "koombiyo", portal: "https://client.koombiyodelivery.lk/" },
  },
  { name: "Domex", logo: "/domex.png" },
  { name: "Trans Express", logo: "/texpress.png" },
  { name: "Pronto", logo: "/pronto_logo.png" },
  { name: "Fardar", logo: "/fadar.png" },
] as const satisfies readonly Partner[];

export type Setup = Extract<(typeof partners)[number], { setup: unknown }>["setup"];

export function isCourier(value: string): value is Courier {
  return COURIERS.some((courier) => courier === value);
}

export function isStage(value: string): value is SetupStage {
  return setupStages.some((stage) => stage === value);
}
