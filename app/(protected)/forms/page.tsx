import Link from "next/link";
import { createClient } from "@/utils/supabase/server";
import FormCard from "@/components/protected/FormCard";

type FormRecord = {
  id: string;
  title?: string;
  description?: string;
};

export default async function FormsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: forms, error: formsError }, { data: profile }] = await Promise.all([
    supabase.from("forms").select("*"),
    supabase.from("users").select("role").eq("id", user?.id).single(),
  ]);

  console.log("Forms data:", forms);
  console.log("Profile data:", profile);

  const role = profile?.role ?? "user";
  const rows = forms ?? [];

  return (
    <section className="protected-page">
      <div className="protected-page-header">
        <div>
          <h1>Forms</h1>
          <p>View the forms you can access. Admins can create, edit, and delete forms.</p>
        </div>
        {role === "admin" ? (
          <Link href="/forms/new" className="create-form-button">
            Create New Form
          </Link>
        ) : null}
      </div>

      {formsError ? (
        <p className="error">Unable to load forms: {formsError.message}</p>
      ) : null}

      <div className="forms-grid">
        {rows.length > 0 ? (
          rows.map((form: FormRecord) => (
            <FormCard key={form.id} form={form} role={role} />
          ))
        ) : (
          <p>No forms found yet.</p>
        )}
      </div>
    </section>
  );
}
