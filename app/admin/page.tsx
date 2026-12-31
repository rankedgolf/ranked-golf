import { supabaseAdmin } from "@/lib/supabase/admin";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login?next=/admin");
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("is_admin")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Admin profile lookup error:", profileError);
    redirect("/dashboard?error=admin_lookup_failed");
  }

  if (!profile?.is_admin) {
    redirect("/dashboard?error=admin_required");
  }

  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold">Admin Hub</h1>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Link
            href="/admin/events"
            className="rounded-xl border p-5 hover:bg-gray-50"
          >
            <h2 className="text-xl font-bold">Create Events</h2>
            <p className="mt-2 text-sm text-gray-600">
              Build weekly, monthly, and prize events.
            </p>
          </Link>

          <Link
            href="/admin/course-requests"
            className="rounded-xl border p-5 hover:bg-gray-50"
          >
            <h2 className="text-xl font-bold">Course Requests</h2>
            <p className="mt-2 text-sm text-gray-600">
              Approve or reject submitted courses.
            </p>
          </Link>
        </div>
      </div>
    </main>
  );
}