import { authenticated, backend, failure } from "../../server";
import { official } from "../../url";
export async function GET(req: Request) {
  if (!(await authenticated())) return failure(401);
  try {
    const res = await backend(req.signal);
    if (!res.ok) return failure(502);
    const { documents } = await res.json();
    const published = documents
      .filter(
        (d: { publicationStatus: string }) =>
          d.publicationStatus === "published",
      )
      .map((d: { title: string; officialSource?: string }) => {
        if (typeof d.title !== "string") throw Error();
        return { title: d.title, url: official(d.officialSource) };
      });
    return Response.json(published, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return failure(502);
  }
}
