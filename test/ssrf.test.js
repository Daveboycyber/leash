import { test } from "node:test";
import assert from "node:assert/strict";
import { assertPublicUrl } from "../src/ssrf.js";

const blocked = [
  "http://127.0.0.1/",
  "http://localhost/",
  "http://169.254.169.254/latest/meta-data/",
  "http://10.0.0.1/",
  "http://192.168.1.1/",
  "file:///etc/passwd",
];

for (const url of blocked) {
  test(`blocks ${url}`, async () => {
    await assert.rejects(() => assertPublicUrl(url));
  });
}

test("allows example.com", async () => {
  const out = await assertPublicUrl("https://example.com/path");
  assert.match(out, /example\.com/);
});
