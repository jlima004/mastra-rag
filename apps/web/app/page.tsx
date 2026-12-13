import { authenticated } from "./server";
import { Login, Workspace } from "./workspace";
export default async function Page() {
  return (await authenticated()) ? <Workspace /> : <Login />;
}
