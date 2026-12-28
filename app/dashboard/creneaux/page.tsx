import { requireStaff } from "../../../lib/staff";
import Capacities from "./capacities";
export const metadata = { title: "Capacités des créneaux | Chez Lina" };
export default async function Slots() {
  await requireStaff();
  return <Capacities />;
}
