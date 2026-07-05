import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Apply" };

export default function ApplyPage() {
  return (
    <div className="container flex flex-col items-center py-24 text-center">
      <h1 className="text-4xl font-bold tracking-tight">Start your application</h1>
      <p className="mt-4 max-w-xl text-lg text-muted-foreground">
        Create a free account to begin. The guided application takes about 10 minutes and your
        progress is saved automatically.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/signup" className={buttonVariants({ size: "lg" })}>
          Create account &amp; begin
        </Link>
        <Link href="/login" className={buttonVariants({ size: "lg", variant: "outline" })}>
          I already have an account
        </Link>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        The full guided multi-step form (with inline account creation) is built in Phase 4.
      </p>
    </div>
  );
}
