"use client";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import {
  todayInParis,
  type Status,
  validDate,
} from "../../lib/reservation-input";
import SlotCard from "../../components/SlotCard";
import { api, loadDay, message, shift, weekday } from "./api";
import { Team, Telephone } from "./forms";

export default function Service({ initialDay }: { initialDay: string }) {
  const [today, setToday] = useState(initialDay);
  const [chosen, select] = useState<string | null>(null);
  const date = chosen ?? today;
  const [data, setData] = useState<Awaited<ReturnType<typeof loadDay>>>();
  const [offline, setOffline] = useState(false);
  const [refresh, reload] = useState(0);
  const [open, toggle] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true,
      loading = false;
    async function update() {
      setToday(todayInParis());
      if (loading) return;
      loading = true;
      try {
        const next = await loadDay(date);
        if (active) {
          setData(next);
          setOffline(false);
        }
      } catch {
        if (active) setOffline(true);
      } finally {
        loading = false;
      }
    }
    void update();
    const timer = setInterval(update, 5000);
    window.addEventListener("online", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("online", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [date, refresh]);
  function choose(day: string) {
    if (!validDate(day)) return;
    select(day === today ? null : day);
    setNotice("");
    setError("");
  }
  async function change(id: number, status: Status) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api("reservations/" + id, "PATCH", { status });
      setData(
        (old) =>
          old && {
            ...old,
            reservations: old.reservations.map((r) =>
              r.id === id ? { ...r, status } : r,
            ),
          },
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
      reload((n) => n + 1);
    }
  }
  const day = data?.date === date ? data : null;
  const slots = day?.slots.filter((s) => s.weekday === weekday(date)) ?? [];
  const services = [
    { id: "midi", name: "Midi", times: slots.filter((s) => s.time < "16:00") },
    { id: "soir", name: "Soir", times: slots.filter((s) => s.time >= "16:00") },
  ].map((service) => {
    const rows =
      day?.reservations.filter((r) =>
        service.times.some((s) => s.time === r.time),
      ) ?? [];
    const total = rows.reduce(
      (n, r) => n + (r.status === "cancelled" ? 0 : r.partySize),
      0,
    );
    return { ...service, rows, total };
  });
  const label = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(date));
  return (
    <>
      <div className="service-day mt-7 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Service</h1>
        <a
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"
          href="/dashboard/creneaux"
        >
          <SlidersHorizontal size={17} aria-hidden />
          Capacités des créneaux
        </a>
      </div>
      <div className="my-4 flex flex-wrap items-end justify-between gap-3">
        <div className="flex w-full items-center gap-1 sm:w-72">
          <button
            aria-label="Jour précédent"
            className="grid w-11 shrink-0 place-items-center rounded-lg bg-slate-100"
            onClick={() => choose(shift(date, -1))}
          >
            <ChevronLeft />
          </button>
          <input
            aria-label="Date du service"
            type="date"
            value={date}
            onChange={(e) => {
              if (validDate(e.target.value)) choose(e.target.value);
            }}
          />
          <button
            aria-label="Jour suivant"
            className="grid w-11 shrink-0 place-items-center rounded-lg bg-slate-100"
            onClick={() => choose(shift(date, 1))}
          >
            <ChevronRight />
          </button>
        </div>
        <button
          className="action w-full sm:w-auto"
          aria-expanded={open}
          onClick={() => {
            toggle(!open);
            setNotice("");
          }}
        >
          <Plus size={19} aria-hidden className={open ? "rotate-45" : ""} />
          Nouvelle réservation
        </button>
      </div>
      {open && (
        <Telephone
          date={date}
          today={today}
          saved={(day, text) => {
            choose(day);
            toggle(false);
            setNotice(text);
            reload((n) => n + 1);
          }}
        />
      )}
      <p role="status">{notice}</p>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold first-letter:uppercase">
          {label}
        </h2>
        {date !== today ? (
          <button
            className="font-semibold text-primary"
            onClick={() => choose(today)}
          >
            Aujourd’hui
          </button>
        ) : (
          <span className="text-sm text-slate-600">Aujourd’hui</span>
        )}
      </div>
      {offline && (
        <p role="alert">
          Actualisation impossible. Les informations peuvent être périmées.
          Nouvelle tentative automatique.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {!day ? (
        !offline && <p role="status">Chargement du service…</p>
      ) : !slots.length ? (
        <p className="my-5">Restaurant fermé. Service du mardi au samedi.</p>
      ) : (
        <>
          <nav
            aria-label="Services du jour"
            className="mb-4 flex flex-wrap gap-x-7"
          >
            {services.map(({ id, name, total }) => (
              <a
                key={id}
                href={`#${id}`}
                className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 hover:text-primary"
              >
                {name} : {total} couvert{total === 1 ? "" : "s"}
              </a>
            ))}
          </nav>
          <fieldset
            disabled={busy}
            className="grid min-w-0 gap-8 md:grid-cols-2 lg:gap-12"
            aria-busy={busy}
          >
            {services.map(({ id, name, times, rows }) => (
              <section
                className="service min-w-0"
                key={id}
                aria-labelledby={id}
              >
                <h3
                  id={id}
                  tabIndex={-1}
                  className="scroll-mt-4 bg-neutral-100 px-3 py-2 text-lg font-bold"
                >
                  {name}
                </h3>
                {times.map((s) => (
                  <SlotCard
                    key={s.id}
                    date={date}
                    today={today}
                    time={s.time}
                    capacity={s.capacity}
                    reservations={rows.filter((r) => r.time === s.time)}
                    onStatusChange={change}
                  />
                ))}
              </section>
            ))}
          </fieldset>
        </>
      )}
      <Team />
    </>
  );
}
