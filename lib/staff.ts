import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionUserId } from "./session";
import { getPool } from "./db";
import { userRepository } from "./users";

export const users = userRepository((sql, params) =>
  getPool().query(sql, params),
);
export async function staffId(token: string | undefined) {
  const id = sessionUserId(token);
  return id && (await users.exists(id)) ? id : null;
}
export async function requireStaff() {
  const id = await staffId((await cookies()).get("session")?.value);
  if (!id) redirect("/login");
  return id;
}

export function staffOnly(
  handler: (request: NextRequest, id: number) => Response | Promise<Response>,
) {
  return async (request: NextRequest) => {
    try {
      const id = await staffId(request.cookies.get("session")?.value);
      if (!id)
        return Response.json({ error: "Connexion requise." }, { status: 401 });
      return await handler(request, id);
    } catch {
      return Response.json(
        { error: "Erreur interne du serveur." },
        { status: 500 },
      );
    }
  };
}
