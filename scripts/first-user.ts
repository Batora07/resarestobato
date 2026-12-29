import { argon2id, hash } from "argon2";
import { parseCredentials } from "../lib/credentials";
import { getPool } from "../lib/db";
import { userRepository } from "../lib/users";

export async function createFirstUser(
  email: string,
  password: string,
  confirmation: string,
) {
  const credentials = parseCredentials({ email, password }, "create");
  if (!credentials) return "invalid";
  if (password !== confirmation) return "mismatch";
  const digest = await hash(password, { type: argon2id });
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    // Serialize the empty-table check with other inserts.
    await client.query("LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE");
    const users = userRepository((sql, params) => client.query(sql, params));
    if ((await users.list()).length) {
      await client.query("ROLLBACK");
      return "exists";
    }
    await users.create(credentials.email, digest);
    await client.query("COMMIT");
    return "created";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
