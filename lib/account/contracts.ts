import { z } from "zod";

const email = z.email("Enter a valid email address.").max(254).trim();
const password = z.string().min(8, "Use at least eight characters.").max(128);
const signInPassword = z.string().min(1, "Enter your password.").max(128);

export const credentialSchemas = {
  "sign-in": z.strictObject({ email, password: signInPassword }),
  "sign-up": z.strictObject({ email, password, confirmation: z.string().max(128) })
    .refine(({ password, confirmation }) => password === confirmation, { path: ["confirmation"], message: "Passwords must match." }),
  "forgot-password": z.strictObject({ email }),
  "reset-password": z.strictObject({ password, confirmation: z.string().max(128) })
    .refine(({ password, confirmation }) => password === confirmation, { path: ["confirmation"], message: "Passwords must match." }),
};

export const sessionResponseSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("guest") }),
  z.strictObject({ status: z.literal("signed-in"), id: z.uuid() }),
]);

export const actionResponseSchema = z.strictObject({
  outcome: z.enum(["signed-in", "signed-out", "check-email", "recovery-ready", "password-updated"]),
});

export const confirmationSchema = z.strictObject({
  token_hash: z.string().regex(/^[a-zA-Z0-9_-]{24,180}$/),
  type: z.enum(["email", "signup", "recovery"]),
});

export const actionErrorSchema = z.strictObject({ message: z.string() });
export type AuthScreen = keyof typeof credentialSchemas | "confirm";
