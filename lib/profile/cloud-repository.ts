import { createId } from "./id";
import { cloudDeleteSchema, storedProfileSchema } from "./cloud-contract";
import { profileSchema, type UserProfile } from "./model";
import { ProfileStorageError, type ExpectedProfile, type ProfileRepository } from "./repository";

export class CloudProfileRepository implements ProfileRepository {
  private pending?: { input: string; operationId: string };

  constructor(
    private readonly accountId: string,
    private readonly request: typeof fetch = (input, init) => fetch(input, init),
    private readonly makeOperationId = createId,
  ) {}

  private async send(method: "GET" | "PUT" | "DELETE", body?: string): Promise<unknown> {
    let response: Response;
    try {
      response = await this.request("/api/profile", {
        method, body, cache: "no-store",
        headers: { "X-AirWise-Account": this.accountId, "Content-Type": "application/json" },
      });
    } catch {
      throw new ProfileStorageError("network");
    }
    if (response.status === 401) throw new ProfileStorageError("authentication");
    if (response.status === 409) throw new ProfileStorageError("conflict");
    if (response.status === 422) throw new ProfileStorageError("invalid-cloud");
    if (!response.ok) throw new ProfileStorageError("network");
    try {
      return await response.json();
    } catch {
      throw new ProfileStorageError("invalid-cloud");
    }
  }

  async getProfile() {
    const parsed = storedProfileSchema.nullable().safeParse(await this.send("GET"));
    if (!parsed.success) throw new ProfileStorageError("invalid-cloud");
    return parsed.data;
  }

  async saveProfile(profile: UserProfile, expectedRevision: string | null) {
    const checked = profileSchema.safeParse(profile);
    if (!checked.success) throw new ProfileStorageError("invalid-cloud");
    const fields = { revision: expectedRevision, profile: checked.data };
    const input = JSON.stringify(fields);
    if (!this.pending || this.pending.input !== input) this.pending = { input, operationId: this.makeOperationId() };
    const operation = this.pending;
    const parsed = storedProfileSchema.safeParse(await this.send("PUT", JSON.stringify({ ...fields, operationId: operation.operationId })));
    if (!parsed.success || parsed.data.revision !== operation.operationId) throw new ProfileStorageError("invalid-cloud");
    if (this.pending === operation) this.pending = undefined;
    return parsed.data;
  }

  async deleteProfile(expected: ExpectedProfile) {
    const result = cloudDeleteSchema.safeParse({ revision: expected });
    if (!result.success) throw new ProfileStorageError("conflict");
    const value = await this.send("DELETE", JSON.stringify(result.data));
    if (value !== true) throw new ProfileStorageError("invalid-cloud");
  }

  subscribe(onChange: () => void) {
    function refreshWhenVisible() { if (document.visibilityState === "visible") onChange(); }
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => document.removeEventListener("visibilitychange", refreshWhenVisible);
  }
}
