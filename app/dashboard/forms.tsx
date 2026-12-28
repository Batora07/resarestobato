import { useEffect, useState, type FormEvent } from "react";
import { api, loadDay, message, remaining, shift, weekday } from "./api";
import { parseBooking, validDate } from "../../lib/reservation-input";

export function Telephone({
  date,
  today,
  saved,
}: {
  date: string;
  today: string;
  saved: (date: string, text: string) => void;
}) {
  const max = shift(today, 60);
  const initial = date >= today && date <= max ? date : today;
  const [day, setDay] = useState(
    weekday(initial) < 2 && initial === today
      ? shift(today, 2 - weekday(today))
      : initial,
  );
  const [size, setSize] = useState("2");
  const [time, setTime] = useState("");
  const [data, setData] = useState<Awaited<ReturnType<typeof loadDay>>>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, reload] = useState(0);
  const valid =
    validDate(day) && day >= today && day <= max && weekday(day) >= 2;
  useEffect(() => {
    if (!valid) return;
    let active = true;
    loadDay(day)
      .then((d) => {
        if (active) {
          setData(d);
        }
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [day, valid, retry]);
  const ready = valid && data?.date === day ? data : null;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = parseBooking(
      {
        ...Object.fromEntries(new FormData(e.currentTarget)),
        partySize: Number(size),
      },
      today,
    );
    if (!input) {
      setError("Vérifiez le nom, le téléphone et l’adresse e-mail.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const latest = await loadDay(day);
      setData(latest);
      const slot = latest.slots.find(
        (s) => s.weekday === weekday(day) && s.time === time,
      );
      if (!slot || remaining(slot, latest.reservations) < input.partySize) {
        setTime("");
        setError(
          "Il ne reste pas assez de places. Choisissez un autre créneau.",
        );
        return;
      }
      const { emailSent } = await api<{ emailSent: boolean }>(
        "reservations",
        "POST",
        { ...input, email: input.email ?? "", note: input.note ?? "" },
      );
      saved(
        day,
        "Réservation confirmée à " +
          time +
          "." +
          (input.email && !emailSent
            ? " L’e-mail de confirmation n’a pas été envoyé."
            : ""),
      );
    } catch (e) {
      setError(message(e));
      reload((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="my-5 rounded-xl bg-slate-50 p-4">
      <h2 className="mb-4 text-lg font-bold">Réservation par téléphone</h2>
      <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <label>
          Date de réservation
          <input
            required
            type="date"
            name="date"
            min={today}
            max={max}
            value={day}
            onChange={(e) => {
              setDay(e.target.value);
              setTime("");
              setError("");
            }}
          />
        </label>
        <label>
          Couverts
          <input
            required
            type="number"
            min="1"
            max="1000"
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              setTime("");
            }}
          />
        </label>
        <label className="sm:col-span-2">
          Créneau
          <select
            required
            name="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          >
            <option value="">
              {valid ? "Choisissez une heure" : "Ouvert du mardi au samedi"}
            </option>
            {ready?.slots
              .filter((s) => s.weekday === weekday(day))
              .map((s) => {
                const n = remaining(s, ready.reservations);
                return (
                  <option
                    value={s.time}
                    disabled={n < Number(size) || !n}
                    key={s.id}
                  >
                    {s.time} ·{" "}
                    {s.capacity === 0
                      ? "Fermé"
                      : !n
                        ? "Complet"
                        : n + (n === 1 ? " place" : " places")}
                  </option>
                );
              })}
          </select>
        </label>
        <label>
          Nom
          <input required name="name" maxLength={100} />
        </label>
        <label>
          Téléphone
          <input
            required
            type="tel"
            name="phone"
            minLength={6}
            maxLength={30}
          />
        </label>
        <label className="sm:col-span-2">
          Adresse e-mail (facultatif)
          <input type="email" name="email" maxLength={254} />
        </label>
        <label className="sm:col-span-2">
          Note (facultatif)
          <textarea name="note" maxLength={500} />
        </label>
        {error && (
          <p className="sm:col-span-2" role="alert">
            {error}
          </p>
        )}
        {error && !ready && (
          <button type="button" onClick={() => reload((n) => n + 1)}>
            Réessayer
          </button>
        )}
        <button className="action" disabled={!ready}>
          {busy ? "Enregistrement…" : "Confirmer la réservation"}
        </button>
      </fieldset>
    </form>
  );
}

type Member = { id: number; email: string };
export function Team() {
  const [members, setMembers] = useState<Member[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function load() {
    setError("");
    try {
      setMembers((await api<{ users: Member[] }>("users")).users);
    } catch (e) {
      setError(message(e));
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { user } = await api<{ user: Member }>(
        "users",
        "POST",
        Object.fromEntries(new FormData(form)),
      );
      setMembers((old) => [...(old ?? []), user]);
      form.reset();
      setNotice("Compte créé pour " + user.email + ".");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <details
      className="mt-9 border-t border-slate-200 pt-4"
      onToggle={(e) => {
        if (e.currentTarget.open && !members) void load();
      }}
    >
      <summary className="text-xl font-semibold">Équipe</summary>
      {members ? (
        <>
          <ul className="mb-6">
            {members.map((m) => (
              <li className="py-1" key={m.id}>
                {m.email}
              </li>
            ))}
          </ul>
          <form
            method="post"
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={submit}
          >
            <label>
              Adresse e-mail
              <input name="email" type="email" required autoComplete="off" />
            </label>
            <label>
              Mot de passe initial (12 caractères min.)
              <input
                type="password"
                autoComplete="new-password"
                name="password"
                required
                minLength={12}
                maxLength={128}
              />
            </label>
            <button disabled={busy} className="action">
              {busy ? "Création…" : "Ajouter un collègue"}
            </button>
          </form>
        </>
      ) : error ? (
        <button onClick={load}>Réessayer</button>
      ) : (
        <p>Chargement…</p>
      )}
      {error && <p role="alert">{error}</p>}
      <p role="status">{notice}</p>
    </details>
  );
}
