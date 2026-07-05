import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ReferralForm } from "./referral-form";

export const metadata = { title: "New Referral" };

export default function NewReferralPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Submit a referral</h1>
        <p className="text-muted-foreground">
          A short form — we invite the client by email and keep you updated on stage only.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Client details</CardTitle>
          <CardDescription>
            We never show you application answers or documents — just progress counts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReferralForm />
        </CardContent>
      </Card>
    </div>
  );
}
