"use client"

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function ProtectedNavbar() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const supabase = createClient();

  const handleLogout = async () => {
    setIsSigningOut(true);
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <header className="protected-nav">
      <div className="nav-brand">Form App</div>
      <nav className="nav-links">
        <Link href="/">Home</Link>
        <Link href="/forms">Forms</Link>
        <Link href="/responses">Responses</Link>
      </nav>
      <button className="nav-logout-button" type="button" onClick={handleLogout} disabled={isSigningOut}>
        {isSigningOut ? "Signing out..." : "Logout"}
      </button>
    </header>
  );
}
