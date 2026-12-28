export type Slot = {
  id: number;
  weekday: number;
  time: string;
  capacity: number;
};
type Query = (sql: string, params: number[]) => Promise<{ rows: Slot[] }>;
const fields = "id, weekday, to_char(time, 'HH24:MI') AS time, capacity";

export function slotRepository(query: Query) {
  return {
    async list() {
      const result = await query(
        `SELECT ${fields} FROM slots ORDER BY weekday, slots.time`,
        [],
      );
      return result.rows;
    },
    async setCapacity(id: number, capacity: number) {
      const result = await query(
        `UPDATE slots SET capacity = $2 WHERE id = $1 RETURNING ${fields}`,
        [id, capacity],
      );
      return result.rows[0] ?? null;
    },
  };
}
