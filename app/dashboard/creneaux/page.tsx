import { requireStaff } from "../../../lib/staff";
import { Logout } from "../logout";
export default async function Slots() {
  await requireStaff();
  return (
    <main className="mx-auto grid max-w-3xl gap-6 p-8">
      <h1 className="text-3xl font-bold">Capacités des créneaux</h1>
      <a className="text-primary underline" href="/dashboard">
        Retour au tableau de bord
      </a>
      <Logout />
    </main>
  );
}
