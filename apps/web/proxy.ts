import { NextResponse, type NextRequest } from "next/server";
import { identity } from "./app/auth";

// Server Components cannot persist refreshed cookies. Verify the page request
// here and replace any caller-supplied identity before rendering.
export async function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete("x-lastro-email");
  const response = NextResponse.next();
  const email = await identity({
    getAll: () => request.cookies.getAll(),
    setAll(changes) {
      for (const { name, value, options } of changes)
        response.cookies.set(name, value, options);
    },
  });
  if (email) headers.set("x-lastro-email", encodeURIComponent(email));
  const page = NextResponse.next({ request: { headers } });
  for (const cookie of response.cookies.getAll()) page.cookies.set(cookie);
  page.headers.set("Cache-Control", "private, no-store");
  return page;
}
export const config = { matcher: "/" };
