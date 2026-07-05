import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OnboardingForm } from "./onboarding-form";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ pending?: string }>;
}) {
  const { pending } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, role, is_approved")
    .eq("id", user.id)
    .single();

  if (pending === "1" || (profile?.role === "referral" && !profile.is_approved)) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Application received</CardTitle>
          <CardDescription>
            Thanks for applying to be a referral partner. Our team reviews every application —
            you&apos;ll get an email as soon as your account is approved.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Complete your profile</CardTitle>
        <CardDescription>A couple of details so we know how to reach you.</CardDescription>
      </CardHeader>
      <CardContent>
        <OnboardingForm
          defaultFullName={profile?.full_name ?? ""}
          defaultPhone={profile?.phone ?? ""}
        />
      </CardContent>
    </Card>
  );
}
