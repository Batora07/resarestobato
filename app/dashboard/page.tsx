import { requireStaff } from "../../lib/staff";
import { Logout } from "./logout";
export default async function Dashboard() {
  await requireStaff();
  return (
    <main className="mx-auto grid max-w-3xl gap-6 p-8">
      <h1 className="text-3xl font-bold">Espace du personnel</h1>
      <a className="text-primary underline" href="/dashboard/creneaux">
        Capacités des créneaux
      </a>
      <Logout />
    </main>
  );
}
