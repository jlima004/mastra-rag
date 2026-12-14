import { session, input, failure } from "../../server";
export async function POST(req: Request) {
  const data = await input(req);
  return failure((await session(data?.password)) ? 204 : 401);
}
