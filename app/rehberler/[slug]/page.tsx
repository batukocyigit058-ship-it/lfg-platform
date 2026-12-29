import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES } from "@/lib/guides";

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = GUIDES.find((item) => item.slug === slug);

  if (!guide) {
    notFound();
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#0b0e17] text-zinc-100">
      <header className="sticky top-0 z-40 h-[68px] w-full border-b border-white/[0.06] bg-[#0e1320]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full w-full max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/rehberler"
            className="rounded-xl border border-white/10 bg-[#151c2c] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
          >
            ← Tüm rehberlere dön
          </Link>
          <Link
            href="/"
            className="rounded-xl bg-[#6d4aff] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#7b5cff]"
          >
            İlanlara Git
          </Link>
        </div>
      </header>

      <article className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111724] p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-md border border-[#6d4aff]/30 bg-[#6d4aff]/15 px-2.5 py-0.5 text-xs font-semibold text-[#c4b5fd]">
            <span>{guide.game}</span>
            <span className="text-slate-400">·</span>
            <span>{guide.readTime}</span>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {guide.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            {guide.summary}
          </p>

          <div className="mt-8 space-y-6 border-t border-white/[0.08] pt-6">
            {guide.sections.map((section) => (
              <section
                key={section.heading}
                className="space-y-2.5 rounded-xl border border-white/[0.06] bg-[#171e2f] p-5"
              >
                <h2 className="text-lg font-semibold text-white">
                  {section.heading}
                </h2>
                {section.paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className="text-sm leading-relaxed text-slate-300"
                  >
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </article>

      <footer className="border-t border-white/[0.06] bg-[#0e1320]/90 px-6 py-3.5 text-xs text-slate-400">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3">
          <span>
            RND (RealNightDuo) • Ücretsiz oyuncu eşleşmesi; para, hesap satışı veya takas yoktur.
          </span>
          <nav aria-label="Yasal ve kurumsal bağlantılar" className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/rehberler" className="text-slate-300 hover:text-white hover:underline">
              Rehberler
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