import { createFileRoute, useParams } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useRef, type FormEvent } from "react";
import {
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
  X as XIcon,
  ImageIcon,
  Plus,
  Minus,
  Phone,
  MapPin,
  Clock,
  Facebook,
  Instagram,
  MessageCircle,
  ShoppingCart,
  Info,
  Search,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Captcha } from "@/components/app/Captcha";
import { formatLKR } from "@/lib/i18n";
import { toast } from "sonner";
import { BusinessLogo } from "@/components/app/BusinessLogo";

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
const MAX_SLIP_BYTES = 2 * 1024 * 1024;
const ALLOWED_SLIP_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const Route = createFileRoute("/order/$slug")({
  component: PublicOrderFormPage,
});

interface PublicBusiness {
  id: string;
  business_name: string;
  owner_name: string | null;
  phone: string | null;
  city: string | null;
  logo_url: string | null;
  slug: string;
  tagline: string | null;
  about_text: string | null;
  working_hours: string | null;
  whatsapp_number: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  theme_color: string | null;
}

interface PublicProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  stock: number;
}

interface CartItem {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

type Tab = "products" | "about" | "contact";

function PublicOrderFormPage() {
  const { slug } = useParams({ from: "/order/$slug" });

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [business, setBusiness] = useState<PublicBusiness | null>(null);
  const [products, setProducts] = useState<PublicProduct[]>([]);

  const [activeTab, setActiveTab] = useState<Tab>("products");
  const [searchQuery, setSearchQuery] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "bank_transfer">("cod");
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreview, setSlipPreview] = useState<string | null>(null);
  const slipInputRef = useRef<HTMLInputElement>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Fetch business + products
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data: bizRows, error: bizErr } = await supabase
        .from("businesses")
        .select("id,business_name,owner_name,phone,city,logo_url,slug,about_text,working_hours,whatsapp_number,facebook_url,instagram_url,theme_color")
        .eq("slug", slug)
        .eq("public_form_enabled", true)
        .limit(1);
      if (cancelled) return;
      if (bizErr || !bizRows || bizRows.length === 0) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const biz = bizRows[0] as unknown as PublicBusiness;
      setBusiness(biz);
      const { data: prodRows } = await supabase
        .from("products")
        .select("id,name,description,price,image_url,stock")
        .eq("business_id", biz.id)
        .eq("is_active", true)
        .order("name");
      if (cancelled) return;
      setProducts((prodRows as PublicProduct[]) || []);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [slug]);

  const brand = business?.theme_color || "#6366f1";

  // Filtered products by search
  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const q = searchQuery.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q),
    );
  }, [products, searchQuery]);

  // Cart
  const cart: CartItem[] = useMemo(() => {
    return Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([pid, qty]) => {
        const p = products.find((x) => x.id === pid);
        return {
          productId: pid,
          name: p?.name || "",
          unitPrice: p ? Number(p.price) : 0,
          quantity: qty,
        };
      });
  }, [quantities, products]);

  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const total = subtotal;
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const incQty = (pid: string, max: number) => {
    setQuantities((q) => ({ ...q, [pid]: Math.min((q[pid] || 0) + 1, max > 0 ? max : 999) }));
  };
  const decQty = (pid: string) => {
    setQuantities((q) => ({ ...q, [pid]: Math.max((q[pid] || 0) - 1, 0) }));
  };

  const handleSlipFile = (file: File | null) => {
    if (!file) { setSlipFile(null); setSlipPreview(null); return; }
    if (!ALLOWED_SLIP_TYPES.includes(file.type)) { toast.error("Only JPG, PNG, or WEBP"); return; }
    if (file.size > MAX_SLIP_BYTES) { toast.error("Max 2MB"); return; }
    setSlipFile(file);
    setSlipPreview(URL.createObjectURL(file));
  };

  useEffect(() => {
    return () => { if (slipPreview) URL.revokeObjectURL(slipPreview); };
  }, [slipPreview]);

  const errors: string[] = [];
  if (!customerName.trim()) errors.push("Name");
  if (!customerPhone.trim() || customerPhone.replace(/\D/g, "").length < 9) errors.push("Phone");
  if (!customerAddress.trim()) errors.push("Address");
  if (!customerCity.trim()) errors.push("City");
  if (cart.length === 0) errors.push("Products");
  if (paymentMethod === "bank_transfer" && !slipFile) errors.push("Bank slip");
  if (TURNSTILE_SITE_KEY && !captchaToken) errors.push("Captcha");
  const canSubmit = errors.length === 0 && !submitting;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!business || cart.length === 0) return;
    if (!canSubmit) {
      toast.error(`Please complete: ${errors.join(", ")}`);
      return;
    }
    setSubmitting(true);
    const orderNumber = `WEB-${Date.now().toString(36).toUpperCase()}`;
    const initialPaymentStatus = paymentMethod === "bank_transfer" && slipFile ? "pending_verification" : "unpaid";

    const { data: orderRows, error: orderErr } = await supabase
      .from("orders")
      .insert({
        business_id: business.id,
        order_number: orderNumber,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_address: customerAddress.trim(),
        customer_city: customerCity.trim(),
        status: "pending",
        payment_method: paymentMethod,
        payment_status: initialPaymentStatus,
        subtotal,
        shipping_fee: 0,
        total,
        notes: notes.trim() || null,
        is_inquiry: true,
        inquiry_source: "public_form",
      })
      .select("id")
      .single();

    if (orderErr || !orderRows) {
      setSubmitting(false);
      setCaptchaToken(null);
      toast.error(orderErr?.message || "Could not place order");
      return;
    }

    const orderId = (orderRows as { id: string }).id;
    const itemsPayload = cart.map((c) => ({
      order_id: orderId,
      business_id: business.id,
      product_id: c.productId,
      product_name: c.name,
      quantity: c.quantity,
      unit_price: c.unitPrice,
      line_total: c.unitPrice * c.quantity,
    }));
    await supabase.from("order_items").insert(itemsPayload);

    if (paymentMethod === "bank_transfer" && slipFile) {
      try {
        const ext = slipFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${business.id}/inquiry-${orderId}-${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("payment-slips")
          .upload(path, slipFile, { contentType: slipFile.type, upsert: false });
        if (uploadErr) throw uploadErr;
        await supabase.from("payment_slips").insert({
          order_id: orderId,
          business_id: business.id,
          image_path: path,
          mime_type: slipFile.type,
          slip_amount: total,
          status: "pending",
          notes: "Uploaded via public order form",
        });
      } catch (err) {
        toast.error("Order placed but slip upload failed. The seller will contact you.");
        setSubmitting(false);
        setSubmitted(true);
        return;
      }
    }

    setSubmitting(false);
    setSubmitted(true);
  };

  const resetForm = () => {
    setSubmitted(false);
    setQuantities({});
    setCustomerName(""); setCustomerPhone("");
    setCustomerAddress(""); setCustomerCity("");
    setNotes(""); setPaymentMethod("cod");
    setSlipFile(null); setSlipPreview(null);
    setCaptchaToken(null);
    setCheckoutOpen(false);
  };

  // ── Loading ──
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#6366f1", borderTopColor: "transparent" }} />
      </div>
    );
  }

  // ── Not found ──
  if (notFound || !business) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto h-14 w-14 rounded-full bg-muted flex items-center justify-center mb-4">
            <AlertTriangle className="h-6 w-6 text-muted-foreground" />
          </div>
          <h1 className="text-xl font-semibold">Shop not available</h1>
          <p className="text-sm text-muted-foreground mt-2">
            This shop is not currently accepting orders. Please contact the seller directly.
          </p>
        </div>
      </div>
    );
  }

  // ── Order submitted ──
  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
        <div className="max-w-md w-full text-center">
          <div className="mx-auto h-16 w-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: `${brand}20` }}>
            <CheckCircle2 className="h-8 w-8" style={{ color: brand }} />
          </div>
          <h1 className="text-2xl font-bold">Order received! 🎉</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Thank you, {customerName}. <strong>{business.business_name}</strong> will contact you shortly to confirm.
          </p>
          {paymentMethod === "bank_transfer" && slipFile && (
            <p className="text-xs mt-3 px-3 py-2 rounded-md" style={{ backgroundColor: `${brand}15`, color: brand }}>
              ✓ Your bank transfer slip was uploaded. The seller will verify the payment.
            </p>
          )}
          <div className="mt-6 rounded-xl border border-border bg-card p-4 text-left text-sm">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Your order</div>
            {cart.map((c) => (
              <div key={c.productId} className="flex justify-between py-0.5">
                <span>{c.name} × {c.quantity}</span>
                <span className="tabular-nums">{formatLKR(c.unitPrice * c.quantity)}</span>
              </div>
            ))}
            <div className="border-t border-border mt-2 pt-2 flex justify-between font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatLKR(total)}</span>
            </div>
          </div>
          <button
            onClick={resetForm}
            className="mt-6 px-6 py-2.5 rounded-lg text-sm font-medium text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: brand }}
          >
            Place another order
          </button>
        </div>
      </div>
    );
  }

  // ── Main shop ──
  return (
    <div className="min-h-screen bg-background">

      {/* ── Sticky header ── */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="container max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          {/* Logo / name */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            {business.logo_url ? (
  <BusinessLogo
    path={business.logo_url}
    alt={business.business_name}
    size="md"
    className="max-w-35 h-9 object-contain"
  />
) : (
  <div className="h-9 w-9 rounded-lg flex items-center justify-center text-white shrink-0"
    style={{ backgroundColor: brand }}>
    <ShoppingBag className="h-5 w-5" />
  </div>
)}
            <div className="min-w-0">
              <div className="font-bold text-base leading-tight truncate">{business.business_name}</div>
              {business.city && (
                <div className="text-xs text-muted-foreground truncate">{business.city}</div>
              )}
            </div>
          </div>

          {/* Cart button */}
          {cartCount > 0 && (
            <button
              onClick={() => setCheckoutOpen(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-white text-sm font-medium transition-opacity hover:opacity-90 shrink-0"
              style={{ backgroundColor: brand }}
            >
              <ShoppingCart className="h-4 w-4" />
              <span>{cartCount}</span>
              <span className="hidden sm:inline">· {formatLKR(total)}</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="container max-w-4xl mx-auto px-4 flex gap-0 border-t border-border/50">
          {([
            { id: "products" as Tab, label: "Products", icon: ShoppingBag },
            { id: "about" as Tab, label: "About", icon: Info },
            { id: "contact" as Tab, label: "Contact", icon: Phone },
          ]).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                activeTab === id
                  ? "border-current font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
              style={activeTab === id ? { color: brand, borderColor: brand } : {}}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* ── Hero ── */}
      <div
        className="py-10 px-4 text-white"
        style={{
          background: `linear-gradient(135deg, ${brand}ee 0%, ${brand}99 100%)`,
        }}
      >
        <div className="container max-w-4xl mx-auto text-center">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">{business.business_name}</h1>
          {business.tagline && (
            <p className="text-white/85 text-base">{business.tagline}</p>
          )}
          {!business.tagline && (
            <p className="text-white/75 text-sm">Browse our products and place your order below</p>
          )}
          {cartCount === 0 && (
            <p className="text-white/60 text-xs mt-3">
              Select products → fill your details → place order
            </p>
          )}
          {cartCount > 0 && (
            <button
              onClick={() => setCheckoutOpen(true)}
              className="mt-4 px-6 py-2.5 rounded-full bg-white font-semibold text-sm transition-opacity hover:opacity-90"
              style={{ color: brand }}
            >
              Checkout ({cartCount} items · {formatLKR(total)})
            </button>
          )}
        </div>
      </div>

      <div className="container max-w-4xl mx-auto px-4 py-6">

        {/* ══ TAB: PRODUCTS ══ */}
        {activeTab === "products" && (
          <div>
            {/* Search */}
            {products.length > 4 && (
              <div className="relative mb-5">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                {searchQuery ? `No products matching "${searchQuery}"` : "No products available right now."}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {filteredProducts.map((p) => {
                  const qty = quantities[p.id] || 0;
                  const outOfStock = p.stock <= 0;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl border border-border bg-card overflow-hidden flex flex-col transition-shadow hover:shadow-md ${outOfStock ? "opacity-60" : ""}`}
                    >
                      {/* Product image */}
                      <div className="aspect-square bg-muted/30 flex items-center justify-center overflow-hidden">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="w-full h-full object-contain p-2"
                          />
                        ) : (
                          <ImageIcon className="h-10 w-10 text-muted-foreground/30" />
                        )}
                      </div>

                      {/* Product info */}
                      <div className="p-3 flex flex-col flex-1">
                        <div className="font-medium text-sm leading-tight mb-0.5">{p.name}</div>
                        {p.description && (
                          <div className="text-xs text-muted-foreground line-clamp-2 mb-1">
                            {p.description}
                          </div>
                        )}
                        <div className="font-bold text-sm tabular-nums mt-auto mb-2">
                          {formatLKR(Number(p.price))}
                        </div>

                        {outOfStock ? (
                          <div className="text-xs text-destructive font-medium text-center py-1.5 rounded-lg bg-destructive/10">
                            Out of stock
                          </div>
                        ) : qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => incQty(p.id, p.stock)}
                            className="w-full py-1.5 rounded-lg text-sm font-medium text-white transition-opacity hover:opacity-90"
                            style={{ backgroundColor: brand }}
                          >
                            Add to cart
                          </button>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => decQty(p.id)}
                              className="h-8 w-8 rounded-lg border border-border flex items-center justify-center hover:bg-muted transition-colors"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="flex-1 text-center text-sm font-medium tabular-nums">{qty}</span>
                            <button
                              type="button"
                              onClick={() => incQty(p.id, p.stock)}
                              disabled={qty >= p.stock}
                              className="h-8 w-8 rounded-lg text-white flex items-center justify-center transition-opacity hover:opacity-90 disabled:opacity-40"
                              style={{ backgroundColor: brand }}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Sticky cart bar */}
            {cartCount > 0 && !checkoutOpen && (
              <div className="fixed bottom-0 left-0 right-0 z-20 p-4 bg-background border-t border-border">
                <button
                  onClick={() => setCheckoutOpen(true)}
                  className="w-full py-3 rounded-xl text-white font-semibold text-base transition-opacity hover:opacity-90 flex items-center justify-between px-5"
                  style={{ backgroundColor: brand }}
                >
                  <span className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5" />
                    {cartCount} item{cartCount > 1 ? "s" : ""}
                  </span>
                  <span>Checkout → {formatLKR(total)}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ══ TAB: ABOUT ══ */}
        {activeTab === "about" && (
          <div className="max-w-2xl space-y-6">
            {business.about_text ? (
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="font-semibold mb-3">About {business.business_name}</h2>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {business.about_text}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card p-5 text-center text-muted-foreground text-sm">
                No about information added yet.
              </div>
            )}

            {business.working_hours && (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4" style={{ color: brand }} />
                  <h3 className="font-semibold text-sm">Working hours</h3>
                </div>
                <p className="text-sm text-muted-foreground">{business.working_hours}</p>
              </div>
            )}

            {business.city && (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="h-4 w-4" style={{ color: brand }} />
                  <h3 className="font-semibold text-sm">Location</h3>
                </div>
                <p className="text-sm text-muted-foreground">{business.city}, Sri Lanka</p>
              </div>
            )}

            <button
              onClick={() => setActiveTab("products")}
              className="w-full py-3 rounded-xl text-white font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: brand }}
            >
              Browse products →
            </button>
          </div>
        )}

        {/* ══ TAB: CONTACT ══ */}
        {activeTab === "contact" && (
          <div className="max-w-2xl space-y-4">
            {business.phone && (
              <a
                href={`tel:${business.phone}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="h-10 w-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: `${brand}20` }}>
                  <Phone className="h-5 w-5" style={{ color: brand }} />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Phone</div>
                  <div className="font-medium">{business.phone}</div>
                </div>
              </a>
            )}

            {business.whatsapp_number && (
              <a
                href={`https://wa.me/${business.whatsapp_number}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                  <MessageCircle className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">WhatsApp</div>
                  <div className="font-medium">Chat with us</div>
                </div>
              </a>
            )}

            {business.facebook_url && (
              <a
                href={business.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                  <Facebook className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Facebook</div>
                  <div className="font-medium">Visit our page</div>
                </div>
              </a>
            )}

            {business.instagram_url && (
              <a
                href={business.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="h-10 w-10 rounded-full bg-pink-500/10 flex items-center justify-center shrink-0">
                  <Instagram className="h-5 w-5 text-pink-600" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Instagram</div>
                  <div className="font-medium">Follow us</div>
                </div>
              </a>
            )}

            {business.city && (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
                <div className="h-10 w-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: `${brand}20` }}>
                  <MapPin className="h-5 w-5" style={{ color: brand }} />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Location</div>
                  <div className="font-medium">{business.city}, Sri Lanka</div>
                </div>
              </div>
            )}

            {!business.phone && !business.whatsapp_number && !business.facebook_url && !business.instagram_url && (
              <div className="rounded-xl border border-border bg-card p-5 text-center text-sm text-muted-foreground">
                No contact information added yet.
              </div>
            )}

            <button
              onClick={() => setActiveTab("products")}
              className="w-full py-3 rounded-xl text-white font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: brand }}
            >
              Browse products →
            </button>
          </div>
        )}
      </div>

      {/* ══ CHECKOUT DRAWER ══ */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setCheckoutOpen(false)}
          />
          {/* Drawer */}
          <div className="relative ml-auto w-full max-w-md bg-background h-full overflow-y-auto shadow-2xl flex flex-col">
            {/* Drawer header */}
            <div className="flex items-center justify-between px-4 py-4 border-b border-border sticky top-0 bg-background z-10">
              <h2 className="font-bold text-lg">Your order</h2>
              <button
                onClick={() => setCheckoutOpen(false)}
                className="h-8 w-8 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={onSubmit} className="flex-1 flex flex-col">
              <div className="flex-1 px-4 py-4 space-y-5">

                {/* Cart summary */}
                <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Items</div>
                  {cart.map((c) => (
                    <div key={c.productId} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{c.name} × {c.quantity}</span>
                      <span className="tabular-nums font-medium">{formatLKR(c.unitPrice * c.quantity)}</span>
                    </div>
                  ))}
                  <div className="border-t border-border pt-2 flex justify-between font-semibold">
                    <span>Total</span>
                    <span className="tabular-nums" style={{ color: brand }}>{formatLKR(total)}</span>
                  </div>
                </div>

                {/* Customer details */}
                <div className="space-y-3">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">Your details</div>
                  <div className="space-y-2">
                    <Label>Name *</Label>
                    <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone *</Label>
                    <Input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="07XXXXXXXX" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Address *</Label>
                    <Textarea value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="House #, street, area" rows={2} required />
                  </div>
                  <div className="space-y-2">
                    <Label>City *</Label>
                    <Input value={customerCity} onChange={(e) => setCustomerCity(e.target.value)}
                      placeholder="Colombo, Kandy..." required />
                  </div>
                </div>

                {/* Payment */}
                <div className="space-y-3">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">Payment</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(["cod", "bank_transfer"] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className="rounded-lg border-2 p-3 text-sm font-medium text-left transition-all"
                        style={paymentMethod === method ? { borderColor: brand, backgroundColor: `${brand}10` } : {}}
                      >
                        <div>{method === "cod" ? "Cash on delivery" : "Bank transfer"}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {method === "cod" ? "Pay when received" : "Upload slip below"}
                        </div>
                      </button>
                    ))}
                  </div>

                  {paymentMethod === "bank_transfer" && (
                    <div className="space-y-2">
                      <Label>Bank slip *</Label>
                      <p className="text-xs text-muted-foreground">
                        Transfer {formatLKR(total)} and upload your slip here.
                      </p>
                      {slipPreview ? (
                        <div className="relative rounded-lg border border-border overflow-hidden">
                          <img src={slipPreview} alt="Slip" className="w-full max-h-48 object-contain bg-muted" />
                          <button type="button" onClick={() => handleSlipFile(null)}
                            className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/60 text-white flex items-center justify-center">
                            <XIcon className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => slipInputRef.current?.click()}
                          className="w-full rounded-lg border-2 border-dashed border-border bg-muted/20 p-4 flex flex-col items-center gap-1.5 hover:border-primary/40 transition-colors">
                          <ImageIcon className="h-6 w-6 text-muted-foreground" />
                          <div className="text-sm font-medium">Tap to upload slip</div>
                          <div className="text-xs text-muted-foreground">JPG, PNG, WEBP · Max 2MB</div>
                        </button>
                      )}
                      <input ref={slipInputRef} type="file" accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleSlipFile(e.target.files?.[0] || null)} className="hidden" />
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label>Notes (optional)</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                    placeholder="Special instructions..." rows={2} />
                </div>

                {/* Captcha */}
                {TURNSTILE_SITE_KEY && (
                  <Captcha
                    siteKey={TURNSTILE_SITE_KEY}
                    onVerify={setCaptchaToken}
                    onExpire={() => setCaptchaToken(null)}
                    onError={() => setCaptchaToken(null)}
                  />
                )}
              </div>

              {/* Submit */}
              <div className="sticky bottom-0 px-4 py-4 bg-background border-t border-border">
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="w-full py-3.5 rounded-xl text-white font-semibold text-base transition-opacity hover:opacity-90 disabled:opacity-50"
                  style={{ backgroundColor: brand }}
                >
                  {submitting ? "Placing order..." : `Place order · ${formatLKR(total)}`}
                </button>
                <p className="text-[11px] text-muted-foreground text-center mt-2">
                  Powered by <span className="font-medium">Ordera</span>
                </p>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}