import Link from "next/link";
import "../home.css";

export const metadata = { title: "Réserver une table — Chez Lina" };

export default function BookingPage() {
  return (
    <main className="lina bookingPage">
      <Link href="/">← Chez Lina</Link>
      <h1>Réserver une table</h1>
      <p>Pour le moment, les réservations se font par téléphone.</p>
      <a className="book" href="tel:+33199001234">
        Appeler le 01 99 00 12 34
      </a>
    </main>
  );
}
