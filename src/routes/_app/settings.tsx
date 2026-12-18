import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Truck } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { LogoUpload } from "@/components/app/LogoUpload";
import { DeleteAccountSection } from "@/components/app/DeleteAccountSection";
import { PublicFormSettings } from "@/components/app/PublicFormSettings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCourierAccess } from "@/components/couriers/useCourierAccess";

export const Route = createFileRoute("/_app/settings")({
  component: SettingsPage,
});

// Preset theme colors for the shop
const THEME_COLORS = [
  { label: "Indigo", value: "#6366f1" },
  { label: "Violet", value: "#8b5cf6" },
  { label: "Blue", value: "#3b82f6" },
  { label: "Emerald", value: "#10b981" },
  { label: "Rose", value: "#f43f5e" },
  { label: "Orange", value: "#f97316" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Pink", value: "#ec4899" },
];

function SettingsPage() {
  const { t, business, refreshBusiness, lang, setLang, updatePassword } = useAuth();
  const courierAccess = useCourierAccess(business?.id);
  const [form, setForm] = useState({
    business_name: "",
    owner_name: "",
    phone: "",
    address: "",
    city: "",
  });

  // Shop settings form
  const [shopForm, setShopForm] = useState({
    tagline: "",
    about_text: "",
    working_hours: "",
    whatsapp_number: "",
    facebook_url: "",
    instagram_url: "",
    theme_color: "#6366f1",
  });
  const [savingShop, setSavingShop] = useState(false);

  const [saving, setSaving] = useState(false);
  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (business) {
      setForm({
        business_name: business.business_name || "",
        owner_name: business.owner_name || "",
        phone: business.phone || "",
        address: (business as any).address || "",
        city: business.city || "",
      });
      setShopForm({
        tagline: (business as any).tagline || "",
        about_text: (business as any).about_text || "",
        working_hours: (business as any).working_hours || "",
        whatsapp_number: (business as any).whatsapp_number || "",
        facebook_url: (business as any).facebook_url || "",
        instagram_url: (business as any).instagram_url || "",
        theme_color: (business as any).theme_color || "#6366f1",
      });
    }
  }, [business]);

  const save = async () => {
    if (!business) return;
    setSaving(true);
    const { error } = await supabase.from("businesses").update(form).eq("id", business.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(t("saved"));
    refreshBusiness();
  };

  const saveShop = async () => {
    if (!business) return;
    setSavingShop(true);
    const { error } = await supabase
      .from("businesses")
      .update(shopForm)
      .eq("id", business.id);
    setSavingShop(false);
    if (error) return toast.error(error.message);
    toast.success("Shop settings saved");
    refreshBusiness();
  };

  const changePassword = async () => {
    if (pwd.next.length < 6) return toast.error(t("passwordTooShort"));
    if (pwd.next !== pwd.confirm) return toast.error(t("passwordMismatch"));
    setChangingPassword(true);
    const userEmail = (await supabase.auth.getUser()).data.user?.email;
    if (!userEmail) {
      setChangingPassword(false);
      return toast.error("Could not verify user");
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: userEmail,
      password: pwd.current,
    });
    if (signInError) {
      setChangingPassword(false);
      return toast.error(t("currentPasswordWrong"));
    }
    const { error } = await updatePassword(pwd.next);
    setChangingPassword(false);
    if (error) return toast.error(error.message);
    toast.success(t("passwordChanged"));
    setPwd({ current: "", next: "", confirm: "" });
  };

  return (
    <div className="container mx-auto p-6 lg:p-10 max-w-3xl">
      <PageHeader title={t("settings")} />

      {business && (courierAccess.isError || (courierAccess.isSuccess && courierAccess.data.hub_enabled)) && (
        <Link
          to="/settings/couriers"
          className="group mb-6 flex items-center gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-emerald-600/50 focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">
            <Truck className="size-5" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h2 className="font-semibold">{t("courierIntegrations")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("courierHint")}</p>
          </div>
          <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
        </Link>
      )}

      {/* Language */}
      <div className="rounded-xl border border-border bg-card p-6 mb-6">
        <h2 className="font-semibold mb-4">{t("language")}</h2>
        <div className="inline-flex rounded-lg bg-muted p-1">
          {(["en", "si"] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-colors",
                lang === l ? "bg-card shadow-sm" : "text-muted-foreground",
              )}
            >
              {l === "en" ? "English" : "සිංහල"}
            </button>
          ))}
        </div>
      </div>

      {/* Branding — logo */}
      <div className="rounded-xl border border-border bg-card p-6 mb-6">
        <h2 className="font-semibold mb-1">{t("branding")}</h2>
        <p className="text-xs text-muted-foreground mb-4">{t("brandingDesc")}</p>
        <LogoUpload />
      </div>

      {/* Public order form settings */}
      <PublicFormSettings />

      {/* ── Shop Settings ── */}
      <div className="rounded-xl border border-border bg-card p-6 mb-6">
        <h2 className="font-semibold mb-1">🛍️ Shop settings</h2>
        <p className="text-xs text-muted-foreground mb-5">
          Customize how your public order form looks to customers. This is your shop's mini-website.
        </p>

        <div className="space-y-5">
          {/* Theme color */}
          <div className="space-y-3">
            <Label>Shop theme color</Label>
            <p className="text-xs text-muted-foreground">
              Used for buttons, accents, and highlights on your public shop.
            </p>
            <div className="flex flex-wrap gap-2">
              {THEME_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onClick={() => setShopForm({ ...shopForm, theme_color: c.value })}
                  className={cn(
                    "h-8 w-8 rounded-full border-2 transition-all",
                    shopForm.theme_color === c.value
                      ? "border-foreground scale-110 shadow-md"
                      : "border-transparent hover:scale-105",
                  )}
                  style={{ backgroundColor: c.value }}
                />
              ))}
              {/* Custom color input */}
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={shopForm.theme_color}
                  onChange={(e) => setShopForm({ ...shopForm, theme_color: e.target.value })}
                  className="h-8 w-8 rounded-full cursor-pointer border-0 bg-transparent"
                  title="Custom color"
                />
                <span className="text-xs text-muted-foreground font-mono">
                  {shopForm.theme_color}
                </span>
              </div>
            </div>
            {/* Preview */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
                style={{ backgroundColor: shopForm.theme_color }}
              >
                Preview button
              </button>
              <span className="text-xs text-muted-foreground">← your shop CTA color</span>
            </div>
          </div>

          {/* Tagline */}
          <div className="space-y-2">
            <Label>Shop tagline</Label>
            <Input
              value={shopForm.tagline}
              onChange={(e) => setShopForm({ ...shopForm, tagline: e.target.value })}
              placeholder="Fresh cakes delivered to your door 🎂"
              maxLength={100}
            />
            <p className="text-xs text-muted-foreground">
              Shown below your business name on the shop hero section.
            </p>
          </div>

          {/* About */}
          <div className="space-y-2">
            <Label>About your business</Label>
            <Textarea
              value={shopForm.about_text}
              onChange={(e) => setShopForm({ ...shopForm, about_text: e.target.value })}
              placeholder="Tell customers about your business, what you sell, how long you've been running..."
              rows={4}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground">
              {shopForm.about_text.length}/500 characters. Shown on the About tab.
            </p>
          </div>

          {/* Working hours */}
          <div className="space-y-2">
            <Label>Working hours</Label>
            <Input
              value={shopForm.working_hours}
              onChange={(e) => setShopForm({ ...shopForm, working_hours: e.target.value })}
              placeholder="Mon – Sat: 9AM – 6PM"
            />
          </div>

          {/* Contact info */}
          <div className="space-y-3">
            <Label>Contact & social</Label>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground w-24 shrink-0">WhatsApp</span>
                <Input
                  value={shopForm.whatsapp_number}
                  onChange={(e) => setShopForm({ ...shopForm, whatsapp_number: e.target.value })}
                  placeholder="94771234567 (with country code)"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground w-24 shrink-0">Facebook</span>
                <Input
                  value={shopForm.facebook_url}
                  onChange={(e) => setShopForm({ ...shopForm, facebook_url: e.target.value })}
                  placeholder="https://facebook.com/yourpage"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground w-24 shrink-0">Instagram</span>
                <Input
                  value={shopForm.instagram_url}
                  onChange={(e) => setShopForm({ ...shopForm, instagram_url: e.target.value })}
                  placeholder="https://instagram.com/yourhandle"
                />
              </div>
            </div>
          </div>

          <Button onClick={saveShop} disabled={savingShop}>
            {savingShop ? "Saving..." : "Save shop settings"}
          </Button>
        </div>
      </div>

      {/* Business profile */}
      <div className="rounded-xl border border-border bg-card p-6 mb-6">
        <h2 className="font-semibold mb-4">{t("profile")}</h2>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t("businessName")}</Label>
            <Input
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t("ownerName")}</Label>
              <Input
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("phone")}</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t("address")}</Label>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("city")}</Label>
            <Input
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>
          <div className="pt-2">
            <Button onClick={save} disabled={saving}>
              {saving ? "..." : t("save")}
            </Button>
          </div>
        </div>
      </div>

      {/* Change password */}
      <div className="rounded-xl border border-border bg-card p-6 mb-6">
        <h2 className="font-semibold mb-1">{t("changePassword")}</h2>
        <p className="text-xs text-muted-foreground mb-4">{t("changePasswordDesc")}</p>
        <div className="space-y-4 max-w-md">
          <div className="space-y-2">
            <Label>{t("currentPassword")}</Label>
            <Input
              type="password"
              autoComplete="current-password"
              value={pwd.current}
              onChange={(e) => setPwd({ ...pwd, current: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("newPassword")}</Label>
            <Input
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={pwd.next}
              onChange={(e) => setPwd({ ...pwd, next: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("confirmPassword")}</Label>
            <Input
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={pwd.confirm}
              onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })}
            />
          </div>
          <div className="pt-2">
            <Button
              onClick={changePassword}
              disabled={changingPassword || !pwd.current || !pwd.next || !pwd.confirm}
            >
              {changingPassword ? "..." : t("changePassword")}
            </Button>
          </div>
        </div>
      </div>

      {/* Danger zone */}
      <DeleteAccountSection />
    </div>
  );
}
