import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Status } from "../lib/reservation-input";
import SlotCard from "./SlotCard";

function render(statuses: Status[], date = "2026-12-29") {
  const reservations = statuses.map((status, id) => ({
    id,
    status,
    name: "Lina",
    phone: "01 99 00 12 34",
    partySize: 2,
    note: "En terrasse",
  }));
  return renderToStaticMarkup(
    <SlotCard
      date={date}
      today="2026-12-29"
      time="20:00"
      capacity={10}
      reservations={reservations}
      onStatusChange={() => {}}
    />,
  );
}

it("shows slot and guest details with today's actions", () => {
  const html = render(["confirmed"]);
  for (const text of [
    "20:00",
    "Lina",
    "2 couverts",
    "tel:0199001234",
    "En terrasse",
    "Confirmée",
    ">Arrivé<",
    ">Absent<",
    ">Annuler<",
  ])
    expect(html).toContain(text);
});

it("only offers cancellation for a future booking", () => {
  const html = render(["confirmed"], "2026-12-30");
  expect(html).toContain(">Annuler<");
  expect(html.match(/<button/g)).toHaveLength(1);
});

it("counts arrivals and no-shows and allows corrections", () => {
  const html = render(["arrived", "no_show", "cancelled"]);
  expect(html).toContain("4 sur 10");
  expect(html.match(/Remettre en confirmée/g)).toHaveLength(2);
  expect(html).toContain("Annulée");
  expect(html.match(/<button/g)).toHaveLength(2);
});

it("shows an empty slot", () => {
  const html = render([]);
  expect(html).toContain("0 sur 10");
  expect(html).toContain("Aucune réservation");
});
