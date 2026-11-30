import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOST_SUFFIXES = [".internal", ".flycast", ".local", ".localhost"];

function isPrivateIp(ip) {
  if (net.isIP(ip) === 0) return true;
  if (ip === "127.0.0.1" || ip === "::1" || ip === "0.0.0.0") return true;
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("192.168.")) return true;
  if (ip.startsWith("169.254.")) return true; // link-local + cloud metadata
  const m = ip.match(/^172\.(\d+)\./);
  if (m) {
    const n = Number(m[1]);
    if (n >= 16 && n <= 31) return true;
  }
  if (ip.toLowerCase().startsWith("fc") || ip.toLowerCase().startsWith("fd")) return true;
  return false;
}

/** Reject private, loopback, metadata, and internal hosts before any fetch. */
export async function assertPublicUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("invalid URL");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error(`blocked scheme: ${u.protocol}`);
  }
  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host === "metadata.google.internal") {
    throw new Error(`blocked host: ${host}`);
  }
  for (const s of BLOCKED_HOST_SUFFIXES) {
    if (host.endsWith(s)) throw new Error(`blocked host suffix: ${s}`);
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error(`blocked IP: ${host}`);
    return u.toString();
  }
  const records = await dns.lookup(host, { all: true });
  for (const r of records) {
    if (isPrivateIp(r.address)) throw new Error(`blocked resolved IP: ${r.address} for ${host}`);
  }
  return u.toString();
}
