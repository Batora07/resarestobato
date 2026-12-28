import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { createRequire } from "node:module";

const date = "2026-12-29";
const base = "http://127.0.0.1:3219";
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const app = spawn(
  process.execPath,
  [next, "dev", "--hostname", "127.0.0.1", "--port", "3219"],
  {
    env: { ...process.env, SESSION_SECRET: randomBytes(32).toString("hex") },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
const stopped = once(app, "exit");
let cookie = "";
async function api(path, body) {
  const res = await fetch(base + "/api/" + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(60000),
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(body),
  });
  if (!res.ok)
    throw new Error(
      path + " " + res.status + " " + (await res.text()).slice(0, 200),
    );
  if (path === "auth") {
    cookie = res.headers.get("set-cookie")?.split(";")[0];
    if (!cookie) throw new Error("Session absente");
    console.log("Connexion réussie", res.status);
    return;
  }
  return res.json();
}
try {
  let ready = false;
  app.stdout.on("data", (chunk) => {
    if (/Ready in/i.test(chunk.toString())) ready = true;
  });
  for (let i = 0; i < 600 && !ready && app.exitCode === null; i++)
    await delay(100);
  if (!ready || app.exitCode !== null) throw new Error("Démarrage impossible");
  await api("auth", { email: "demo@example.com", password: "demo1234" });
  const { slots } = await api("slots");
  const path = "reservations?date=" + date;
  const before = (await api(path)).reservations;
  const active = before.filter((r) => r.status !== "cancelled");
  console.log(date);
  console.table(
    slots
      .filter((s) => s.weekday === 2)
      .map((s) => ({
        heure: s.time,
        capacité: s.capacity,
        réservés: active
          .filter((r) => r.time === s.time)
          .reduce((n, r) => n + r.partySize, 0),
      })),
  );
  const table = {
    date,
    time: "12:30",
    partySize: 2,
    name: "Test API",
    phone: "0199001299",
  };
  if (
    !active.some(
      (r) =>
        r.name === table.name &&
        r.time === table.time &&
        r.phone === table.phone,
    )
  ) {
    if (
      before.length !== 6 ||
      active
        .filter((r) => r.time === table.time)
        .reduce((n, r) => n + r.partySize, 0) !== 10
    )
      throw new Error("Jeu de départ inattendu, réservation ignorée.");
    const { reservation } = await api("reservations", table);
    console.log("Réservation créée", reservation.id, reservation.status);
  }
  const { reservations } = await api(path);
  console.table(
    reservations.map(({ time, name, partySize, status }) => ({
      time,
      name,
      partySize,
      status,
    })),
  );
} finally {
  if (app.exitCode === null) app.kill("SIGTERM");
  await stopped;
  console.log("Serveur arrêté.");
}
