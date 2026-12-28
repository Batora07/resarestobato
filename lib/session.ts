import { createHmac, timingSafeEqual } from "node:crypto";

export function sessionUserId(token: string | undefined) {
  if (!token || !/^[1-9]\d{0,9}\.\d{10}\.[\w-]{43}$/.test(token)) return null;
  const [id, issued, signature] = token.split(".");
  const age = Math.floor(Date.now() / 1000) - Number(issued);
  if (age < 0 || age >= sessionLifetime || Number(id) > 2147483647) return null;
  const expected = sign(id + "." + issued);
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    ? Number(id)
    : null;
}

export const sessionLifetime = 30 * 86400;
function sign(payload: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("Configuration de session invalide.");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}
export function issueSession(id: number) {
  const payload = id + "." + Math.floor(Date.now() / 1000);
  return payload + "." + sign(payload);
}
