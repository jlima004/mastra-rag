import { authenticated, backend, failure, input } from "../../server";

// Only assistant text crosses the boundary. Keep traces, tool data and errors private.
async function* answer(body: NonNullable<Response["body"]>) {
  let pending = "",
    hasText = false,
    finished = false;
  try {
    const reader = body.pipeThrough(new TextDecoderStream()).getReader();
    while (true) {
      const { value: chunk, done } = await reader.read();
      if (done) break;
      const lines = (pending + chunk).split(/[\n\x1e]/);
      pending = lines.pop()!;
      for (const line of lines) {
        const data = line.trim().replace(/^data:\s*/, "");
        if (!data || data.startsWith(":") || data.startsWith("event:"))
          continue;
        if (data === "[DONE]") {
          finished = true;
          continue;
        }
        const event = JSON.parse(data);
        if (["error", "abort", "tripwire"].includes(event.type)) throw Error();
        if (event.type === "finish") {
          if (
            ["error", "length", "content-filter"].includes(
              event.payload?.stepResult?.reason ?? event.payload?.reason,
            )
          )
            throw Error();
          finished = true;
        }
        if (event.type === "text-delta") {
          const text = event.payload.text;
          if (typeof text !== "string") throw Error();
          if (text.trim()) hasText = true;
          yield JSON.stringify(text) + "\n";
        }
      }
    }
    if (finished && hasText && !pending.trim()) {
      yield "true\n";
      return;
    }
  } catch {
    /* Preserve previous deltas on interruption. */
  }
  yield "false\n";
}
export async function POST(req: Request) {
  if (!(await authenticated())) return failure(401);
  const data = await input(req);
  const question =
    typeof data?.question === "string" ? data.question.trim() : "";
  if (
    !question ||
    Object.keys(data).length !== 1 ||
    [...question].length > 1000 ||
    /[\u0000\uD800-\uDFFF]/u.test(question)
  )
    return failure(400);
  try {
    const res = await backend(req.signal, question);
    if (!res.ok || !res.body) return failure(502);
    const iterator = answer(res.body);
    const stream = new ReadableStream<string>({
      async pull(controller) {
        const item = await iterator.next();
        if (item.done) controller.close();
        else controller.enqueue(item.value);
      },
      async cancel() {
        await iterator.return(undefined);
      },
    });
    return new Response(stream.pipeThrough(new TextEncoderStream()), {
      headers: {
        "Content-Type": "application/x-ndjson",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return failure(502);
  }
}
