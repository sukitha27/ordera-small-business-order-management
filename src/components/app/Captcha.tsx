import { useEffect, useRef, useState } from "react";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const SCRIPT_ID = "cf-turnstile-script";

declare global {
  interface Window {
    turnstile?: {
      ready: (callback: () => void) => void;
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "error-callback"?: () => void;
          "expired-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
          size?: "normal" | "compact" | "flexible";
          appearance?: "always" | "execute" | "interaction-only";
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

interface Props {
  /** Public site key from Cloudflare Turnstile dashboard */
  siteKey: string;
  /** Called whenever a fresh verification token is produced */
  onVerify: (token: string) => void;
  /** Called when the token expires (typically 5 min) */
  onExpire?: () => void;
  /** Called when verification fails entirely */
  onError?: () => void;
  /** Visual theme — defaults to "auto" which picks based on OS preference */
  theme?: "light" | "dark" | "auto";
}

/**
 * Cloudflare Turnstile widget wrapper.
 *
 * Lazy-loads the Turnstile script once per page (subsequent mounts reuse it),
 * renders the widget into a container div, and surfaces tokens via onVerify.
 *
 * Tokens are short-lived (~5 min). The parent form should pass the latest
 * token to the captcha-protected request — if it expires before the form
 * is submitted, the widget calls onExpire() and the parent should treat
 * the token as invalid (just clear it and the user re-verifies).
 */
export function Captcha({ siteKey, onVerify, onExpire, onError, theme = "auto" }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onVerify, onExpire, onError });
  callbacks.current = { onVerify, onExpire, onError };
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let cancelled = false;
    let widgetId: string | undefined;
    let initializing = false;
    setStatus("loading");
    callbacks.current.onExpire?.();
    const fail = () => {
      if (cancelled) return;
      setStatus("error");
      callbacks.current.onError?.();
    };
    const initialize = () => {
      if (cancelled || initializing || !window.turnstile || !containerRef.current) return;
      initializing = true;
      window.turnstile.ready(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        try {
          widgetId = window.turnstile.render(containerRef.current, {
            sitekey: siteKey.trim(),
            theme,
            appearance: "always",
            callback: token => { if (!cancelled) { setStatus("ready"); callbacks.current.onVerify(token); } },
            "error-callback": () => fail(),
            "expired-callback": () => { if (!cancelled) { callbacks.current.onExpire?.(); setStatus("loading"); if (widgetId) window.turnstile?.reset(widgetId); } },
          });
        } catch (error) {
          console.error("Turnstile initialization failed", error);
          fail();
        }
      });
    };
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script && !window.turnstile) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = SCRIPT_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    const scriptError = () => { script?.remove(); fail(); };
    script?.addEventListener("error", scriptError);
    initialize();
    const poll = window.setInterval(initialize, 200);
    const timeout = window.setTimeout(() => { if (!widgetId) fail(); }, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
      window.clearTimeout(timeout);
      script?.removeEventListener("error", scriptError);
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [siteKey, theme, attempt]);
  return <div className="space-y-2">
    <div ref={containerRef} className="cf-turnstile" />
    {status !== "ready" && <div role="status" className="text-xs text-muted-foreground">
      {status === "error" ? "Security verification could not complete. Check your connection and try again." : "Waiting for security verification…"}
      <button type="button" className="ml-2 underline" onClick={() => { callbacks.current.onExpire?.(); setAttempt(n => n + 1); }}>Retry verification</button>
    </div>}
  </div>;
}
