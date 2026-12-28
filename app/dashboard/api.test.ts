import { expect, it } from "vitest";
import { remaining, shift, weekday, type Reservation } from "./api";

const slot = { id: 1, weekday: 2, time: "12:00", capacity: 10 };
function row(status: Reservation["status"], time = slot.time): Reservation {
  return {
    id: 1,
    status,
    time,
    partySize: 2,
    date: "2026-12-29",
    name: "Lina",
    phone: "0199001234",
    email: null,
    note: null,
  };
}
it("counts only uncancelled covers at the selected time", () => {
  expect(
    remaining(slot, [
      row("confirmed"),
      row("arrived"),
      row("no_show"),
      row("cancelled"),
      row("confirmed", "12:30"),
    ]),
  ).toBe(4);
});
it("offers no seats after a capacity reduction or closure", () => {
  expect(remaining({ ...slot, capacity: 1 }, [row("confirmed")])).toBe(0);
  expect(remaining({ ...slot, capacity: 0 }, [])).toBe(0);
});
it("keeps calendar dates across clock changes and year boundaries", () => {
  expect(shift("2026-03-28", 2)).toBe("2026-03-30");
  expect(shift("2027-01-01", -1)).toBe("2026-12-31");
  expect(weekday("2026-12-29")).toBe(2);
});
