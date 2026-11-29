import { jsonBody, reply, sameOrigin, sessionMissing, supabaseServer } from "@/lib/account/server";
import { cloudDeleteSchema, cloudSaveSchema, storedProfileSchema } from "@/lib/profile/cloud-contract";

export const dynamic = "force-dynamic";

const denied = () => reply({ error: "authentication" }, 401);
const offline = () => reply({ error: "network" }, 503);

async function authorize(request: Request) {
  const server = await supabaseServer(request);
  if (!server) return { response: offline() };
  const { data, error } = await server.client.auth.getUser();
  if (error && !sessionMissing(error)) return { response: offline() };
  // The header is an assertion about which editor sent the request. It never selects a database owner.
  if (!data.user || request.headers.get("x-airwise-account") !== data.user.id) return { response: denied() };
  return { client: server.client };
}

function databaseError(code: string) {
  if (code === "PT409") return reply({ error: "conflict" }, 409);
  if (["42501", "PGRST301", "PGRST303"].includes(code)) return denied();
  if (/^(22|23)/.test(code)) return reply({ error: "invalid-cloud" }, 422);
  return offline();
}

export async function GET(request: Request) {
  const auth = await authorize(request);
  if ("response" in auth) return auth.response;
  const { data, error } = await auth.client.rpc("airwise_get_profile");
  if (error) return databaseError(error.code);
  const parsed = storedProfileSchema.nullable().safeParse(data);
  return parsed.success ? reply(parsed.data) : reply({ error: "invalid-cloud" }, 422);
}

export async function PUT(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "origin" }, 403);
  const auth = await authorize(request);
  if ("response" in auth) return auth.response;
  const input = cloudSaveSchema.safeParse(await jsonBody(request, 65536));
  if (!input.success) return reply({ error: "invalid-cloud" }, 422);
  const { revision, operationId, profile } = input.data;
  const { data, error } = await auth.client.rpc("airwise_save_profile", {
    p_expected_revision: revision, p_operation_id: operationId, p_profile: profile,
  });
  if (error) return databaseError(error.code);
  const parsed = storedProfileSchema.safeParse(data);
  return parsed.success ? reply(parsed.data) : reply({ error: "invalid-cloud" }, 422);
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "origin" }, 403);
  const auth = await authorize(request);
  if ("response" in auth) return auth.response;
  const input = cloudDeleteSchema.safeParse(await jsonBody(request, 1024));
  if (!input.success) return reply({ error: "invalid-cloud" }, 422);
  const { data, error } = await auth.client.rpc("airwise_delete_profile", { p_expected_revision: input.data.revision });
  return error ? databaseError(error.code) : reply(data);
}
