"use client";
import { useEffect, useState, type FormEvent } from "react";
import type { Slot } from "../../../lib/slots";
import { api, message } from "../api";
import { ArrowLeft } from "lucide-react";

const names = ["Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
export default function Capacities() {
  const [slots, setSlots] = useState<Slot[]>();
  const [changes, edit] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retry, reload] = useState(0);
  useEffect(() => {
    let active = true;
    api<{ slots: Slot[] }>("slots")
      .then((d) => {
        if (active) setSlots(d.slots);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [retry]);
  const modified =
    slots?.filter(
      (s) =>
        changes[s.id] !== undefined && changes[s.id] !== String(s.capacity),
    ) ?? [];
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    let count = 0;
    try {
      for (const { id } of modified) {
        const { slot } = await api<{ slot: Slot }>("slots", "PUT", {
          id,
          capacity: Number(changes[id]),
        });
        setSlots((old) => old?.map((s) => (s.id === id ? slot : s)));
        count++;
      }
      edit({});
      setNotice("Capacités enregistrées.");
    } catch (e) {
      setError(
        (count ? count + " modification(s) enregistrée(s). " : "") + message(e),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <a
        href="/dashboard"
        className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-primary"
      >
        <ArrowLeft size={18} />
        Retour au tableau de bord
      </a>
      <h1 className="mt-4 text-3xl font-bold tracking-tight">
        Capacités des créneaux
      </h1>
      <p className="mt-3 text-slate-600">
        De 0 à 1 000 couverts par créneau, chaque semaine. Saisissez 0 pour
        fermer un créneau. Les réservations existantes sont conservées.
      </p>
      {!slots ? (
        error ? (
          <>
            <p role="alert">{error}</p>
            <button
              onClick={() => {
                setError("");
                reload((n) => n + 1);
              }}
            >
              Réessayer
            </button>
          </>
        ) : (
          <p role="status">Chargement…</p>
        )
      ) : (
        <form onSubmit={save}>
          <fieldset disabled={busy} className="min-w-0">
            {names.map((name, i) => (
              <section
                className="mt-7 border-t border-slate-200 pt-4"
                key={name}
              >
                <h2 className="mb-3 text-xl font-bold">{name}</h2>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {slots
                    .filter((s) => s.weekday === i + 2)
                    .map((s) => (
                      <label key={s.id}>
                        {s.time}
                        <input
                          aria-label={name + " " + s.time}
                          type="number"
                          inputMode="numeric"
                          min="0"
                          max="1000"
                          required
                          value={changes[s.id] ?? s.capacity}
                          onChange={(e) => {
                            edit({ ...changes, [s.id]: e.target.value });
                            setNotice("");
                            setError("");
                          }}
                        />
                      </label>
                    ))}
                </div>
              </section>
            ))}
          </fieldset>
          <div className="sticky bottom-0 mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {error && <p role="alert">{error}</p>}
            <p role="status">
              {notice ||
                (modified.length
                  ? modified.length +
                    (modified.length === 1 ? " modification" : " modifications")
                  : "")}
            </p>
            <button
              className="action disabled:cursor-default"
              disabled={busy || !modified.length}
            >
              {busy ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
