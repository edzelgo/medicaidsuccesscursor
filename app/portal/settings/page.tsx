import { requireRole } from "@/lib/auth/roles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { email, profile } = await requireRole("client");

  const prefs =
    typeof profile.notification_prefs === "object" &&
    profile.notification_prefs !== null &&
    !Array.isArray(profile.notification_prefs)
      ? (profile.notification_prefs as Record<string, unknown>)
      : {};
  const emailNotifications = prefs["email"] !== false;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Your profile and how we contact you.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Signed in as {email}</CardDescription>
        </CardHeader>
        <CardContent>
          <SettingsForm
            defaultFullName={profile.full_name ?? ""}
            defaultPhone={profile.phone ?? ""}
            defaultEmailNotifications={emailNotifications}
          />
        </CardContent>
      </Card>
    </div>
  );
}
