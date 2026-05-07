import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  Share2,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LandingThemeToggle } from "@/components/landing/LandingThemeToggle";

export const Route = createFileRoute("/guide")({
  component: GuidePage,
});

const GUIDE_URL = "https://ordera.veloratech.com.lk/guide";
const WHATSAPP_NUMBER = "94761148054";

// Screenshots stored in /public/guide/
const SCREENSHOTS = {
  signup: "/guide/signup_page.png",
  newProduct: "/guide/new_product.png",
  publicForm: "/guide/public_order_form.png",
  copyUrl: "/guide/order_form_copy_url_button.png",
  confirmReject: "/guide/confirm_reject.png",
  orderStatus: "/guide/order_status.png",
};

interface SubStep {
  icon: string;
  text: string;
}

interface Tip {
  type: "success" | "info" | "warning";
  icon: string;
  text: string;
}

interface StepData {
  title: string;
  substeps: SubStep[];
  tip: Tip | null;
  screenshot: string | null;
  screenshotCaption: string;
}

interface Step {
  num: number;
  color: string;
  en: StepData;
  si: StepData;
}

const STEPS: Step[] = [
  {
    num: 1,
    color: "#6366f1",
    en: {
      title: "Create your free account",
      substeps: [
        { icon: "🌐", text: "Go to ordera.veloratech.com.lk" },
        { icon: "✉️", text: 'Click "Get started free" → enter your business name, email & password' },
        { icon: "🏠", text: "You'll land on your dashboard — this is your home base" },
      ],
      tip: { type: "success", icon: "✅", text: "No credit card needed. Free forever up to 50 orders/month." },
      screenshot: SCREENSHOTS.signup,
      screenshotCaption: "The signup page — takes under 2 minutes",
    },
    si: {
      title: "නොමිලේ ගිණුම සාදන්න",
      substeps: [
        { icon: "🌐", text: "ordera.veloratech.com.lk වෙත යන්න" },
        { icon: "✉️", text: '"Get started free" click කරන්න → business name, email සහ password ඇතුළු කරන්න' },
        { icon: "🏠", text: "Dashboard එකට redirect වෙනවා — ඒ ඔයාගේ home base" },
      ],
      tip: { type: "success", icon: "✅", text: "Credit card ඕනෑ නැහැ. මාසිකව orders 50ක් නොමිලේ." },
      screenshot: SCREENSHOTS.signup,
      screenshotCaption: "Signup page — විනාඩි 2කින් ඉවරයි",
    },
  },
  {
    num: 2,
    color: "#8b5cf6",
    en: {
      title: "Add your products",
      substeps: [
        { icon: "📦", text: 'Go to Products → click "+ New product"' },
        { icon: "📝", text: "Enter name, price (LKR), stock quantity" },
        { icon: "🖼️", text: "Upload a product photo — customers will see this in your shop" },
      ],
      tip: { type: "info", icon: "💡", text: "Add all your products first before setting up your shop URL." },
      screenshot: SCREENSHOTS.newProduct,
      screenshotCaption: "New product dialog — fill in name, price, stock and upload a photo",
    },
    si: {
      title: "භාණ්ඩ එකතු කරන්න",
      substeps: [
        { icon: "📦", text: 'Products → "+ New product" click කරන්න' },
        { icon: "📝", text: "නම, මිල (රු.), stock ඇතුළු කරන්න" },
        { icon: "🖼️", text: "Product photo upload කරන්න — customers ඔයාගේ shop එකේ දකිනවා" },
      ],
      tip: { type: "info", icon: "💡", text: "Shop URL set up කරන්න කලින් products ඔක්කොම add කරන්න." },
      screenshot: SCREENSHOTS.newProduct,
      screenshotCaption: "New product dialog — නම, මිල, stock ඇතුළු කරලා photo upload කරන්න",
    },
  },
  {
    num: 3,
    color: "#ec4899",
    en: {
      title: "Set up your public shop",
      substeps: [
        { icon: "⚙️", text: 'Go to Settings → find "Public order form"' },
        { icon: "🔗", text: 'Choose a shop URL (e.g. "my-cake-shop") → click Save URL' },
        { icon: "🟢", text: 'Toggle "Enable public form" ON → your shop is now live!' },
        { icon: "🎨", text: 'In "Shop settings" — add tagline, about text, theme color & social links' },
      ],
      tip: { type: "success", icon: "🛍️", text: "Your shop: ordera.veloratech.com.lk/order/your-slug" },
      screenshot: SCREENSHOTS.publicForm,
      screenshotCaption: "Settings → Public order form — enter your URL and enable the form",
    },
    si: {
      title: "Public shop URL හදාගන්න",
      substeps: [
        { icon: "⚙️", text: 'Settings → "Public order form" section එකට යන්න' },
        { icon: "🔗", text: 'Shop URL choose කරන්න (e.g. "my-cake-shop") → Save URL click කරන්න' },
        { icon: "🟢", text: '"Enable public form" toggle ON → ඔයාගේ shop live!' },
        { icon: "🎨", text: '"Shop settings" වල — tagline, about, theme color, social links add කරන්න' },
      ],
      tip: { type: "success", icon: "🛍️", text: "ඔයාගේ shop: ordera.veloratech.com.lk/order/your-slug" },
      screenshot: SCREENSHOTS.publicForm,
      screenshotCaption: "Settings → Public order form — URL enter කරලා form enable කරන්න",
    },
  },
  {
    num: 4,
    color: "#f97316",
    en: {
      title: "Share your shop link",
      substeps: [
        { icon: "📋", text: 'Copy your shop URL from Settings → "Copy" button' },
        { icon: "💬", text: "Share on WhatsApp, Facebook, Instagram bio, or TikTok profile" },
        { icon: "👥", text: "Customers open the link → browse products → place order directly" },
      ],
      tip: { type: "warning", icon: "⚡", text: 'Pro tip: Add the link to your Facebook page\'s "Shop Now" button.' },
      screenshot: SCREENSHOTS.copyUrl,
      screenshotCaption: "Copy your shop URL and share it anywhere",
    },
    si: {
      title: "Shop link share කරන්න",
      substeps: [
        { icon: "📋", text: 'Settings → "Copy" button click කරලා URL copy කරන්න' },
        { icon: "💬", text: "WhatsApp, Facebook, Instagram bio, TikTok profile වල share කරන්න" },
        { icon: "👥", text: "Customers link open → products browse → directly order කරනවා" },
      ],
      tip: { type: "warning", icon: "⚡", text: 'Pro tip: Facebook page එකේ "Shop Now" button එකට link add කරන්න.' },
      screenshot: SCREENSHOTS.copyUrl,
      screenshotCaption: "Shop URL copy කරලා ඕනෑ තැනක share කරන්න",
    },
  },
  {
    num: 5,
    color: "#10b981",
    en: {
      title: "Review & confirm orders",
      substeps: [
        { icon: "📥", text: "New orders appear in Inquiries — check daily" },
        { icon: "✅", text: '"Confirm order" for real orders → moves to your Orders list' },
        { icon: "❌", text: '"Reject as fake" for suspicious orders — they get cancelled' },
      ],
      tip: null,
      screenshot: SCREENSHOTS.confirmReject,
      screenshotCaption: "Confirm real orders or reject fake ones from your Inquiries inbox",
    },
    si: {
      title: "Orders review කරලා confirm කරන්න",
      substeps: [
        { icon: "📥", text: "New orders Inquiries tab එකේ පෙනෙනවා — දිනපතා check කරන්න" },
        { icon: "✅", text: 'Real order නම් "Confirm order" click → Orders list එකට move වෙනවා' },
        { icon: "❌", text: 'Fake order නම් "Reject as fake" click → cancel වෙනවා' },
      ],
      tip: null,
      screenshot: SCREENSHOTS.confirmReject,
      screenshotCaption: "Inquiries inbox — real orders confirm කරන්න, fake ones reject කරන්න",
    },
  },
  {
    num: 6,
    color: "#6366f1",
    en: {
      title: "Track orders & dispatch",
      substeps: [
        { icon: "🚚", text: "Open an order → assign courier (Koombiyo, Pronto, Domex, Fardar)" },
        { icon: "🔢", text: "Paste the waybill number from the courier portal" },
        { icon: "📊", text: "Update status: Confirmed → Packed → Shipped → Delivered" },
        { icon: "💰", text: "Mark COD as Paid when courier returns cash. Verify bank slips in Inquiries." },
      ],
      tip: { type: "success", icon: "📈", text: "Check your Dashboard for revenue, top products & order trends." },
      screenshot: SCREENSHOTS.orderStatus,
      screenshotCaption: "Order status & payment tracking — update as you go",
    },
    si: {
      title: "Orders track කරලා dispatch කරන්න",
      substeps: [
        { icon: "🚚", text: "Order open → courier assign කරන්න (Koombiyo, Pronto, Domex, Fardar)" },
        { icon: "🔢", text: "Courier portal එකෙන් waybill number paste කරන්න" },
        { icon: "📊", text: "Status update: Confirmed → Packed → Shipped → Delivered" },
        { icon: "💰", text: "Courier cash return කළාම Paid mark කරන්න. Bank slips Inquiries වල verify කරන්න." },
      ],
      tip: { type: "success", icon: "📈", text: "Dashboard බලලා revenue, top products, trends check කරන්න." },
      screenshot: SCREENSHOTS.orderStatus,
      screenshotCaption: "Order status සහ payment tracking — update කරමින් යන්න",
    },
  },
];

