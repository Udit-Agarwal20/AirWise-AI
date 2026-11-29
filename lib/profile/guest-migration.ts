import { profileSchema, type UserProfile } from "./model";

export function equivalentProfiles(left: UserProfile, right: UserProfile) {
  return JSON.stringify(profileSchema.parse(left)) === JSON.stringify(profileSchema.parse(right));
}
