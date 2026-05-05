import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import FormFiller from "@/components/protected/FormFiller";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function FormPage({ params }: Props) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (isNaN(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: form }, { data: fields }] =
    await Promise.all([
      supabase.from("users").select("role").eq("id", user?.id).single(),
      supabase.from("forms").select("*").eq("id", id).single(),
      supabase
        .from("fields")
        .select("*, options(*)")
        .eq("form_id", id)
        .order("position"),
    ]);

  if (!form) notFound();

  const role = profile?.role ?? "user";

  // Users cannot access draft forms
  if (role !== "admin" && form.status !== "published") {
    redirect("/forms");
  }

  return (
    <section className="protected-page">
      <div className="mb-8">
        <Link
          href="/forms"
          className="text-sm text-gray-500 hover:text-gray-800 mb-4 inline-block"
        >
          ← Back to forms
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{form.title}</h1>
            {form.description && (
              <p className="text-sm text-gray-500 mt-1">{form.description}</p>
            )}
          </div>
          {role === "admin" && (
            <Link
              href={`/forms/${id}/edit`}
              className="shrink-0 text-sm border border-gray-300 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
            >
              Edit form
            </Link>
          )}
        </div>
      </div>

      <FormFiller form={form} fields={fields ?? []} role={role} />
    </section>
  );
}