function TipBox({ type, icon, text }: { type: "success" | "info" | "warning"; icon: string; text: string }) {
  const styles = {
    success: "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400",
    info: "bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-400",
    warning: "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400",
  };
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 mt-4 text-sm ${styles[type]}`}>
      <span className="text-base shrink-0 mt-0.5">{icon}</span>
      <p className="leading-relaxed">{text}</p>
    </div>
  );
}

function Screenshot({ src, caption }: { src: string; caption: string }) {
  return (
    <div className="mt-4 rounded-xl overflow-hidden border border-border bg-muted/20">
      <img
        src={src}
        alt={caption}
        className="w-full object-contain"
        loading="lazy"
      />
      <div className="px-3 py-2 border-t border-border bg-muted/30">
        <p className="text-xs text-muted-foreground text-center">{caption}</p>
      </div>
    </div>
  );
}

function GuidePage() {
  const [lang, setLang] = useState<"en" | "si">("en");

  const handleShare = async () => {
    const shareData = {
      title: "Ordera — Getting Started Guide",
      text: lang === "si"
        ? "Ordera use කරන්නේ කොහොමද කියලා step-by-step guide එකක්. ශ්‍රී ලාංකික Online Sellers සඳහා."
        : "Step-by-step guide on how to use Ordera — order management for Sri Lankan online businesses.",
      url: GUIDE_URL,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(GUIDE_URL);
        alert("Guide link copied to clipboard!");
      }
    } catch {
      // User cancelled — no action needed
    }
  };

  return (
    <div className="min-h-screen bg-background">

      {/* ── Sticky header ── */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="container max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back</span>
          </Link>

          <div className="flex items-center gap-2 flex-1 min-w-0">
            <BookOpen className="h-4 w-4 text-primary shrink-0" />
            <span className="text-sm font-semibold truncate">
              {lang === "si" ? "Ordera — පටන් ගැනීමේ මාර්ගෝපදේශය" : "Ordera — Getting Started Guide"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Language toggle */}
            <div className="flex items-center rounded-lg border border-border bg-card overflow-hidden">
              <button
                onClick={() => setLang("en")}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  lang === "en" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLang("si")}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  lang === "si" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                සිං
              </button>
            </div>

            <LandingThemeToggle />

            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 h-8 px-3 text-xs"
              onClick={handleShare}
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share</span>
            </Button>
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <div className="bg-gradient-to-br from-primary via-violet-600 to-pink-600 py-10 px-4 text-white text-center">
        <div className="inline-flex items-center gap-2 bg-white/15 border border-white/25 rounded-full px-4 py-1.5 text-xs font-medium mb-4 backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          {lang === "si" ? "Ordera · Beta · නොමිලේ" : "Ordera · Beta · Free"}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">
          {lang === "si" ? "Ordera ආරම්භ කරන්නේ කොහොමද?" : "How to get started with Ordera"}
        </h1>
        <p className="text-white/75 text-sm max-w-sm mx-auto mb-5">
          {lang === "si"
            ? "ශ්‍රී ලාංකික Online Sellers සඳහා step-by-step guide"
            : "Step-by-step guide for Sri Lankan online sellers"}
        </p>
        <button
          onClick={handleShare}
          className="inline-flex items-center gap-2 bg-white/15 border border-white/25 rounded-full px-5 py-2 text-sm font-medium hover:bg-white/25 transition-colors backdrop-blur-sm"
        >
          <Share2 className="h-4 w-4" />
          {lang === "si" ? "WhatsApp වලින් share කරන්න" : "Share on WhatsApp"}
        </button>
      </div>

      {/* ── Steps ── */}
      <div className="container max-w-2xl mx-auto px-4 py-8 space-y-4">
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-medium text-center mb-6">
          {lang === "si" ? "සරල steps 6ක් follow කරන්න" : "Follow these 6 simple steps"}
        </p>

        {STEPS.map((step) => {
          const data = lang === "si" ? step.si : step.en;
          return (
            <div
              key={step.num}
              className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm"
            >
              {/* Color top bar */}
              <div className="h-1 w-full" style={{ backgroundColor: step.color }} />

              <div className="p-5">
                {/* Step header */}
                <div className="flex items-start gap-3 mb-4">
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0"
                    style={{ backgroundColor: step.color }}
                  >
                    {step.num}
                  </div>
                  <h2 className="font-bold text-base leading-tight pt-1.5">{data.title}</h2>
                </div>

                {/* Sub-steps */}
                <div className="space-y-2.5">
                  {data.substeps.map((sub, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-xl bg-muted/40 px-3.5 py-3"
                    >
                      <span className="text-base shrink-0 mt-0.5">{sub.icon}</span>
                      <p className="text-sm text-foreground/85 leading-relaxed">{sub.text}</p>
                    </div>
                  ))}
                </div>

                {/* Tip */}
                {data.tip && (
                  <TipBox type={data.tip.type} icon={data.tip.icon} text={data.tip.text} />
                )}

                {/* Screenshot */}
                {data.screenshot && (
                  <Screenshot src={data.screenshot} caption={data.screenshotCaption} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── CTA ── */}
      <div className="container max-w-2xl mx-auto px-4 pb-16 space-y-3">
        <div className="rounded-2xl bg-gradient-to-br from-primary to-violet-600 p-6 text-white text-center">
          <div className="text-3xl mb-3">🚀</div>
          <h3 className="font-bold text-lg mb-1">
            {lang === "si" ? "ආරම්භ කරන්න සූදානම්ද?" : "Ready to start?"}
          </h3>
          <p className="text-white/70 text-sm mb-5">
            {lang === "si" ? "නොමිලේ · Card ඕනෑ නැහැ · ඕනෑම වෙලාවක cancel" : "Free · No card · Cancel anytime"}
          </p>
          <Link to="/signup">
            <button className="w-full bg-white text-primary font-bold text-base py-3.5 rounded-xl hover:opacity-95 transition-opacity">
              {lang === "si" ? "නොමිලේ ගිණුම සාදන්න →" : "Get started free →"}
            </button>
          </Link>
        </div>

        {/* WhatsApp support */}
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
            lang === "si"
              ? "හෙලෝ, Ordera setup කරන්න help ඕනෙ."
              : "Hi, I need help setting up Ordera for my business."
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2.5 w-full bg-[#25d366] text-white font-semibold text-sm py-3.5 rounded-xl hover:opacity-90 transition-opacity"
        >
          <svg viewBox="0 0 24 24" fill="white" className="h-5 w-5">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
            <path d="M12 0C5.373 0 0 5.373 0 12c0 2.096.534 4.07 1.475 5.79L0 24l6.317-1.654A11.953 11.953 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.006-1.374l-.36-.214-3.726.977.993-3.633-.235-.374A9.818 9.818 0 1112 21.818z"/>
          </svg>
          {lang === "si" ? "Help ඕනෙද? WhatsApp කරන්න" : "Need help? Chat on WhatsApp"}
        </a>

        {/* Share */}
        <button
          onClick={handleShare}
          className="flex items-center justify-center gap-2 w-full border border-border rounded-xl py-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
        >
          <Share2 className="h-4 w-4" />
          {lang === "si" ? "මේ guide එක share කරන්න" : "Share this guide"}
        </button>

        <p className="text-center text-xs text-muted-foreground pt-2">
          Powered by <strong>Ordera</strong> · Made in Sri Lanka 🇱🇰
        </p>
      </div>
    </div>
  );
}