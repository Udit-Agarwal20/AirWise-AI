import { z } from "zod";
import { profileSchema } from "./model";

export const storedProfileSchema = z.strictObject({ revision: z.uuid(), profile: profileSchema });
export const cloudSaveSchema = z.strictObject({
  revision: z.uuid().nullable(),
  operationId: z.uuid(),
  profile: profileSchema,
});
export const cloudDeleteSchema = z.strictObject({ revision: z.uuid() });
