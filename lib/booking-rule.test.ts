import { describe, expect, test } from "vitest";
import { canBook, type Occupancy } from "./booking-rule";

describe("canBook", () => {
  test("accepts a single guest in an empty slot", () => {
    expect(canBook(10, [], 1)).toBe(true);
  });

  test("rejects bookings when the slot is closed", () => {
    expect(canBook(0, [], 1)).toBe(false);
  });

  test("counts confirmed, arrived and no-show guests but releases cancelled seats", () => {
    const reservations: Occupancy[] = [
      { status: "confirmed", partySize: 3 },
      { status: "cancelled", partySize: 4 },
      { status: "arrived", partySize: 2 },
      { status: "no_show", partySize: 1 },
    ];

    expect(canBook(10, reservations, 4)).toBe(true);
    expect(canBook(10, reservations, 5)).toBe(false);
  });

  test("rejects the eleventh guest in a fully booked ten-seat slot", () => {
    expect(canBook(10, [{ status: "confirmed", partySize: 10 }], 1)).toBe(
      false,
    );
  });

  test("rejects new bookings after capacity drops below occupancy", () => {
    expect(canBook(5, [{ status: "confirmed", partySize: 7 }], 1)).toBe(false);
  });

  test("allows larger phone parties only up to the remaining capacity", () => {
    const reservations: Occupancy[] = [{ status: "confirmed", partySize: 1 }];
    expect(canBook(10, reservations, 9)).toBe(true);
    expect(canBook(10, reservations, 10)).toBe(false);
  });

  test("supports the maximum slot capacity", () => {
    expect(canBook(1000, [], 1000)).toBe(true);
    expect(canBook(1000, [], 1001)).toBe(false);
  });

  test.each([0, -1, 1.5, NaN, Infinity])(
    "rejects invalid party size %s",
    (size) => {
      expect(canBook(10, [], size)).toBe(false);
    },
  );
});
