"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";

type Slot = { time: string; available: boolean };
type Result = {
  reservation: {
    name: string;
    date: string;
    partySize: number;
    time: string;
    email: string;
  };
  emailSent: boolean;
};
const phone = <a href="tel:+33199001234">01 99 00 12 34</a>;
const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("fr-FR", {
    dateStyle: "full",
    timeZone: "UTC",
  });
const guests = (size: number) => size + " personne" + (size > 1 ? "s" : "");

export default function BookingForm({ dates }: { dates: string[] }) {
  const [date, setDate] = useState(dates[0]);
  const [size, setSize] = useState(2);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [time, setTime] = useState("");
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  function resetSlots() {
    setSlots(null);
    setFailed(false);
    setTime("");
    setError("");
  }
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const response = await fetch(
          "/api/availability?date=" + date + "&partySize=" + size,
          { signal, cache: "no-store" },
        );
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!signal.aborted) setSlots(data.slots);
      } catch {
        if (!signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [date, size, retry]);
  useEffect(() => {
    if (error) alert.current?.focus();
    if (result) heading.current?.focus();
  }, [error, result]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!time || pending) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, date, partySize: size, time }),
      });
      if (response.status === 409) {
        resetSlots();
        setRetry((n) => n + 1);
        setError(
          "Ce créneau vient de se remplir. Choisissez un autre horaire, vos coordonnées sont conservées.",
        );
        return;
      }
      const data = await response.json();
      if (response.status === 201) setResult(data);
      else
        setError(
          data.error || "La réservation a échoué. Veuillez nous appeler.",
        );
    } catch {
      setError(
        "Impossible de vérifier la confirmation. Appelez-nous avant de réessayer.",
      );
    } finally {
      setPending(false);
    }
  }

  if (result) {
    const { reservation: r, emailSent } = result;
    return (
      <>
        <h1 ref={heading} tabIndex={-1}>
          Réservation confirmée
        </h1>
        <p>
          Merci, {r.name} ! Nous vous attendons chez Lina le{" "}
          {formatDate(r.date)} à {r.time} pour {guests(r.partySize)}.
        </p>
        <p>12 rue de l’Exemple, 75000 Paris</p>
        <p className="mt-6">
          {emailSent ? (
            <>
              Un e-mail de confirmation avec le lien d’annulation a été envoyé à{" "}
              {r.email}.
            </>
          ) : (
            <>
              Votre table est réservée, mais l’e-mail de confirmation n’a pas pu
              être envoyé. Pour annuler, appelez le {phone}.
            </>
          )}
        </p>
      </>
    );
  }

  return (
    <>
      <h1>Réserver une table</h1>
      <form onSubmit={submit} method="post">
        <fieldset disabled={pending} className="bookingGrid">
          <div>
            <h3>Votre table</h3>
            <fieldset>
              <legend>Personnes</legend>
              <div className="partySizes">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
                  <label key={count}>
                    <input
                      type="radio"
                      name="partySize"
                      value={count}
                      aria-label={guests(count)}
                      checked={size === count}
                      onChange={() => {
                        resetSlots();
                        setSize(count);
                      }}
                    />
                    {count}
                  </label>
                ))}
              </div>
            </fieldset>
            <p>Plus de 8 personnes ? Appelez le {phone}.</p>
            <label>
              Date
              <select
                value={date}
                onChange={(e) => {
                  resetSlots();
                  setDate(e.target.value);
                }}
              >
                {dates.map((d) => (
                  <option key={d} value={d}>
                    {formatDate(d)}
                  </option>
                ))}
              </select>
            </label>
            {!time && error && (
              <p role="alert" tabIndex={-1} ref={alert}>
                {error}
              </p>
            )}
            <div aria-live="polite">
              {failed ? (
                <p>
                  Impossible de charger les horaires.{" "}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => {
                      resetSlots();
                      setRetry((n) => n + 1);
                    }}
                  >
                    Réessayer
                  </button>
                </p>
              ) : !slots ? (
                <p>Recherche des créneaux…</p>
              ) : (
                <>
                  {!slots.some((s) => s.available) && (
                    <p>Complet pour ce groupe. Choisissez une autre date.</p>
                  )}
                  {["Midi", "Soir"].map((service, i) => (
                    <fieldset key={service}>
                      <legend>{service}</legend>
                      <div className="times">
                        {slots
                          .filter((s) =>
                            Number(s.time.slice(0, 2)) < 16 ? i === 0 : i === 1,
                          )
                          .map((s) => (
                            <label key={s.time}>
                              <input
                                type="radio"
                                name="time"
                                required
                                value={s.time}
                                disabled={!s.available}
                                checked={time === s.time}
                                onChange={() => {
                                  setTime(s.time);
                                  setError("");
                                }}
                              />
                              {s.time}
                              {!s.available && <small>Complet</small>}
                            </label>
                          ))}
                      </div>
                    </fieldset>
                  ))}
                </>
              )}
            </div>
          </div>
          <div>
            <h3>Vos coordonnées</h3>
            <label>
              Nom
              <input name="name" autoComplete="name" required maxLength={100} />
            </label>
            <label>
              E-mail
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </label>
            <label>
              Téléphone
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                minLength={6}
                maxLength={30}
              />
            </label>
            <label>
              Note (facultative, 500 caractères maximum)
              <textarea name="note" rows={3} maxLength={500} />
            </label>
            <p>
              Nous utilisons vos coordonnées pour gérer votre réservation et
              vous envoyer sa confirmation.
            </p>
            {time && error && (
              <p role="alert" tabIndex={-1} ref={alert}>
                {error}
              </p>
            )}
            <button className="book" disabled={!time || pending}>
              {pending ? "Réservation en cours…" : "Confirmer la réservation"}
            </button>
          </div>
        </fieldset>
      </form>
    </>
  );
}
