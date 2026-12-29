"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { updateUserPassword } from "@/lib/authService";

export default function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setReady(true);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setMessage("");

    const { error } = await updateUserPassword(password);
    if (error) {
      setStatus("error");
      setMessage(error.message);
      return;
    }

    setStatus("done");
    setMessage("Şifren güncellendi. Artık yeni şifrenle giriş yapabilirsin.");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b0e17] px-4 text-zinc-100">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121826] p-6">
        <h1 className="text-lg font-bold text-white">Yeni Şifre Belirle</h1>
        <p className="mt-1 text-xs text-slate-400">
          En az 8 karakter, büyük/küçük harf ve rakam kullan.
        </p>

        {!ready ? (
          <p className="mt-4 text-xs text-amber-300">
            Bağlantı doğrulanıyor veya süresi dolmuş. E-postadaki en son linkle tekrar dene.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Yeni şifre"
              className="w-full rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white outline-none focus:border-[#6d4aff]"
            />
            <button
              type="submit"
              disabled={status === "saving"}
              className="w-full rounded-lg bg-[#6d4aff] py-2 text-xs font-semibold text-white hover:bg-[#7b5cff] disabled:opacity-50"
            >
              {status === "saving" ? "Kaydediliyor..." : "Şifreyi Güncelle"}
            </button>
          </form>
        )}

        {message && (
          <p className={`mt-3 text-xs ${status === "done" ? "text-emerald-300" : "text-rose-300"}`}>
            {message}
          </p>
        )}

        <div className="mt-5">
          <Link href="/" className="text-xs text-[#a78bfa] hover:underline">
            ← Ana sayfaya dön
          </Link>
        </div>
      </div>
    </main>
  );
}