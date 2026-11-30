/** Web kill switch lives in a cookie so it survives Vercel cold starts. */

export function cookieFrozen(req) {
  const raw = req.headers.cookie || "";
  return /(?:^|;\s*)leash_frozen=1(?:;|$)/.test(raw);
}

export function setFrozenCookie(res, frozen) {
  const value = frozen
    ? "leash_frozen=1; Path=/; Max-Age=86400; SameSite=Lax"
    : "leash_frozen=; Path=/; Max-Age=0; SameSite=Lax";
  res.setHeader("Set-Cookie", value);
}
