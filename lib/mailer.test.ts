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
  vi.stubEnv("APP_URL", "https://chez.example/");
  vi.stubEnv("SMTP_HOST", "smtp.example");
  vi.stubEnv("SMTP_USER", "user");
  vi.stubEnv("SMTP_PASS", "password");
  vi.stubEnv("SMTP_PORT", "587");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});
test("logs the link without SMTP and omits private fields", async () => {
  vi.stubEnv("SMTP_HOST", "");
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  expect(await sendReservationEmail(details, "secret")).toBe(false);
  expect(log).toHaveBeenCalledWith(
    expect.stringContaining("https://chez.example/reservation/secret"),
  );
  expect(log.mock.calls.flat().join("")).not.toMatch(/Privé|Secret|lina@/);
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
