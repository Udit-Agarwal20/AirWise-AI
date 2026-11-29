import { reply, sessionMissing, supabaseServer } from "@/lib/account/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const server = await supabaseServer(request);
  if (!server) return reply({ status: "guest" });
  const { data, error } = await server.client.auth.getUser();
  if (error) return sessionMissing(error) ? reply({ status: "guest" }) : reply({ message: "Account service is unavailable." }, 503);
  return data.user ? reply({ status: "signed-in", id: data.user.id }) : reply({ status: "guest" });
}
