import Link from "next/link";

export default function HomeSeoIntro() {
  return (
    <section
      aria-label="RealNightDuo Hakkında"
      className="mt-8 rounded-2xl border border-zinc-800/80 bg-zinc-950/70 p-6 text-zinc-300"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-zinc-100">
          RND (RealNightDuo) ile Ücretsiz Oyun Arkadaşı Bul
        </h2>
        <Link
          href="/rehberler"
          className="text-xs font-medium text-emerald-400 hover:underline"
        >
          Oyun Rehberlerini İncele →
        </Link>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-zinc-400">
        RealNightDuo; League of Legends, Valorant, PUBG, FIFA, CS2, Metin2,
        Minecraft ve Roblox oyuncuları için geliştirilmiş, para veya komisyon
        dönmeyen ücretsiz bir LFG (Looking for Group) platformudur. İlan kartları
        üzerinden katıl butonuna bastığında doğrudan sohbet odasına girer,
        tempo ve iletişim uyumunu kontrol ettikten sonra oyun içinde ekleme
        yaparsın.
      </p>

      <div className="mt-5 grid gap-4 border-t border-zinc-800/80 pt-4 text-xs sm:grid-cols-3">
        <div>
          <h3 className="font-semibold text-zinc-200">1. İlan Seç veya Aç</h3>
          <p className="mt-1 leading-relaxed text-zinc-400">
            Dereceli, eğlence, +18 veya mikrofon zorunlu filtreleriyle oyun
            moduna uygun odaları bul.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-zinc-200">2. Odada Tanış</h3>
          <p className="mt-1 leading-relaxed text-zinc-400">
            Doğrudan maç kuyruğuna atılmadan önce kısa sohbetle rol, saat ve
            hedef uyumu yakala.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-zinc-200">3. Oyunda Ekle</h3>
          <p className="mt-1 leading-relaxed text-zinc-400">
            Gmail doğrulamalı hesaplar ve topluluk kurallarıyla daha temiz
            takım arkadaşları edin.
          </p>
        </div>
      </div>
    </section>
  );
}