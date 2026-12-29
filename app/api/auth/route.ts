import { verify } from "argon2";
import { NextResponse } from "next/server";
import { parseCredentials } from "../../../lib/credentials";
import { getPool } from "../../../lib/db";
import { issueSession, sessionLifetime } from "../../../lib/session";
import { staffOnly } from "../../../lib/staff";

import { createLoginLimiter } from "../../../lib/login-limit";

const beginLogin = createLoginLimiter();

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
  const ip =
    request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    "local";
  const finish = beginLogin(ip, input.email);
  if (typeof finish === "number") {
    console.warn("Connexion refusée : limite de tentatives atteinte.");
    return Response.json(
      {
        error:
          "Trop de tentatives. Réessayez dans " +
          finish +
          (finish === 1 ? " seconde." : " secondes."),
      },
      {
        status: 429,
        headers: { "Retry-After": String(finish), "Cache-Control": "no-store" },
      },
    );
  }
  let outcome: "success" | "failure" | "error" = "error";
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
    if (!account || !valid) {
      outcome = "failure";
      console.warn("Échec de connexion : identifiants incorrects.");
      return Response.json(
        { error: "Adresse e-mail ou mot de passe incorrect." },
        { status: 401 },
      );
    }
    const response = sessionResponse(issueSession(account.id));
    outcome = "success";
    return response;
  } catch {
    console.error("Échec technique de connexion.");
    return Response.json({ error: "Connexion indisponible." }, { status: 500 });
  } finally {
    finish(outcome);
  }
}
export const DELETE = staffOnly(() => sessionResponse(""));
