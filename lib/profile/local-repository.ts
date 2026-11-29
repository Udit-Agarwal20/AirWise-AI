import { z } from "zod";
import { IndoorRepository } from "@/lib/indoor/repository";
import { LocalPlanRepository } from "@/lib/planner/repository";
import { createId } from "./id";
import { profileSchema, type UserProfile } from "./model";
import { ProfileStorageError, type ExpectedProfile, type ProfileRepository, type StoredProfile } from "./repository";

export const profileStorageKey = "airwise-ai:guest-profile";
export const profileSchemaVersion = 1;

const versionSchema = z.object({ version: z.number().int().positive() });
const envelopeSchema = z.strictObject({
  version: z.literal(profileSchemaVersion),
  revision: z.uuid(),
  profile: profileSchema,
});

function decode(raw: string | null): StoredProfile | null {
  if (raw === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new ProfileStorageError("corrupt");
  }
  const version = versionSchema.safeParse(value);
  if (!version.success) throw new ProfileStorageError("corrupt");
  if (version.data.version !== profileSchemaVersion) throw new ProfileStorageError("unsupported");
  const parsed = envelopeSchema.safeParse(value);
  if (!parsed.success) throw new ProfileStorageError("corrupt");
  return { revision: parsed.data.revision, profile: parsed.data.profile };
}

type StorageAccess = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export class LocalProfileRepository implements ProfileRepository {
  constructor(
    private readonly getStorage: () => StorageAccess = () => window.localStorage,
    private readonly makeRevision = createId,
  ) {}

  private read() {
    try {
      const storage = this.getStorage();
      return { storage, raw: storage.getItem(profileStorageKey) };
    } catch {
      throw new ProfileStorageError("unavailable");
    }
  }

  async getProfile() {
    return decode(this.read().raw);
  }

  async saveProfile(profile: UserProfile, expectedRevision: string | null) {
    const { storage, raw } = this.read();
    if ((decode(raw)?.revision ?? null) !== expectedRevision) throw new ProfileStorageError("conflict");
    const envelope = envelopeSchema.safeParse({ version: profileSchemaVersion, revision: this.makeRevision(), profile });
    if (!envelope.success) throw new ProfileStorageError("write");
    try {
      storage.setItem(profileStorageKey, JSON.stringify(envelope.data));
    } catch {
      throw new ProfileStorageError("write");
    }
    return { revision: envelope.data.revision, profile: envelope.data.profile };
  }

  async deleteProfile(expected: ExpectedProfile) {
    const { storage, raw } = this.read();
    let actual: ExpectedProfile;
    try {
      actual = decode(raw)?.revision ?? null;
    } catch (error) {
      if (!(error instanceof ProfileStorageError) || !["corrupt", "unsupported"].includes(error.code)) throw error;
      actual = "unreadable";
    }
    if (actual !== expected) throw new ProfileStorageError("conflict");
    try {
      new LocalPlanRepository(storage).clear();
      new IndoorRepository(storage).clear();
      storage.removeItem(profileStorageKey);
    } catch {
      throw new ProfileStorageError("write");
    }
  }

  subscribe(onChange: () => void) {
    if (typeof window === "undefined") return () => {};
    function onStorage(event: StorageEvent) {
      if (event.key === profileStorageKey || event.key === null) onChange();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }
}
