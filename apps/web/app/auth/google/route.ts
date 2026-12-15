import { auth, redirectLogin } from "../../server";
import { site } from "../../auth";

export async function GET() {
  try {
    const client = await auth();
    const { data, error } = await client.signInWithOAuth({
      provider: "google",
      options: { redirectTo: site() + "/auth/callback" },
    });
    if (!error && data.url) return redirectLogin(data.url);
  } catch {
    // Do not expose provider details.
  }
  return redirectLogin("/?error=login");
}
