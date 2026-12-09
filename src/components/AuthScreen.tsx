"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CircleHelp, Eye, EyeOff, Layers3, Moon, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { request } from "@/lib/api";

type AuthScreenProps = {
  darkMode: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (email: string) => void;
};

export function AuthScreen({ darkMode, onToggleTheme, onAuthenticated }: AuthScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      if (authMode === "register") await request("/auth/register", { email, password });
      await request("/auth/login", { email, password });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in");
      setBusy(false);
      return;
    }
    setBusy(false);
    onAuthenticated(email);
  }

  return (
    <main className="auth-shell">
      <section className="auth-visual">
        <div className="auth-brand">
          <span className="brand-mark"><Layers3 size={19} /></span>
          <span>Chat to SQL</span>
        </div>
        <div className="auth-copy">
          <span className="eyebrow"><Sparkles size={14} /> YOUR DATA, IN PLAIN ENGLISH</span>
          <h1>Curiosity is a<br /><span>query away.</span></h1>
          <p>Ask questions in your own words. Get clear answers from your database, powered by SQL.</p>
          <div className="preview-card">
            <div className="preview-top"><span className="live-dot" /> LIVE QUERY <span className="preview-time">just now</span></div>
            <div className="preview-question"><span className="mini-avatar">C</span> Which products drove the most revenue this month?</div>
            <div className="preview-sql"><span>SELECT</span> product_name, <span>SUM</span>(revenue)<br /><span>FROM</span> orders <span>GROUP BY</span> product_name<br /><span>ORDER BY</span> revenue <span>DESC LIMIT</span> 5;</div>
            <div className="preview-answer">
              <span className="answer-icon"><Sparkles size={13} /></span>
              <div><b>Top performer: Studio Headphones</b><small>Generated in 1.2 seconds · 5 rows</small></div>
              <ArrowRight size={15} />
            </div>
          </div>
        </div>
        <div className="auth-foot">
          <span>Built for the curious.</span>
          <span>Secure by design <ShieldCheck size={13} /></span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="mobile-brand"><span className="brand-mark"><Layers3 size={19} /></span> Chat to SQL</div>
          <button
            type="button"
            className="theme-toggle auth-theme-toggle"
            onClick={onToggleTheme}
            aria-label={darkMode ? "Switch to day mode" : "Switch to night mode"}
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            <span>{darkMode ? "Day mode" : "Night mode"}</span>
          </button>
          <span className="form-kicker">{authMode === "login" ? "WELCOME BACK" : "GET STARTED"}</span>
          <h2>{authMode === "login" ? "Sign in to Queryly" : "Create your account"}</h2>
          <p className="form-sub">{authMode === "login" ? "Your data is waiting for you." : "A better way to talk to your data."}</p>

          <form onSubmit={authenticate} className="auth-form">
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <label htmlFor="auth-password">Password</label>
            <div className="password-field">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={authMode === "login" ? "current-password" : "new-password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={6}
              />
              <button
                type="button"
                className="icon-button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {error && <div className="error-banner" role="alert"><CircleHelp size={15} />{error}</div>}
            <button className="primary-button auth-submit" disabled={busy}>
              {busy ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="auth-switch">
            {authMode === "login" ? "New to Queryly?" : "Already have an account?"}
            <button
              type="button"
              onClick={() => {
                setAuthMode((mode) => mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {authMode === "login" ? "Create an account" : "Sign in"}
            </button>
          </div>
          <div className="secure-note"><ShieldCheck size={15} /> Your credentials are encrypted and secure</div>
        </div>
      </section>
    </main>
  );
}
