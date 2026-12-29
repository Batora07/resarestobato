import nodemailer from "nodemailer";
import type { Booking } from "./reservation-input";

type Details = Pick<Booking, "date" | "time" | "partySize" | "email">;

function reservationLink(token: string) {
  const base =
    process.env.APP_URL ||
    (process.env.NODE_ENV === "production" ? null : "http://localhost:3000");
  if (!base) throw new Error("APP_URL est obligatoire.");
  const url = new URL("/reservation/" + token, base);
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("APP_URL invalide.");
  return url.href;
}

export async function sendReservationEmail(
  details: Details,
  token?: string,
): Promise<boolean> {
  const { email, date, time, partySize } = details;
  if (!email) return false;
  let stage = "préparation";
  try {
    const day = new Date(date).toLocaleDateString("fr-FR", {
      dateStyle: "full",
      timeZone: "UTC",
    });
    const when = day + " à " + time;
    const subject = token
      ? "[Chez Lina] Votre table du " + when
      : "[Chez Lina] Votre réservation est annulée";
    const summary =
      "Votre table du " +
      when +
      " pour " +
      partySize +
      (partySize === 1 ? " personne" : " personnes");
    stage = "APP_URL";
    const text = token
      ? summary +
        " est confirmée.\n\nPour consulter ou annuler votre réservation, ouvrez ce lien :\n" +
        reservationLink(token)
      : summary + " a bien été annulée.";
    const {
      SMTP_HOST: host,
      SMTP_PORT,
      SMTP_USER: user,
      SMTP_PASS: pass,
      SMTP_FROM,
    } = process.env;
    const key = process.env.RESEND_API_KEY?.trim();
    if (key) {
      if (!SMTP_FROM?.trim()) {
        console.error("Envoi Resend impossible, SMTP_FROM manquant.");
        return false;
      }
      stage = "Resend HTTPS";
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from: SMTP_FROM, to: [email], subject, text }),
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        console.error("Envoi Resend refusé, HTTP", response.status);
        return false;
      }
      return true;
    }
    stage = "configuration SMTP";
    if (!host) {
      console.info("Envoi impossible, serveur SMTP non configuré.");
      return false;
    }
    if (Boolean(user) !== Boolean(pass))
      throw new Error("Identifiants SMTP incomplets.");
    const port = Number(SMTP_PORT || 587);
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: Boolean(user),
      auth: user && pass ? { user, pass } : undefined,
    });
    stage = "SMTP";
    await transport.sendMail({
      from: SMTP_FROM || "Chez Lina <reservation@chez-lina.example>",
      to: { name: "", address: email },
      subject,
      text,
      signal: AbortSignal.timeout(5000),
    });
    return true;
  } catch (error) {
    const code = error instanceof Error && "code" in error ? error.code : null;
    const reason =
      typeof code === "string" &&
      [
        "EAUTH",
        "ETIMEDOUT",
        "ECONNECTION",
        "EDNS",
        "ESOCKET",
        "ETLS",
        "EENVELOPE",
        "EMESSAGE",
      ].includes(code)
        ? code
        : error instanceof Error && error.name === "TimeoutError"
          ? "délai dépassé"
          : "échec";
    console.error("Envoi impossible", stage, reason);
    return false;
  }
}
