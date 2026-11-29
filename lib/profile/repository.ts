import type { UserProfile } from "./model";

export type StoredProfile = { profile: UserProfile; revision: string };
export type StorageFailure = "unavailable" | "corrupt" | "unsupported" | "conflict" | "write" | "network" | "authentication" | "invalid-cloud";
export type ExpectedProfile = string | null | "unreadable";

export class ProfileStorageError extends Error {
  constructor(readonly code: StorageFailure) {
    super(code);
    this.name = "ProfileStorageError";
  }
}

export interface ProfileRepository {
  getProfile(): Promise<StoredProfile | null>;
  saveProfile(profile: UserProfile, expectedRevision: string | null): Promise<StoredProfile>;
  deleteProfile(expected: ExpectedProfile): Promise<void>;
  subscribe(onChange: () => void): () => void;
}
