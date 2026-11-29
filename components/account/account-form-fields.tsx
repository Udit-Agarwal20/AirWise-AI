import type { AuthScreen } from "@/lib/account/contracts";
import { TextField, type FieldErrors } from "@/components/profile/fields";

export function AccountFormFields({ screen, errors }: { screen: AuthScreen; errors: FieldErrors }) {
  if (screen === "confirm") return null;
  const newPassword = screen === "sign-up" || screen === "reset-password";
  return (
    <>
      {screen !== "reset-password" && <TextField name="email" label="Email address" type="email" autoComplete="email"
        maxLength={254} required error={errors.email} />}
      {screen !== "forgot-password" && <TextField name="password" label={newPassword ? "New password" : "Password"} type="password"
        autoComplete={newPassword ? "new-password" : "current-password"} maxLength={128} required error={errors.password}
        hint={newPassword ? "Use at least eight characters." : undefined} />}
      {newPassword && <TextField name="confirmation" label="Confirm password" type="password" autoComplete="new-password"
        maxLength={128} required error={errors.confirmation} />}
    </>
  );
}
