import { auth, failure, input } from "../../server";
export async function POST(request: Request) {
  if (!(await input(request))) return failure(400);
  try {
    const client = await auth();
    const { error } = await client.signOut({ scope: "local" });
    if (!error) return failure(204);
  } catch {}
  return failure(503);
}
