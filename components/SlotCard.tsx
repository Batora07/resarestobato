"use client";

import {
  allowedFrom,
  type Booking,
  type Status,
} from "../lib/reservation-input";
import CapacityGauge from "./CapacityGauge";

type SlotReservation = Pick<
  Booking,
  "name" | "phone" | "partySize" | "note"
> & {
  id: number;
  status: Status;
};

type SlotCardProps = {
  time: string;
  date: string;
  today: string;
  capacity: number;
  reservations: readonly SlotReservation[];
  onStatusChange: (id: number, status: Status) => void;
};

const labels: Record<Status, string> = {
  confirmed: "Confirmée",
  arrived: "Arrivé",
  no_show: "Absent",
  cancelled: "Annulée",
};

const actions: Record<Status, string> = {
  confirmed: "Remettre en confirmée",
  arrived: "Arrivé",
  no_show: "Absent",
  cancelled: "Annuler",
};

export default function SlotCard({
  time,
  date,
  today,
  capacity,
  reservations,
  onStatusChange,
}: SlotCardProps) {
  const reserved = reservations.reduce(
    (sum, r) => (r.status === "cancelled" ? sum : sum + r.partySize),
    0,
  );
  const targets = (Object.keys(actions) as Status[]).filter(
    (status) => date <= today || (status !== "arrived" && status !== "no_show"),
  );

  return (
    <section className="rounded-xl border border-foreground/15 p-4">
      <header className="flex items-center gap-5">
        <h3 className="text-xl font-semibold tabular-nums">
          <time dateTime={time}>{time}</time>
        </h3>
        <div className="flex-1">
          <CapacityGauge reserved={reserved} capacity={capacity} />
        </div>
      </header>
      {reservations.length === 0 ? (
        <p className="mt-4 text-sm">Aucune réservation</p>
      ) : (
        <ul className="mt-4 divide-y divide-foreground/10">
          {reservations.map((r) => {
            const available = targets.filter((status) =>
              allowedFrom(status).includes(r.status),
            );
            return (
              <li
                key={r.id}
                className="grid gap-2 py-3 last:pb-0 wrap-anywhere"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong>
                    {r.name} · {r.partySize}{" "}
                    {r.partySize === 1 ? "couvert" : "couverts"}
                  </strong>
                  <span className="text-sm">{labels[r.status]}</span>
                </div>
                <a
                  className="w-fit text-primary underline"
                  href={"tel:" + r.phone.replace(/[^+0-9]/g, "")}
                >
                  {r.phone}
                </a>
                {r.note && (
                  <p className="whitespace-pre-wrap text-sm">{r.note}</p>
                )}
                {available.length > 0 && (
                  <div
                    role="group"
                    aria-label={"Actions pour " + r.name}
                    className="flex flex-wrap gap-2"
                  >
                    {available.map((status) => (
                      <button
                        type="button"
                        key={status}
                        className="min-h-11 rounded-lg border border-current px-3 text-sm font-medium text-primary hover:bg-primary/5"
                        onClick={() => {
                          if (
                            status === "cancelled" &&
                            !window.confirm(
                              "Annuler la réservation de " +
                                r.name +
                                " à " +
                                time +
                                " ?",
                            )
                          )
                            return;
                          onStatusChange(r.id, status);
                        }}
                      >
                        {actions[status]}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
