"use client";
import { StaffBrand } from "../staff-brand";
import { useState, type FormEvent } from "react";

export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      if (response.status === 204) {
        window.location.replace("/dashboard");
        return;
      }
      setError((await response.json()).error);
    } catch {
      setError("Connexion indisponible. Veuillez réessayer.");
    }
    setBusy(false);
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 p-6">
      <header>
        <StaffBrand />
        <h1 className="mt-9 text-4xl font-bold tracking-tight">Connexion</h1>
        <p className="mt-1 text-slate-600">Espace du personnel</p>
      </header>
      <form onSubmit={submit} method="post" className="grid gap-5">
        <label className="grid gap-2">
          Adresse e-mail
          <input
            className="rounded-lg border border-slate-400 p-3 focus:outline-primary"
            type="email"
            name="email"
            autoComplete="username"
            required
          />
        </label>
        <label className="grid gap-2">
          Mot de passe
          <input
            className="rounded-lg border border-slate-400 p-3 focus:outline-primary"
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button
          disabled={busy}
          className="rounded-lg bg-primary p-3 cursor-pointer hover:bg-blue-800 font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy ? "Connexion en cours…" : "Se connecter"}
        </button>
      </form>
    </main>
  );
}
