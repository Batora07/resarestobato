export type User = { id: number; email: string };
type Query = (
  sql: string,
  params: (string | number)[],
) => Promise<{ rows: User[] }>;

export function userRepository(query: Query) {
  return {
    async exists(id: number) {
      const result = await query("SELECT id FROM users WHERE id = $1", [id]);
      return result.rows.length > 0;
    },
    async list() {
      return (await query("SELECT id, email FROM users ORDER BY email", []))
        .rows;
    },
    async create(email: string, passwordHash: string) {
      const result = await query(
        "INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING RETURNING id, email",
        [email, passwordHash],
      );
      return result.rows[0] ?? null;
    },
  };
}
