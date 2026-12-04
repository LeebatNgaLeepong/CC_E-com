"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { loginAction } from "@/app/(auth)/actions";

export default function LoginForm({
  portal,
  tone = "light",
  callbackUrl,
}: {
  portal: "consumer" | "seller" | "admin";
  tone?: "light" | "dark";
  callbackUrl?: string;
}) {
  const dark = tone === "dark";
  const [localPortal, setLocalPortal] = useState(portal);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, formAction, pending] = useActionState(
    async (_previous: string | undefined, formData: FormData) => {
      const result = await loginAction(localPortal, undefined, formData);
      setPassword("");
      return result;
    },
    undefined,
  );

  function switchPortal(next: "consumer" | "seller") {
    if (next === localPortal) return;
    setLocalPortal(next);
    setPassword("");
    setShowPassword(false);
    window.history.replaceState(
      null,
      "",
      next === "seller" ? "/login?as=seller" : "/login",
    );
  }

  return (
    <>
      <p className="auth-mobile-kicker">Sign in</p>
      <h1 className="auth-heading">{localPortal === "seller" ? "Seller sign in" : "Welcome back"}</h1>
      {localPortal !== "admin" && (
        <nav aria-label="Account type" className="auth-role-tabs">
          <button type="button" onClick={() => switchPortal("consumer")} aria-current={localPortal === "consumer" ? "page" : undefined}>
            Customer
          </button>
          <button type="button" onClick={() => switchPortal("seller")} aria-current={localPortal === "seller" ? "page" : undefined}>
            Seller
          </button>
        </nav>
      )}
      <form action={formAction} className="auth-login-form" noValidate>
        {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
        {error && (
          <p role="alert" aria-live="polite" aria-atomic="true" className="auth-error" id="login-error">
            {error}
          </p>
        )}
        <div className="auth-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-describedby={error ? "login-error" : undefined}
          />
        </div>
        <div className="auth-field">
          <div className="auth-field-label-row">
            <label htmlFor="password">Password</label>
          </div>
          <div className="auth-password-wrap">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby={error ? "login-error" : undefined}
            />
            <button
              type="button"
              className="auth-password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
            </button>
          </div>
        </div>
        <button type="submit" disabled={pending} className={`auth-primary ${dark ? "auth-primary-dark" : ""}`}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      {localPortal !== "admin" && (
        <div className="auth-secondary">
          <div className="auth-divider"><span>{localPortal === "seller" ? "New seller?" : "New here?"}</span></div>
          <Link href={localPortal === "seller" ? "/register?as=seller" : "/register"} className="auth-secondary-button">
            {localPortal === "seller" ? "Apply to sell" : "Create an account"}
          </Link>
        </div>
      )}
    </>
  );
}
