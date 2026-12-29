import Link from "next/link";
import Reservation from "./reservation";
import "../../home.css";
import "../../reserver/booking.css";

export const metadata = {
  title: "Votre réservation — Chez Lina",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <main className="lina bookingPage">
      <Link href="/">← Chez Lina</Link>
      <Reservation key={token} token={token} />
    </main>
  );
}
