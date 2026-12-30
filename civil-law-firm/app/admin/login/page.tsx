import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { isDemoModeAllowed, isSupabaseConfigured } from "@/lib/env";
import LoginForm from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getAuthenticatedUser();
  if (user?.mfaVerified) {
    redirect("/admin");
  }

  return (
    <section className="flex min-h-[75vh] items-center justify-center px-6 py-16">
      <LoginForm
        supabaseConfigured={isSupabaseConfigured()}
        demoModeAllowed={isDemoModeAllowed()}
      />
    </section>
  );
}
