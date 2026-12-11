"use client";

import { useEffect, useRef, useState } from "react";
import { verifyGoogleCredential, ApiError } from "@/lib/api";

interface GoogleSignInButtonProps {
  onSuccess: (
    user: { email: string; name: string; picture?: string },
    accessToken?: string
  ) => void;
  onError: (message: string) => void;
  onReady?: () => void;
  resetKey?: string;
  disabled?: boolean;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: string;
              size?: string;
              width?: number;
              text?: string;
              shape?: string;
            }
          ) => void;
        };
      };
    };
  }
}

let gsiInitialized = false;

export function GoogleSignInButton({
  onSuccess,
  onError,
  onReady,
  resetKey,
  disabled,
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const onReadyRef = useRef(onReady);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;
  onReadyRef.current = onReady;

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const isConfigured =
    Boolean(clientId) && clientId !== "your_google_client_id_here";

  useEffect(() => {
    if (!isConfigured || !clientId) {
      setReady(true);
      onReadyRef.current?.();
      return;
    }

    const markReady = () => {
      setReady(true);
      onReadyRef.current?.();
    };

    const scriptId = "google-gsi-script";
    const initGsi = () => {
      if (!window.google || !containerRef.current) return;

      if (!gsiInitialized) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response.credential) {
              onErrorRef.current("Google did not return a credential.");
              return;
            }
            setLoading(true);
            try {
              const res = await verifyGoogleCredential(response.credential);
              onSuccessRef.current(res.user, res.access_token);
            } catch (err) {
              onErrorRef.current(
                err instanceof ApiError
                  ? err.message
                  : "Google sign-in failed. Please try again."
              );
            } finally {
              setLoading(false);
            }
          },
        });
        gsiInitialized = true;
      }

      containerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        width: 360,
        text: "continue_with",
        shape: "rectangular",
      });

      const iframe = containerRef.current.querySelector("iframe");
      const fallback = setTimeout(markReady, 700);
      if (iframe) {
        iframe.addEventListener(
          "load",
          () => {
            setTimeout(() => {
              clearTimeout(fallback);
              markReady();
            }, 150);
          },
          { once: true }
        );
      }
    };

    if (document.getElementById(scriptId)) {
      initGsi();
      return;
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGsi;
    script.onerror = () =>
      onErrorRef.current("Failed to load Google Sign-In. Check your network.");
    document.body.appendChild(script);
  }, [clientId, isConfigured, resetKey]);

  if (!isConfigured) {
    return (
      <button
        type="button"
        disabled
        title="Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local to enable Google Sign-In"
        className="w-full flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-400 cursor-not-allowed"
      >
        Google Sign-In (Configure Client ID in .env.local)
      </button>
    );
  }

  return (
    <div
      className={`flex justify-center transition-opacity duration-200 ${
        !ready ? "opacity-0" : disabled || loading ? "opacity-60 pointer-events-none" : "opacity-100"
      }`}
    >
      <div ref={containerRef} className="flex justify-center min-h-[44px]" />
    </div>
  );
}
