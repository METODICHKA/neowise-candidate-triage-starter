import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { classify } from "./mock-ai.js";
import { getTriageTopic, hasDraft, type TriageResult } from "./src/entities/triage/index.js";

export type TriageResponse = TriageResult | { status: "invalid_input" | "server_error" };

const client = new URL("../client/", import.meta.url);
const html = await readFile(new URL("index.html", client));
const assets = new Map<string, { contentType: string; body: Buffer }>();

for (const name of await readdir(new URL("assets/", client))) {
  const extension = name.match(/\.(js|css)$/)?.[1];
  if (!extension) continue;

  const path = `assets/${name}`;
  const contentType = extension === "js" ? "text/javascript" : "text/css";
  assets.set(`/${path}`, { contentType, body: await readFile(new URL(path, client)) });
}

function json(response: ServerResponse, status: number, body: TriageResponse | { status: "not_found" }) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

async function handleTriage(request: IncomingMessage, response: ServerResponse) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk);

  let text: unknown;
  try {
    const input: { text?: unknown } | null = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    text = input?.text;
  } catch {
    return json(response, 400, { status: "invalid_input" });
  }
  if (typeof text !== "string" || !text.trim()) {
    return json(response, 400, { status: "invalid_input" });
  }

  let result: { topic?: unknown; draft?: unknown } | null;
  try {
    const output = await classify(text, { signal: AbortSignal.timeout(300) });
    result = JSON.parse(output);
  } catch {
    return json(response, 200, { status: "manual_review", topic: null, draft: null });
  }

  const topic = getTriageTopic(result?.topic);
  const draft = result?.draft;
  if (!topic || !hasDraft(draft)) {
    return json(response, 200, { status: "manual_review", topic: null, draft: null });
  }
  return json(response, 200, { status: "ready", topic, draft });
}

export const server = createServer(async (request, response) => {
  if (request.method === "GET" && request.url === "/") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(html);
    return;
  }
  const asset = request.method === "GET" && request.url ? assets.get(request.url) : undefined;
  if (asset) {
    response.writeHead(200, { "Content-Type": `${asset.contentType}; charset=utf-8` });
    response.end(asset.body);
    return;
  }
  if (request.method !== "POST" || request.url !== "/api/triage") {
    return json(response, 404, { status: "not_found" });
  }
  try {
    await handleTriage(request, response);
  } catch {
    json(response, 500, { status: "server_error" });
  }
}).listen(Number(process.env.PORT || 3000), "127.0.0.1", () => {
  const address = server.address();
  if (address && typeof address !== "string") {
    console.log(`Сервер запущен: http://${address.address}:${address.port}`);
  }
});
