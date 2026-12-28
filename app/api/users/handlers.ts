import { parseCredentials } from "../../../lib/credentials";
import type { userRepository } from "../../../lib/users";

function error(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export function usersHandler(
  repo: ReturnType<typeof userRepository>,
  session: (request: Request) => number | null,
  hash: (password: string) => Promise<string>,
) {
  return async function handle(request: Request) {
    if (new URL(request.url).search)
      return error(400, "Paramètres inattendus.");
    let credentials;
    if (request.method === "POST") {
      if (
        request.headers
          .get("content-type")
          ?.split(";")[0]
          .trim()
          .toLowerCase() !== "application/json"
      )
        return error(400, "Corps JSON requis.");
      credentials = parseCredentials(
        await request.json().catch(() => null),
        "create",
      );
      if (!credentials)
        return error(400, "Adresse e-mail ou mot de passe invalide.");
    }
    try {
      const id = session(request);
      if (!id || !(await repo.exists(id)))
        return error(401, "Connexion requise.");
      if (!credentials)
        return Response.json(
          { users: await repo.list() },
          { headers: { "Cache-Control": "no-store" } },
        );
      const user = await repo.create(
        credentials.email,
        await hash(credentials.password),
      );
      return user
        ? Response.json({ user }, { status: 201 })
        : error(409, "Cette adresse e-mail est déjà utilisée.");
    } catch {
      return error(500, "Erreur interne du serveur.");
    }
  };
}
