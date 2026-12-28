export type Status = "confirmed" | "cancelled" | "arrived" | "no_show";
export function todayInParis() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(
    new Date(),
  );
}
export function validDate(date: unknown): date is string {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    date.startsWith("0000")
  )
    return false;
  const day = new Date(date);
  return (
    Number.isFinite(day.valueOf()) && day.toISOString().slice(0, 10) === date
  );
}
export function isBookableDate(date: unknown, today: string): date is string {
  return (
    validDate(date) &&
    date >= today &&
    Date.parse(date) - Date.parse(today) <= 60 * 86400000 &&
    new Date(date).getUTCDay() >= 2
  );
}
function text(value: unknown) {
  return typeof value === "string" && !value.includes("\0")
    ? value.trim()
    : null;
}
export function parseBooking(body: Record<string, unknown>, today: string) {
  if (
    Object.keys(body).some(
      (k) =>
        ![
          "date",
          "time",
          "partySize",
          "name",
          "phone",
          "email",
          "note",
        ].includes(k),
    )
  )
    return null;
  const { date, time, partySize } = body;
  if (!isBookableDate(date, today)) return null;
  if (
    typeof time !== "string" ||
    !/^(12:[03]0|13:[03]0|19:30|20:[03]0|21:00)$/.test(time)
  )
    return null;
  if (
    typeof partySize !== "number" ||
    !Number.isInteger(partySize) ||
    partySize < 1 ||
    partySize > 2147483647
  )
    return null;
  const name = text(body.name),
    phone = text(body.phone),
    email = text(body.email ?? "")?.toLowerCase(),
    note = text(body.note ?? "");
  if (
    !name ||
    [...name].length > 100 ||
    !phone ||
    phone.length < 6 ||
    phone.length > 30 ||
    !/^\+?[0-9 ().-]+$/.test(phone) ||
    !/[0-9]/.test(phone)
  )
    return null;
  if (
    email === undefined ||
    email.length > 254 ||
    (email && !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) ||
    note === null ||
    [...note].length > 500
  )
    return null;
  return {
    date,
    time,
    partySize,
    name,
    phone,
    email: email || null,
    note: note || null,
  };
}
export type Booking = NonNullable<ReturnType<typeof parseBooking>>;
export function parseStatus(body: Record<string, unknown>) {
  const status = body.status;
  if (Object.keys(body).length !== 1) return null;
  return status === "confirmed" ||
    status === "cancelled" ||
    status === "arrived" ||
    status === "no_show"
    ? status
    : null;
}
export function allowedFrom(status: Status): Status[] {
  return status === "confirmed" ? ["arrived", "no_show"] : ["confirmed"];
}
