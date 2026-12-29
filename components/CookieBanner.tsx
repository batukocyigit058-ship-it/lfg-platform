"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("rnd_cookie_consent");
    if (!consent) {
      setVisible(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("rnd_cookie_consent", "accepted");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-xl border border-zinc-800 bg-zinc-950/95 p-4 text-sm text-zinc-200 shadow-2xl backdrop-blur-md">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="leading-relaxed text-zinc-300">
          Deneyiminizi iyileştirmek ve ileride sunulacak reklam hizmetlerini
          (Google AdSense) desteklemek için çerezler kullanıyoruz. Detaylar için{" "}
          <Link
            href="/kurallar"
            className="font-medium text-emerald-400 underline underline-offset-2 hover:text-emerald-300"
          >
            Gizlilik ve Çerez Politikamızı
          </Link>{" "}
          inceleyebilirsiniz.
        </p>
        <button
          onClick={handleAccept}
          className="shrink-0 rounded-lg bg-emerald-500 px-5 py-2 font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          Anladım, Kabul Et
        </button>
      </div>
    </div>
  );
}