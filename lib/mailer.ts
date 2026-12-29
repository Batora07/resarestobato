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
    await transport.sendMail({
      from: SMTP_FROM || "Chez Lina <reservation@chez-lina.example>",
      to: { name: "", address: email },
      subject,
      text,
      signal: AbortSignal.timeout(5000),
    });
    return true;
  } catch {
    console.error(
      "Impossible d’envoyer l’e-mail de réservation. Vérifiez APP_URL et la configuration SMTP.",
    );
    return false;
  }
}
