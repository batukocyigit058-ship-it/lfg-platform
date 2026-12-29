import Link from "next/link";

export const metadata = {
  title: "İletişim | RND (RealNightDuo)",
  description:
    "RND (RealNightDuo) destek, moderasyon bildirimi, 5651 uyar-kaldır ve KVKK iletişim kanalları.",
};

export default function IletisimPage() {
  return (
    <div className="min-h-screen bg-[#0b0e17] px-4 py-10 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b87ff]">
              Destek &amp; Bildirim
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white">
              İletişim — RND (RealNightDuo)
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              realnightduo.com • Kullanıcı desteği, moderasyon ve yasal başvurular
            </p>
          </div>
          <Link
            href="/"
            className="rounded-xl border border-white/15 bg-[#171e2f] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#6d4aff]"
          >
            ← İlanlara Dön
          </Link>
        </header>

        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">Resmi İletişim Kanalları</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.07] bg-[#171e2f] p-4 text-sm">
              <p className="font-semibold text-white">Genel Destek &amp; Geri Bildirim</p>
              <p className="mt-1 text-slate-300">realnightduo.destek@gmail.com</p>
              <p className="mt-2 text-xs text-slate-400">
                Hata bildirimleri, özellik önerileri ve hesap erişim soruları.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#171e2f] p-4 text-sm">
              <p className="font-semibold text-white">5651 Uyar-Kaldır &amp; KVKK</p>
              <p className="mt-1 text-slate-300">realnightduo.destek@gmail.com</p>
              <p className="mt-2 text-xs text-slate-400">
                Konu satırına &ldquo;5651 Bildirim&rdquo; veya &ldquo;KVKK Talebi&rdquo; yazarak iletebilirsin.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6 text-sm leading-relaxed text-slate-300">
          <h2 className="text-base font-bold text-white">İlgili Bağlantılar</h2>
          <div className="flex flex-wrap gap-3 pt-1 text-xs">
            <Link
              href="/hakkimizda"
              className="rounded-lg border border-white/10 bg-[#171e2f] px-3 py-2 text-slate-200 hover:border-[#6d4aff]"
            >
              Hakkımızda
            </Link>
            <Link
              href="/kurallar"
              className="rounded-lg border border-white/10 bg-[#171e2f] px-3 py-2 text-slate-200 hover:border-[#6d4aff]"
            >
              Kurallar &amp; 5651
            </Link>
            <Link
              href="/kvkk"
              className="rounded-lg border border-white/10 bg-[#171e2f] px-3 py-2 text-slate-200 hover:border-[#6d4aff]"
            >
              KVKK Aydınlatma Metni
            </Link>
            <Link
              href="/gizlilik"
              className="rounded-lg border border-white/10 bg-[#171e2f] px-3 py-2 text-slate-200 hover:border-[#6d4aff]"
            >
              Gizlilik Politikası
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}