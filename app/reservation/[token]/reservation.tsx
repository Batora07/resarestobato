"use client";
import { useEffect, useState } from "react";
import type { Status } from "../../../lib/reservation-input";

type ResponseData = {
  reservation: {
    date: string;
    time: string;
    partySize: number;
    status: Status;
  };
  cancellable: boolean;
  emailSent?: boolean;
};
const labels = {
  confirmed: "Réservation confirmée",
  cancelled: "Réservation annulée",
  arrived: "Arrivée enregistrée",
  no_show: "Absence enregistrée",
};

export default function Reservation({ token }: { token: string }) {
  const [data, setData] = useState<ResponseData>();
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const url = "/api/reservations/token/" + encodeURIComponent(token);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
        });
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok) setData(body);
        else setError(body.error);
      } catch {
        if (!controller.signal.aborted)
          setError("Impossible de charger votre réservation.");
      }
    }
    void load();
    return () => controller.abort();
  }, [url]);

  async function cancel() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(url, { method: "DELETE" });
      const body = await response.json();
      if (response.ok) setData(body);
      else setError(body.error);
    } catch {
      setError(
        "Impossible de vérifier l’annulation. Rechargez la page pour consulter votre réservation.",
      );
    } finally {
      setPending(false);
      setConfirm(false);
    }
  }
  const r = data?.reservation;
  return (
    <div aria-live="polite">
      <h1>{r ? labels[r.status] : "Votre réservation"}</h1>
      {error && (
        <p role="alert">
          {error}{" "}
          <button className="underline" onClick={() => location.reload()}>
            Actualiser
          </button>
        </p>
      )}
      {!r && !error && <p>Chargement…</p>}
      {r && data && (
        <>
          <p className="text-2xl font-semibold">
            {new Date(r.date).toLocaleDateString("fr-FR", {
              dateStyle: "full",
              timeZone: "UTC",
            })}{" "}
            à {r.time} · {r.partySize}{" "}
            {r.partySize === 1 ? "personne" : "personnes"}
          </p>
          <p>Chez Lina, 12 rue de l’Exemple, 75000 Paris</p>
          {data.cancellable &&
            (confirm ? (
              <div className="mt-8">
                <p>
                  Voulez-vous vraiment annuler votre réservation ? Cette action
                  est définitive.
                </p>
                <button className="book" disabled={pending} onClick={cancel}>
                  {pending ? "Annulation en cours…" : "Confirmer l’annulation"}
                </button>
                <button
                  className="mt-5 underline"
                  disabled={pending}
                  onClick={() => setConfirm(false)}
                >
                  Garder ma table
                </button>
              </div>
            ) : (
              <button className="book" onClick={() => setConfirm(true)}>
                Annuler ma réservation
              </button>
            ))}
          {!data.cancellable && r.status === "confirmed" && (
            <p>Cette réservation passée ne peut plus être annulée.</p>
          )}
          {data.emailSent !== undefined && (
            <p className="mt-6">
              {data.emailSent
                ? "Un e-mail confirme votre annulation."
                : "Votre réservation est bien annulée, mais l’e-mail de confirmation n’a pas pu être envoyé."}
            </p>
          )}
        </>
      )}
      <p className="mt-8">
        Une question ? Appelez le <a href="tel:+33199001234">01 99 00 12 34</a>.
      </p>
    </div>
  );
}
