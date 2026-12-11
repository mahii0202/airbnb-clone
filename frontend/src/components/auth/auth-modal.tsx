"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/modal";
import { useApp } from "@/components/providers";
import { APP_NAME, DEMO_ACCOUNTS } from "@/config/site";
import { api, errorMessage } from "@/lib/api/client";

type Mode = "login" | "signup";

const fieldClass =
  "w-full rounded-lg border border-input px-3 py-3.5 text-base outline-none placeholder:text-grey focus:border-ink focus:ring-1 focus:ring-ink";

export function AuthModal({
  mode,
  onModeChange,
}: {
  mode: Mode | null;
  onModeChange: (mode: Mode | null) => void;
}) {
  const router = useRouter();
  const { setUser } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function close() {
    onModeChange(null);
    setError(null);
    setPassword("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result =
      mode === "signup"
        ? await api.POST("/api/v1/auth/signup", { body: { name, email, password } })
        : await api.POST("/api/v1/auth/login", { body: { email, password } });
    setBusy(false);
    if (!result.data) {
      setError(errorMessage(result.error));
      return;
    }
    setUser(result.data);
    close();
    toast(`Welcome, ${result.data.name.split(" ")[0]}`);
    router.refresh();
  }

  const isSignup = mode === "signup";

  return (
    <Modal
      open={mode !== null}
      onOpenChange={(open) => !open && close()}
      title={isSignup ? "Finish signing up" : "Log in or sign up"}
    >
      <h2 className="mb-5 text-[22px] font-semibold">Welcome to {APP_NAME}</h2>
      <form onSubmit={submit} className="space-y-3">
        {isSignup ? (
          <input
            className={fieldClass}
            placeholder="Full name"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        ) : null}
        <input
          className={fieldClass}
          type="email"
          placeholder="Email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className={fieldClass}
          type="password"
          placeholder="Password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          minLength={isSignup ? 8 : 1}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {isSignup ? <p className="text-xs text-grey">Use at least 8 characters.</p> : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="btn-brand w-full rounded-lg py-3.5 text-base disabled:opacity-60"
        >
          {busy ? "Please wait…" : isSignup ? "Agree and continue" : "Continue"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        {isSignup ? "Already have an account? " : "New here? "}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            setError(null);
            onModeChange(isSignup ? "login" : "signup");
          }}
        >
          {isSignup ? "Log in" : "Sign up"}
        </button>
      </p>

      <div className="mt-6 rounded-xl border border-line-soft bg-wash p-4">
        <p className="mb-3 text-sm font-semibold">Demo accounts</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              className="rounded-lg border border-line bg-white px-3 py-2 text-left text-sm hover:border-ink"
              onClick={() => {
                onModeChange("login");
                setEmail(account.email);
                setPassword(account.password);
              }}
            >
              <span className="block font-semibold">{account.label}</span>
              <span className="text-grey">{account.email}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-grey">Password for both: demo1234</p>
      </div>
    </Modal>
  );
}
