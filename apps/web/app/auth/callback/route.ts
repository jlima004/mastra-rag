import { auth, redirectLogin } from "../../server";
import { googleEmail } from "../../auth";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  let location = "/?error=login";
  if (code && !params.has("error")) {
    try {
      const client = await auth();
      const { data, error } = await client.exchangeCodeForSession(code);
      if (!error && googleEmail(data.user)) location = "/";
      else if (data.session) await client.signOut({ scope: "local" });
    } catch {}
  }
  return redirectLogin(location);
}
