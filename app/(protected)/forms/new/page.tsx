import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import FormBuilder from "@/components/protected/FormBuilder";

export default async function NewFormPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user?.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/forms");
  }

  return (
    <section className="protected-page">
      <div className="mb-6">
        <Link
          href="/forms"
          className="text-sm text-gray-500 hover:text-gray-800 mb-4 inline-block"
        >
          ← Back to forms
        </Link>
        <h1 className="text-2xl font-semibold">New form</h1>
        <p className="text-sm text-gray-500 mt-1">
          Build your form structure. You can publish it when ready.
        </p>
      </div>

      <FormBuilder />
    </section>
  );
}