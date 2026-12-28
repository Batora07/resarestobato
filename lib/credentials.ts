export function parseCredentials(value: unknown, mode: "login" | "create") {
  if (
    !value ||
    typeof value !== "object" ||
    !("email" in value) ||
    !("password" in value) ||
    Object.keys(value).length !== 2
  )
    return null;
  if (typeof value.email !== "string" || typeof value.password !== "string")
    return null;
  const email = value.email.trim().toLowerCase();
  const length = Array.from(value.password).length;
  if (
    length < (mode === "create" ? 12 : 1) ||
    length > 128 ||
    email.includes("\0") ||
    email.length > 254 ||
    !/^([^\s@.]+\.)*[^\s@.]+@([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(
      email,
    )
  )
    return null;
  return { email, password: value.password };
}
