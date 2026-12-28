import { requireStaff } from "../../lib/staff";
import { todayInParis } from "../../lib/reservation-input";
import Service from "./service";
export const metadata = { title: "Service | Chez Lina" };
export default async function Dashboard() {
  await requireStaff();
  return <Service initialDay={todayInParis()} />;
}
