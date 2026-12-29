import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { getPool } from "../lib/db";
import { createFirstUser } from "./first-user";

const messages = {
  invalid:
    "Adresse invalide ou mot de passe hors limite (12 à 128 caractères).",
  mismatch: "Les mots de passe diffèrent.",
  exists:
    "Un compte existe déjà. Ajoutez vos collègues depuis le tableau de bord.",
  created: "Premier compte du personnel créé.",
};

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error();
  const url = new URL(process.env.DATABASE_URL ?? "");
  console.log("Base cible :", url.hostname, url.pathname);
  let hidden = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) process.stdout.write(chunk);
      done();
    },
  });
  const rl = createInterface({
    input: process.stdin,
    output,
    terminal: true,
    historySize: 0,
  });
  rl.on("SIGINT", () => rl.close());
  try {
    const email = await rl.question("Adresse e-mail : ");
    hidden = true;
    process.stdout.write(
      "Mot de passe (12 à 128 caractères, saisie masquée) : ",
    );
    const password = await rl.question("");
    process.stdout.write("\nConfirmez le mot de passe : ");
    const confirmation = await rl.question("");
    process.stdout.write("\n");
    rl.close();
    const status = await createFirstUser(email, password, confirmation);
    console.log(messages[status]);
    if (status !== "created") process.exitCode = 1;
  } finally {
    rl.close();
    await getPool().end();
  }
}
main().catch(() => {
  console.error(
    "Création impossible. Vérifiez le terminal, DATABASE_URL et les migrations.",
  );
  process.exitCode = 1;
});
