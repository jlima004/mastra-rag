export function postOpenAI(endpoint: string, key: string, payload: object, signal: AbortSignal) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  // A buffered body allows Undici to replay on HTTP 421. Use a one-shot stream.
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
  const request: RequestInit & { duplex: 'half' } = {
    method: 'POST', redirect: 'error', signal, body, duplex: 'half',
    headers: {
      Authorization: `Bearer ${key}`, 'Content-Type': 'application/json',
      'Content-Length': String(bytes.byteLength),
    },
  };
  return fetch(endpoint, request);
}
