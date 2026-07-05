import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/lib/supabase/types";

export const ROLE_HOME: Record<UserRole, string> = {
  admin: "/admin",
  agent: "/agent",
  client: "/portal",
  referral: "/referrals",
};

export interface AuthedUser {
  userId: string;
  email: string;
  profile: Profile;
}

/** Loads the signed-in user + profile, or redirects to /login. */
export async function requireUser(): Promise<AuthedUser> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/onboarding");

  return { userId: user.id, email: user.email ?? "", profile };
}

/**
 * Guards a surface layout. Wrong role → bounce to that role's home;
 * unapproved referral partners are held at a pending screen.
 */
export async function requireRole(...allowed: UserRole[]): Promise<AuthedUser> {
  const authed = await requireUser();

  if (!allowed.includes(authed.profile.role)) {
    redirect(ROLE_HOME[authed.profile.role]);
  }
  if (authed.profile.role === "referral" && !authed.profile.is_approved) {
    redirect("/onboarding?pending=1");
  }
  return authed;
}
