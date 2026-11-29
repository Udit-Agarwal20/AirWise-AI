import { z } from "zod";
import { confirmationSchema, credentialSchemas } from "@/lib/account/contracts";
import { jsonBody, recoveryCookie, reply, requestOrigin, sameOrigin, sessionMissing, supabaseServer } from "@/lib/account/server";

const authUnavailable = () => reply({ message: "Account service is unavailable. Try again." }, 503);

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  if (!sameOrigin(request)) return reply({ message: "Request origin is invalid." }, 403);
  const server = await supabaseServer(request);
  if (!server) return reply({ message: "Account service is unavailable until Supabase is configured." }, 503);
  const { action } = await params;
  const { client, jar, cookieOptions } = server;
  const callback = new URL("/auth/callback", requestOrigin(request)).toString();
  const input = await jsonBody(request, 4096);
  if (input === null) return reply({ message: "Enter valid account details." }, 400);

  switch (action) {
    case "sign-in": {
      const result = credentialSchemas["sign-in"].safeParse(input);
      if (!result.success) return reply({ message: "Enter a valid email and password." }, 400);
      const { error } = await client.auth.signInWithPassword(result.data);
      if (error) return error.status && error.status < 500
        ? reply({ message: "Sign-in failed. Check your credentials and verify your email if required." }, 400) : authUnavailable();
      jar.delete(recoveryCookie);
      return reply({ outcome: "signed-in" });
    }
    case "sign-up": {
      const result = credentialSchemas["sign-up"].safeParse(input);
      if (!result.success) return reply({ message: "Check your email address and password." }, 400);
      const { email, password } = result.data;
      const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: callback } });
      if (error && !["email_exists", "user_already_exists"].includes(error.code ?? "")) {
        return error.status && error.status < 500
          ? reply({ message: "Registration could not be completed. Check the password requirements or try again later." }, 400) : authUnavailable();
      }
      return reply({ outcome: data.session ? "signed-in" : "check-email" });
    }
    case "forgot-password": {
      const result = credentialSchemas["forgot-password"].safeParse(input);
      if (!result.success) return reply({ message: "Enter a valid email address." }, 400);
      const { error } = await client.auth.resetPasswordForEmail(result.data.email, { redirectTo: callback });
      if (error && (!error.status || error.status >= 500)) return authUnavailable();
      return reply({ outcome: "check-email" });
    }
    case "confirm": {
      const result = confirmationSchema.safeParse(input);
      if (!result.success) return reply({ message: "This link is unavailable or expired. Request a new email." }, 400);
      const { type } = result.data;
      const { error } = await client.auth.verifyOtp(result.data);
      if (error && (!error.status || error.status >= 500)) return authUnavailable();
      if (error) return reply({ message: "This link is unavailable or expired. Request a new email." }, 400);
      if (type === "recovery") {
        const claims = await client.auth.getClaims();
        const session = z.uuid().safeParse(claims.data?.claims.session_id);
        if (!session.success) return authUnavailable();
        jar.set(recoveryCookie, session.data, { ...cookieOptions, maxAge: 600 });
        return reply({ outcome: "recovery-ready" });
      }
      jar.delete(recoveryCookie);
      return reply({ outcome: "signed-in" });
    }
    case "reset-password": {
      const result = credentialSchemas["reset-password"].safeParse(input);
      if (!result.success) return reply({ message: "Check both password fields." }, 400);
      const { data, error } = await client.auth.getUser();
      const claims = error ? null : await client.auth.getClaims();
      const session = z.uuid().safeParse(claims?.data?.claims.session_id);
      if (!data.user || !session.success || session.data !== jar.get(recoveryCookie)?.value) {
        return reply({ message: "Open a valid recovery email before choosing a new password." }, 403);
      }
      const updated = await client.auth.updateUser({ password: result.data.password });
      if (updated.error) return reply({ message: "The password could not be updated. Try a different password or request a new link." }, 400);
      jar.delete(recoveryCookie);
      return reply({ outcome: "password-updated" });
    }
    case "sign-out": {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error && !sessionMissing(error)) return authUnavailable();
      jar.delete(recoveryCookie);
      return reply({ outcome: "signed-out" });
    }
    default:
      return reply({ message: "Account action was not found." }, 404);
  }
}
