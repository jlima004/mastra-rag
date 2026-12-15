import { headers } from "next/headers";
import { Login } from "./login";
import { Workspace } from "./workspace";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const email = (await headers()).get("x-lastro-email");
  return email ? (
    <Workspace email={decodeURIComponent(email)} />
  ) : (
    <Login error={(await searchParams).error === "login"} />
  );
}
