import { requireRole } from "@/lib/auth/roles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ReferralSettingsForm } from "./settings-form";

export const metadata = { title: "Settings" };

function readPrefs(notification_prefs: unknown) {
  return typeof notification_prefs === "object" &&
    notification_prefs !== null &&
    !Array.isArray(notification_prefs)
    ? (notification_prefs as Record<string, unknown>)
    : {};
}

export default async function ReferralSettingsPage() {
  const { email, profile } = await requireRole("referral");
  const prefs = readPrefs(profile.notification_prefs);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Your profile, notifications, and payout contact info.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Partner profile</CardTitle>
          <CardDescription>Signed in as {email}</CardDescription>
        </CardHeader>
        <CardContent>
          <ReferralSettingsForm
            defaultFullName={profile.full_name ?? ""}
            defaultPhone={profile.phone ?? ""}
            defaultEmailNotifications={prefs["email"] !== false}
            defaultPayoutContactPhone={String(prefs["payout_contact_phone"] ?? "")}
            defaultPayoutMethod={String(prefs["payout_method"] ?? "")}
            defaultPayoutNotes={String(prefs["payout_notes"] ?? "")}
          />
        </CardContent>
      </Card>
    </div>
  );
}
