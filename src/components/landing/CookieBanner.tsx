"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/Button";

export function CookieBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const pathname = usePathname();
  const [host, setHost] = useState<HTMLElement | null>(null);
  // The banner links to the Privacy Policy, so that page (and the Terms) must
  // stay readable before a choice is made. Everywhere else the page is blocked.
  const blocking = !["/privacy", "/terms"].includes(pathname ?? "");

  useEffect(() => {
    // Check if user has already accepted cookies
    let hasAccepted: string | null = null;
    try {
      hasAccepted = localStorage.getItem("cookiesAccepted");
    } catch {}
    const el = document.createElement("div");
    el.id = "cookie-consent-root";
    document.body.appendChild(el);
    setHost(el);
    if (!hasAccepted) {
      setIsVisible(true);
    }
    return () => el.remove();
  }, []);

  // While the blocking banner is open: no scrolling, and everything else on the
  // page (including the chat widget) can't be clicked or reached with Tab.
  useEffect(() => {
    if (!isVisible || !blocking || !host) return;
    const blocked = new Set<Element>();
    const block = (el: Element) => {
      if (el === host || el.hasAttribute("inert")) return;
      el.setAttribute("inert", "");
      blocked.add(el);
    };
    Array.from(document.body.children).forEach(block);
    // The chat widget and reCAPTCHA load a few seconds later; block them too.
    const observer = new MutationObserver((records) =>
      records.forEach((r) =>
        r.addedNodes.forEach((n) => n instanceof Element && block(n))
      )
    );
    observer.observe(document.body, { childList: true });
    // The Pipedrive chat bubble draws above everything and would cover the
    // Accept All button, so hide it until a choice is made.
    const hideChat = document.createElement("style");
    hideChat.textContent =
      "html body iframe#LeadboosterContainer{visibility:hidden!important}";
    document.head.appendChild(hideChat);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      hideChat.remove();
      observer.disconnect();
      blocked.forEach((el) => el.removeAttribute("inert"));
      document.body.style.overflow = overflow;
    };
  }, [isVisible, blocking, host]);

  const handleAccept = () => {
    try {
      localStorage.setItem("cookiesAccepted", "true");
    } catch {}
    window.gtag?.("consent", "update", { analytics_storage: "granted" });
    setIsVisible(false);
  };

  const handleDecline = () => {
    try {
      localStorage.setItem("cookiesAccepted", "false");
    } catch {}
    window.gtag?.("consent", "update", { analytics_storage: "denied" });
    setIsVisible(false);
  };

  if (!host) return null;

  return createPortal(
    <AnimatePresence>
      {isVisible && blocking && (
        <motion.div
          key="cookie-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[2147483646] bg-navy/60 backdrop-blur-sm"
          aria-hidden="true"
        />
      )}
      {isVisible && (
        <motion.div
          key="cookie-banner"
          role="dialog"
          aria-modal={blocking}
          aria-labelledby="cookie-banner-title"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="fixed bottom-0 left-0 right-0 z-[2147483647] p-4 md:p-6"
        >
          <div className="max-w-7xl mx-auto">
            <div className="bg-white rounded-2xl shadow-2xl border border-border p-6 md:p-8">
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                {/* Icon */}
                <div className="shrink-0">
                  <div className="w-12 h-12 rounded-xl bg-orange/10 flex items-center justify-center">
                    <svg
                      className="w-6 h-6 text-orange"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1">
                  <h3 id="cookie-banner-title" className="text-lg font-bold text-navy mb-2">
                    We value your privacy
                  </h3>
                  <p className="text-text-muted text-sm leading-relaxed">
                    We use cookies to enhance your browsing experience, analyze
                    site traffic, and personalize content. By clicking "Accept
                    All", you consent to our use of cookies.{" "}
                    <a
                      href="/privacy"
                      className="text-orange hover:text-orange-dark underline"
                    >
                      Privacy Policy
                    </a>
                  </p>
                </div>

                {/* Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                  <button
                    onClick={handleDecline}
                    className="px-6 py-2.5 rounded-xl border border-border bg-white text-navy font-medium hover:bg-surface transition-colors text-sm"
                  >
                    Decline
                  </button>
                  <Button
                    onClick={handleAccept}
                    variant="primary"
                    className="px-6 text-sm"
                  >
                    Accept All
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    host
  );
}
