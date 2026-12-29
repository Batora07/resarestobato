import { afterEach, beforeEach, expect, test, vi } from "vitest";
import nodemailer from "nodemailer";
import { sendReservationEmail } from "./mailer";

const sendMail = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({
  default: { createTransport: vi.fn(() => ({ sendMail })) },
}));
const details = {
  email: "lina@example.com",
  date: "2026-03-31",
  time: "20:00",
  partySize: 2,
  name: "Secret",
  note: "Privé",
};
beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubGlobal("fetch", vi.fn());
  vi.stubEnv("APP_URL", "https://chez.example/");
  vi.stubEnv("SMTP_HOST", "smtp.example");
  vi.stubEnv("SMTP_USER", "user");
  vi.stubEnv("SMTP_PASS", "password");
  vi.stubEnv("SMTP_PORT", "587");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});
test("never logs cancellation links or booking details without SMTP", async () => {
  vi.stubEnv("SMTP_HOST", "");
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  expect(await sendReservationEmail(details, "secret")).toBe(false);
  expect(log.mock.calls).toEqual([
    ["Envoi impossible, serveur SMTP non configuré."],
  ]);
  expect(sendMail).not.toHaveBeenCalled();
});
test("uses TLS with credentials and sends text only", async () => {
  expect(await sendReservationEmail(details, "token")).toBe(true);
  expect(nodemailer.createTransport).toHaveBeenCalledWith(
    expect.objectContaining({ requireTLS: true, port: 587 }),
  );
  expect(sendMail.mock.calls[0][0]).toMatchObject({
    subject: "[Chez Lina] Votre table du mardi 31 mars 2026 à 20:00",
    text: expect.stringContaining("/reservation/token"),
    signal: expect.any(AbortSignal),
  });
  expect(sendMail.mock.calls[0][0]).not.toHaveProperty("html");
  await sendReservationEmail(details);
  expect(sendMail.mock.calls[1][0].subject).toBe(
    "[Chez Lina] Votre réservation est annulée",
  );
  expect(sendMail.mock.calls[1][0].text).not.toContain("/reservation/");
});
test("reports failure without throwing or sending to a missing address", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await sendReservationEmail({ ...details, email: null })).toBe(false);
  sendMail.mockRejectedValueOnce(new Error());
  expect(await sendReservationEmail(details, "token")).toBe(false);
  expect(sendMail).toHaveBeenCalledTimes(1);
});
test("uses Resend HTTPS for confirmations and cancellations", async () => {
  vi.stubEnv("RESEND_API_KEY", "test-key");
  vi.stubEnv("SMTP_FROM", "onboarding@resend.dev");
  vi.mocked(fetch).mockResolvedValue(new Response("{}"));
  expect(await sendReservationEmail(details, "token")).toBe(true);
  expect(await sendReservationEmail(details)).toBe(true);
  const [[url, options], [, cancel]] = vi.mocked(fetch).mock.calls;
  expect(url).toBe("https://api.resend.com/emails");
  expect(options).toMatchObject({
    method: "POST",
    headers: { Authorization: "Bearer test-key" },
    signal: expect.any(AbortSignal),
  });
  expect(JSON.parse(String(options?.body))).toMatchObject({
    from: "onboarding@resend.dev",
    to: [details.email],
    text: expect.stringContaining("/reservation/token"),
  });
  expect(cancel?.body).not.toContain("/reservation/");
  expect(sendMail).not.toHaveBeenCalled();
});
test("logs only the HTTP status and never retries over SMTP", async () => {
  vi.stubEnv("RESEND_API_KEY", "test-key");
  vi.stubEnv("SMTP_FROM", "onboarding@resend.dev");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(fetch).mockResolvedValue(
    new Response(details.email, { status: 403 }),
  );
  expect(await sendReservationEmail(details, "secret")).toBe(false);
  expect(log.mock.calls).toEqual([["Envoi Resend refusé, HTTP", 403]]);
  expect(sendMail).not.toHaveBeenCalled();
});
test("distinguishes an invalid link from an SMTP authentication failure", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("APP_URL", "bad");
  expect(await sendReservationEmail(details, "secret")).toBe(false);
  sendMail.mockRejectedValueOnce(
    Object.assign(new Error(details.email), { code: "EAUTH" }),
  );
  expect(await sendReservationEmail(details)).toBe(false);
  expect(log.mock.calls).toEqual([
    ["Envoi impossible", "APP_URL", "échec"],
    ["Envoi impossible", "SMTP", "EAUTH"],
  ]);
});
