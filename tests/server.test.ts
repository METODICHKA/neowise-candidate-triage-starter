import assert from "node:assert/strict";
import { once } from "node:events";
import { after, test } from "node:test";
import type { TriageResponse } from "../server.js";

process.env.PORT = "0";
const { server } = await import("../server.js");
if (!server.listening) await once(server, "listening");
after((_, done) => server.close(done));

const address = server.address();
assert.ok(address && typeof address !== "string");
const origin = `http://127.0.0.1:${address.port}`;

async function triage(body: string) {
  const reply = await fetch(`${origin}/api/triage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
  const data: TriageResponse = await reply.json();
  return { status: reply.status, body: data };
}

test("Page serves the React bundle and styles", async () => {
  const page = await fetch(origin);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /<div id="root"><\/div>/);

  const scriptPath = html.match(/<script[^>]+src="(\/assets\/[^" ]+\.js)"/)?.[1];
  assert.ok(scriptPath);
  const script = await fetch(`${origin}${scriptPath}`);
  assert.equal(script.status, 200);
  assert.match(script.headers.get("content-type") ?? "", /^text\/javascript\b/);
  assert.match(await script.text(), /Входящие заявки/);

  const stylePath = html.match(/<link[^>]+href="(\/assets\/[^" ]+\.css)"/)?.[1];
  assert.ok(stylePath);
  const stylesheet = await fetch(`${origin}${stylePath}`);
  assert.equal(stylesheet.status, 200);
  assert.match(stylesheet.headers.get("content-type") ?? "", /^text\/css\b/);
  assert.match(await stylesheet.text(), /\.min-h-screen\{/);
});

test("API returns a topic and a draft for a valid request", async () => {
  const reply = await triage(JSON.stringify({ text: "Когда будет доставка?" }));
  assert.equal(reply.status, 200);
  assert.equal(reply.body.status, "ready");
  assert.equal(reply.body.topic, "delivery");
  assert.ok(reply.body.draft.trim());
});

for (const body of ["", "{", "null", "{}", '{"text":null}', '{"text":42}', '{"text":""}', '{"text":"  \\n"}']) {
  test(`API rejects invalid input ${JSON.stringify(body)}`, async () => {
    assert.deepEqual(await triage(body), { status: 400, body: { status: "invalid_input" } });
  });
}

test("API gives the model exactly 300 ms before returning manual review", async (t) => {
  const timeout = t.mock.method(AbortSignal, "timeout");
  const reply = await triage(JSON.stringify({ text: "[timeout]" }));

  assert.deepEqual(reply, {
    status: 200,
    body: { status: "manual_review", topic: null, draft: null },
  });
  assert.deepEqual(timeout.mock.calls.map((call) => call.arguments), [[300]]);
});

for (const text of ["[error]", "[bad-json]", "[bad-topic]", "[empty-draft]"]) {
  test(`API requires manual review for ${text}`, async () => {
    const reply = await triage(JSON.stringify({ text }));
    assert.deepEqual(reply, {
      status: 200,
      body: { status: "manual_review", topic: null, draft: null },
    });
  });
}
