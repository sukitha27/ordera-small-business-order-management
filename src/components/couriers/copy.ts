import type { Lang } from "@/lib/i18n";
import type { SetupStage } from "@/lib/couriers";

const en = {
  defaultLabel: "Default courier",
  defaultHint: "Preselect a courier for new orders. You can change it on each order.",
  perOrder: "Choose per order",
  preferred: "Default",
  partners: "Delivery partners",
  manualHint: "Bookings are manual. Add the waybill number to each order after booking.",
  viewOrders: "View orders",
  manual: "Manual entry",
  prepare: "Set up",
  manage: "Update",
  loading: "Loading settings…",
  loadError: "Couldn’t load this setting.",
  retry: "Retry",
  saveError: "Couldn’t save your changes. Please try again.",
  saving: "Saving…",
  saved: "Default courier updated",
  savedProgress: "Setup progress saved",
  setupTitle: "Koombiyo setup",
  setupHint: "Save your progress here. Ordera won’t connect to Koombiyo or send orders yet.",
  prompt: "Where are you in the setup process?",
  portal: "Open Koombiyo portal",
  saveProgress: "Save progress",
  privacy: "Keep your API key and password private. Ordera only saves the step you select.",
  stages: {
    not_started: "Not started",
    awaiting_approval: "Waiting for approval",
    approved: "Account approved",
    key_saved: "API key ready",
  },
  next: {
    not_started: "Create a merchant account in the Koombiyo client portal.",
    awaiting_approval:
      "Wait for Koombiyo to verify your account. You can keep entering waybills manually.",
    approved:
      "In the portal, open Settings, find API KEY and choose Create. Set a separate API password and store the key securely. Koombiyo shows it once.",
    key_saved:
      "Your preparation is complete. Keep booking directly with Koombiyo until Ordera supports a live connection.",
  },
};

type Copy = Record<Exclude<keyof typeof en, "stages" | "next">, string> & {
  stages: Record<SetupStage, string>;
  next: Record<SetupStage, string>;
};

export const courierCopy: Record<Lang, Copy> = {
  en,
  si: {
    defaultLabel: "ප්‍රධාන කුරියර් සේවාව",
    defaultHint: "නව ඇණවුම් සඳහා මෙම සේවාව තෝරා තිබේ. අවශ්‍ය විට එක් එක් ඇණවුමට එය වෙනස් කරන්න.",
    perOrder: "ඇණවුම අනුව තෝරන්න",
    preferred: "ප්‍රධාන",
    partners: "බෙදාහැරීමේ සේවා",
    manualHint: "දැනට කුරියර් සේවාව හරහා වෙන් කර, ඇණවුමට වේබිල් අංකය ඇතුළත් කරන්න.",
    viewOrders: "ඇණවුම් බලන්න",
    manual: "අතින් ඇතුළත් කිරීම",
    prepare: "සකසන්න",
    manage: "වෙනස් කරන්න",
    loading: "සැකසුම් ලබා ගනිමින්…",
    loadError: "සැකසුම ලබා ගත නොහැකි විය.",
    retry: "නැවත උත්සාහ කරන්න",
    saveError: "වෙනස්කම් සුරැකිය නොහැකි විය. නැවත උත්සාහ කරන්න.",
    saving: "සුරකිමින්…",
    saved: "ප්‍රධාන කුරියර් සේවාව වෙනස් කළා",
    savedProgress: "ප්‍රගතිය සුරැකුවා",
    setupTitle: "Koombiyo ගිණුම සූදානම් කිරීම",
    setupHint: "ඔබේ ප්‍රගතිය මෙහි සුරකින්න. දැනට Ordera වෙතින් Koombiyo වෙත සම්බන්ධ වීම හෝ ඇණවුම් යැවීම සිදු නොවේ.",
    prompt: "ඔබේ ගිණුම දැන් තිබෙන්නේ කුමන අදියරේද?",
    portal: "Koombiyo වෙත යන්න",
    saveProgress: "ප්‍රගතිය සුරකින්න",
    privacy: "API යතුර සහ මුරපදය රහසිගතව තබා ගන්න. Ordera සුරකින්නේ ඔබ තෝරන අදියර පමණයි.",
    stages: {
      not_started: "තවම ආරම්භ කර නැත",
      awaiting_approval: "අනුමැතිය ලැබී නැත",
      approved: "ගිණුම අනුමත කර ඇත",
      key_saved: "API යතුර සූදානම්",
    },
    next: {
      not_started: "Koombiyo වෙබ් අඩවියෙන් වෙළෙඳ ගිණුමක් සාදන්න.",
      awaiting_approval: "Koombiyo වෙතින් ගිණුම තහවුරු කරන තුරු වේබිල් අංක අතින් ඇතුළත් කළ හැකියි.",
      approved:
        "Koombiyo ගිණුමේ Settings වෙත ගොස් API KEY යටතේ Create තෝරන්න. වෙනම API මුරපදයක් සාදා එක් වරක් පමණක් පෙන්වන යතුර සුරක්ෂිතව තබා ගන්න.",
      key_saved: "සූදානම් කිරීම අවසන්. Ordera වෙතින් සම්බන්ධ වීමට හැකි වන තුරු Koombiyo හරහා ඇණවුම් වෙන් කරන්න.",
    },
  },
};
