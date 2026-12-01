"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Feather } from "lucide-react";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!password.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/blog/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "That password did not match.");
      router.push("/blog/write");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to open the writing desk.");
      setPassword("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="author-login">
      <div className="author-login__inner">
        <Link href="/blog" className="author-login__back"><ArrowLeft size={16} /> Back to the journal</Link>
        <span className="author-login__icon"><Feather size={25} /></span>
        <p className="garden-kicker">For the author</p>
        <h1>The writing desk.</h1>
        <p>Sign in to write, edit, and publish stories in the journal.</p>
        <form onSubmit={handleLogin}>
          <label htmlFor="author-password">Author password</label>
          <div><input id="author-password" type="password" value={password} onChange={(event) => { setPassword(event.target.value); setError(null); }} autoFocus disabled={loading} /><button type="submit" disabled={loading || !password.trim()} aria-label="Enter writing desk"><ArrowRight size={20} /></button></div>
          {error && <p role="alert" className="author-login__error">{error}</p>}
        </form>
      </div>
    </main>
  );
}
