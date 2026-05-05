import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import ProtectedNavbar from "@/components/protected/ProtectedNavbar";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <ProtectedNavbar />
      <main className="protected-layout">{children}</main>
    </>
  );
}
