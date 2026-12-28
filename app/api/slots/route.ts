import { getPool } from "../../../lib/db";
import { slotRepository } from "../../../lib/slots";
import { slotHandlers } from "./handlers";

const slots = slotRepository((sql, params) => getPool().query(sql, params));
export const { GET, PUT } = slotHandlers(slots);
