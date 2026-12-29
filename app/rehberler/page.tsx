import Link from "next/link";
import { GUIDES } from "@/lib/guides";

export default function GuidesPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#0b0e17] text-zinc-100">
      <header className="sticky top-0 z-40 h-[68px] w-full border-b border-white/[0.06] bg-[#0e1320]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-white/10 bg-[#151c2c] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
            >
              ← Ana Sayfa
            </Link>
            <span className="text-sm font-bold tracking-tight text-white">
              RND • Rehberler
            </span>
          </div>
          <Link
            href="/"
            className="rounded-xl bg-[#6d4aff] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(109,74,255,0.35)] transition hover:bg-[#7b5cff]"
          >
            İlanlara Git
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111724] p-6 sm:p-8">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a78bfa]">
            REALNIGHTDUO AKADEMİ
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Oyun ve Takım Rehberleri
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            RealNightDuo odalarında daha uyumlu takım kurmak, iletişim kalitesini
            artırmak ve güvenli eşleşme sağlamak için hazırlanan rehberler.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {GUIDES.map((guide) => (
              <Link
                key={guide.slug}
                href={`/rehberler/${guide.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[#171e2f] p-5 transition hover:border-[#6d4aff]/60 hover:bg-[#1b2338]"
              >
                <div>
                  <div className="inline-flex items-center gap-2 rounded-md border border-[#6d4aff]/30 bg-[#6d4aff]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#c4b5fd]">
                    <span>{guide.game}</span>
                    <span className="text-slate-400">·</span>
                    <span>{guide.readTime}</span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold leading-snug text-white transition group-hover:text-[#c4b5fd]">
                    {guide.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {guide.summary}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs font-semibold text-[#a78bfa]">
                  <span>Rehberi Oku</span>
                  <span className="transition group-hover:translate-x-0.5">→</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>

      <footer className="border-t border-white/[0.06] bg-[#0e1320]/90 px-6 py-3.5 text-xs text-slate-400">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
          <span>
            RND (RealNightDuo) • Ücretsiz oyuncu eşleşmesi; para, hesap satışı veya takas yoktur.
          </span>
          <nav aria-label="Yasal ve kurumsal bağlantılar" className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/" className="text-slate-300 hover:text-white hover:underline">
              Ana Sayfa
            </Link>
            <Link href="/hakkimizda" className="text-slate-300 hover:text-white hover:underline">
              Hakkımızda
            </Link>
            <Link href="/kurallar" className="text-slate-300 hover:text-white hover:underline">
              Kurallar &amp; 5651
            </Link>
            <Link href="/kvkk" className="text-slate-300 hover:text-white hover:underline">
              KVKK
            </Link>
            <Link href="/gizlilik" className="text-slate-300 hover:text-white hover:underline">
              Gizlilik Politikası
            </Link>
            <Link href="/iletisim" className="text-slate-300 hover:text-white hover:underline">
              İletişim
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}