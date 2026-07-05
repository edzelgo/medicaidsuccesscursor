import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { ContactsTable } from "./contacts-table";

export const metadata = { title: "Contacts" };

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string }>;
}) {
  await requireRole("admin");
  const { focus } = await searchParams;
  const supabase = await createClient();

  const { data: contacts } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Contacts</h1>
        <p className="text-muted-foreground">
          Clients, agents, referral partners, and admins across your organization.
        </p>
      </div>
      <ContactsTable contacts={contacts ?? []} focusId={focus ?? null} />
    </div>
  );
}
