import { verify } from "argon2";
import { NextResponse } from "next/server";
import { parseCredentials } from "../../../lib/credentials";
import { getPool } from "../../../lib/db";
import { issueSession, sessionLifetime } from "../../../lib/session";
import { staffOnly } from "../../../lib/staff";

// Keep the password verification cost for unknown addresses.
const dummyHash =
  "$argon2id$v=19$m=65536,t=3,p=4$9BbSmJGVhuRbFDzNl1JNvg$uKuhy4o7inVPwb1rfqz/4Geh0NORPq/dMuH2YH82+O4";
function sessionResponse(token: string) {
  const response = new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
  response.cookies.set("session", token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: token ? sessionLifetime : 0,
  });
  return response;
}
export async function POST(request: Request) {
  const json =
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ===
    "application/json";
  const input =
    json && parseCredentials(await request.json().catch(() => null), "login");
  if (!input || new URL(request.url).search)
    return Response.json(
      { error: "Adresse e-mail ou mot de passe invalide." },
      { status: 400 },
    );
  try {
    const {
      rows: [account],
    } = await getPool().query<{ id: number; password_hash: string }>(
      "SELECT id, password_hash FROM users WHERE email = $1",
      [input.email],
    );
    const valid = await verify(
      account?.password_hash ?? dummyHash,
      input.password,
    );
    if (!account || !valid)
      return Response.json(
        { error: "Adresse e-mail ou mot de passe incorrect." },
        { status: 401 },
      );
    return sessionResponse(issueSession(account.id));
  } catch {
    return Response.json({ error: "Connexion indisponible." }, { status: 500 });
  }
}
export const DELETE = staffOnly(() => sessionResponse(""));
