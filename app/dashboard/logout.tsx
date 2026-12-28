"use client";
import { useState } from "react";
export function Logout() {
  const [failed, setFailed] = useState(false);
  async function logout() {
    try {
      const response = await fetch("/api/auth", { method: "DELETE" });
      if (response.status === 204 || response.status === 401) {
        window.location.replace("/login");
        return;
      }
    } catch {}
    setFailed(true);
  }
  return (
    <div>
      <button
        onClick={logout}
        className="rounded-lg bg-primary px-4 py-3 text-primary-foreground"
      >
        Se déconnecter
      </button>
      {failed && (
        <p role="alert">Déconnexion impossible. Veuillez réessayer.</p>
      )}
    </div>
  );
}
