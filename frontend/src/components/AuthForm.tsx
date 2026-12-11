"use client";

import { useState, FormEvent, useCallback, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { loginUser, signupUser, ApiError } from "@/lib/api";
import { validateEmail, validatePassword } from "@/lib/validation";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";

interface AuthFormProps {
  mode: "login" | "signup";
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) return { score: 0, label: "", color: "bg-stone-200" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-red-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
  return { score: 3, label: "Strong", color: "bg-emerald-600" };
}

export function AuthForm({ mode }: AuthFormProps) {
  const isSignup = mode === "signup";
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [readyMode, setReadyMode] = useState<"login" | "signup" | null>(null);
  const panelReady = readyMode === mode;

  const strength = getPasswordStrength(password);

  const validate = () => {
    const errors: typeof fieldErrors = {};
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;

    const passErr = validatePassword(password, isSignup);
    if (passErr) errors.password = passErr;

    if (isSignup && password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = isSignup
        ? await signupUser(email, password)
        : await loginUser(email, password);

      if (res?.access_token) {
        localStorage.setItem("access_token", res.access_token);
      }
      setSuccessMsg(
        isSignup
          ? "Account created. Redirecting..."
          : "Signed in. Redirecting..."
      );
      router.push("/");
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = useCallback(
    (user: { email: string; name: string }, accessToken?: string) => {
      setFormError(null);
      if (accessToken) {
        localStorage.setItem("access_token", accessToken);
      }
      localStorage.setItem("google_user", JSON.stringify(user));
      setSuccessMsg(`Welcome, ${user.name}. Redirecting...`);
      router.push("/");
    },
    [router]
  );

  const handleGoogleError = useCallback((msg: string) => {
    setFormError(msg);
  }, []);

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FAF9F6] text-stone-900">
      {/* Left Editorial Panel */}
      <div className="hidden lg:flex flex-col justify-between border-r border-stone-200 bg-[#F2EFE9] p-12">
        <Link href="/" className="inline-flex items-center gap-2.5 w-fit">
          <span className="h-3 w-3 rounded-sm bg-[#E04F33]" />
          <span className="text-sm font-bold tracking-tight uppercase text-stone-900">
            Agentic Support
          </span>
        </Link>

        <div className="max-w-md">
          <p className="text-xs font-mono uppercase tracking-widest text-stone-500 mb-3">
            Support Resolution Engine
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-stone-900 leading-snug">
            Every ticket analyzed, planned, and verified before a reply is sent.
          </h2>
          <div className="mt-8 space-y-3 border-t border-stone-300/80 pt-6 font-mono text-xs text-stone-600">
            <div className="flex justify-between">
              <span>01 / Analyzer</span>
              <span className="text-stone-400">Sentiment &amp; Urgency</span>
            </div>
            <div className="flex justify-between">
              <span>02 / Retriever</span>
              <span className="text-stone-400">Qdrant Vector RAG</span>
            </div>
            <div className="flex justify-between">
              <span>03 / Decision &amp; Tools</span>
              <span className="text-stone-400">Refunds &amp; Escalations</span>
            </div>
            <div className="flex justify-between">
              <span>04 / Evaluator</span>
              <span className="text-stone-400">Quality Guardrails</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-stone-500 font-mono">
          LangGraph · Qdrant · Groq
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="relative flex items-center justify-center px-6 py-12">
        {!panelReady && (
          <div className="flex flex-col items-center gap-3 text-stone-400">
            <Loader2 className="h-6 w-6 animate-spin text-stone-700" />
            <span className="text-xs font-mono">Loading...</span>
          </div>
        )}
        <div
          className={`w-full max-w-sm transition-opacity duration-300 ${
            panelReady
              ? "opacity-100"
              : "opacity-0 pointer-events-none absolute"
          }`}
        >
          <Link
            href="/"
            className="lg:hidden inline-flex items-center gap-2 mb-8"
          >
            <span className="h-2.5 w-2.5 rounded-sm bg-[#E04F33]" />
            <span className="text-xs font-bold tracking-tight uppercase text-stone-900">
              Agentic Support
            </span>
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            {isSignup ? "Create an account" : "Sign in"}
          </h1>
          <p className="mt-1.5 text-sm text-stone-500">
            {isSignup
              ? "Enter your details to get started."
              : "Welcome back. Enter your credentials."}
          </p>

          {formError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-stone-700"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                placeholder="name@company.com"
                className="mt-1.5 block w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-stone-900 focus:outline-none disabled:bg-stone-100"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-stone-700"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  placeholder="••••••••"
                  className="block w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-stone-900 focus:outline-none disabled:bg-stone-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-400 hover:text-stone-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {isSignup && password.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex flex-1 gap-1">
                    {[1, 2, 3].map((level) => (
                      <div
                        key={level}
                        className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                          strength.score >= level
                            ? strength.color
                            : "bg-stone-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-stone-500">
                    {strength.label}
                  </span>
                </div>
              )}
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {isSignup && (
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={submitting}
                  placeholder="••••••••"
                  className="mt-1.5 block w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-stone-900 focus:outline-none disabled:bg-stone-100"
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 active:scale-[0.99] focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed transition-all"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSignup ? "Create account" : "Sign in"}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-stone-200" />
            <span className="text-xs text-stone-400">or</span>
            <div className="h-px flex-1 bg-stone-200" />
          </div>

          <GoogleSignInButton
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            onReady={() => setReadyMode(mode)}
            resetKey={mode}
            disabled={submitting}
          />

          <p className="mt-6 text-center text-xs text-stone-500">
            {isSignup ? "Already have an account? " : "New here? "}
            <Link
              href={isSignup ? "/login" : "/signup"}
              onClick={() => setReadyMode(null)}
              className="font-semibold text-stone-900 underline underline-offset-4 hover:text-[#E04F33]"
            >
              {isSignup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
