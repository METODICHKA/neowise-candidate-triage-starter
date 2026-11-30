const TRIAGE_REQUEST_TIMEOUT_MS = 1000;

export async function postTriage(text: string): Promise<unknown> {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timeoutId = setTimeout(() => {
      resolve(null);
      controller.abort();
    }, TRIAGE_REQUEST_TIMEOUT_MS);
  });

  try {
    const request = fetch("/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    }).then((response) => response.ok ? response.json() : null);

    return await Promise.race([request, timeout]);
  } finally {
    clearTimeout(timeoutId);
  }
}
