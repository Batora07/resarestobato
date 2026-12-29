import Link from "next/link";
import { connection } from "next/server";
import { todayInParis, isBookableDate } from "../../lib/reservation-input";
import BookingForm from "./booking-form";
import "../home.css";
import "./booking.css";

export const metadata = { title: "Réserver une table — Chez Lina" };

export default async function BookingPage() {
  await connection();
  const today = todayInParis();
  const dates = Array.from({ length: 61 }, (_, i) =>
    new Date(Date.parse(today) + i * 86400000).toISOString().slice(0, 10),
  ).filter((date) => isBookableDate(date, today));
  return (
    <main className="lina bookingPage">
      <Link href="/">← Chez Lina</Link>
      <BookingForm dates={dates} />
    </main>
  );
}
