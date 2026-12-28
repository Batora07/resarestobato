import { NextRequest } from "next/server";
import { argon2id, hash } from "argon2";
import { users } from "../../../lib/staff";
import { sessionUserId } from "../../../lib/session";
import { usersHandler } from "./handlers";

function handle(request: NextRequest) {
  return usersHandler(
    users,
    () => sessionUserId(request.cookies.get("session")?.value),
    (password) => hash(password, { type: argon2id }),
  )(request);
}
export { handle as GET, handle as POST };
