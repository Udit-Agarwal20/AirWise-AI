import { type ProfileDraft, validateDraft } from "./model";
import { ProfileStorageError, type ExpectedProfile, type ProfileRepository, type StorageFailure, type StoredProfile } from "./repository";

export type ProfileState =
  | { status: "loading" }
  | { status: "ready"; record: StoredProfile | null }
  | { status: "failed"; error: StorageFailure };

export const storageMessages: Record<StorageFailure, string> = {
  network: "The cloud profile could not be reached. Your edits are still in this form. Check your connection and retry.",
  authentication: "Your account session changed or expired. Sign in to continue editing your cloud profile.",
  "invalid-cloud": "The cloud profile could not be verified. Retry or check the database setup.",
  unavailable: "This browser blocked local storage. Enable it and retry, or explore the guest workspace.",
  corrupt: "The saved profile is damaged and could not be loaded. Reset this browser’s profile to start over.",
  unsupported: "This saved profile uses a format this version of AirWise cannot read. You can keep it or explicitly reset it.",
  conflict: "The saved profile changed in another tab. Your edits are still here. Review the latest saved profile before trying again.",
  write: "This browser could not save the change. Your saved data was left as it was. Check browser storage and try again.",
};

function failure(error: unknown, fallback: StorageFailure) {
  return error instanceof ProfileStorageError ? error.code : fallback;
}

export class ProfileService {
  constructor(private readonly repository: ProfileRepository) {}

  async load(): Promise<ProfileState> {
    try {
      return { status: "ready", record: await this.repository.getProfile() };
    } catch (error) {
      return { status: "failed", error: failure(error, "unavailable") };
    }
  }

  async save(draft: ProfileDraft, expectedRevision: string | null) {
    const parsed = validateDraft(draft);
    if (!parsed.success) return { status: "invalid", issues: parsed.error.issues } as const;
    try {
      return { status: "saved", record: await this.repository.saveProfile(parsed.data, expectedRevision) } as const;
    } catch (error) {
      return { status: "failed", error: failure(error, "write") } as const;
    }
  }

  async reset(expected: ExpectedProfile) {
    try {
      await this.repository.deleteProfile(expected);
      return { status: "reset" } as const;
    } catch (error) {
      return { status: "failed", error: failure(error, "write") } as const;
    }
  }

  subscribe(onChange: () => void) {
    return this.repository.subscribe(onChange);
  }
}
