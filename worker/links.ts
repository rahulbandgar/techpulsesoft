import type { Env } from "./env";

const LINK_LIFETIME_SECONDS = 7 * 24 * 60 * 60;
const encoder = new TextEncoder();

function importKey(env: Env, usage: "sign" | "verify") {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(env.LINK_SIGNING_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage],
  );
}

/** A download link for one resume that stops working after 7 days. */
export async function resumeLink(env: Env, siteUrl: string, file: string, now = Date.now()): Promise<string> {
  const expires = Math.floor(now / 1000) + LINK_LIFETIME_SECONDS;
  const mac = await crypto.subtle.sign("HMAC", await importKey(env, "sign"), encoder.encode(`${file}:${expires}`));
  const signature = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const url = new URL(`/api/resumes/${file}`, siteUrl);
  url.searchParams.set("expires", String(expires));
  url.searchParams.set("signature", signature);
  return url.toString();
}

export async function isValidLink(env: Env, file: string, params: URLSearchParams, now = Date.now()): Promise<boolean> {
  const expires = params.get("expires") ?? "";
  const signature = params.get("signature") ?? "";
  if (!/^\d{1,12}$/.test(expires) || !/^[0-9a-f]{64}$/.test(signature)) return false;
  if (Number(expires) * 1000 < now) return false;
  const bytes = Uint8Array.from(signature.match(/../g)!, (h) => parseInt(h, 16));
  return crypto.subtle.verify("HMAC", await importKey(env, "verify"), bytes, encoder.encode(`${file}:${expires}`));
}
