import Link from "next/link";

export const metadata = {
  title: "Hakkımızda | RND (RealNightDuo)",
  description:
    "RND (RealNightDuo), oyuncuların ücretsiz ve güvenli bir şekilde takım arkadaşı bulabilmesi için kurulmuş topluluk platformudur.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#0b0e17] px-4 py-10 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b87ff]">
              Kurumsal &amp; Platform Bilgisi
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white">
              Hakkımızda — RND (RealNightDuo)
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              realnightduo.com • Ücretsiz, şeffaf ve güvenli oyuncu buluşma alanı
            </p>
          </div>
          <Link
            href="/"
            className="rounded-xl border border-white/15 bg-[#171e2f] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#6d4aff]"
          >
            ← İlanlara Dön
          </Link>
        </header>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">1. Biz Kimiz?</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            <strong>RND (RealNightDuo)</strong>, çevrim içi oyunlarda tek başına
            oynamak istemeyen; kendi oyun tarzına, seviyesine ve iletişim tercihine
            uygun takım arkadaşı arayan oyuncular için geliştirilmiş bağımsız bir
            topluluk platformudur. Amacımız, karmaşık ve güven vermeyen gruplar
            yerine sade, hızlı ve doğrudan eşleşmeye odaklı bir deneyim sunmaktır.
          </p>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">2. Platform Nasıl Çalışır?</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            RND, oyuncuların birbirleriyle doğrudan oyunda değil, önce güvenli bir
            ön-sohbet ortamında tanışması üzerine kuruludur:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
            <li>
              <strong>İlan Oluşturma ve Filtreleme:</strong> Oyun, rank, yaş grubu,
              mikrofon zorunluluğu ve oda kişi sınırı gibi kriterlerle net ilanlar
              açabilir veya mevcut ilanları filtreleyebilirsin.
            </li>
            <li>
              <strong>Sohbet Odası Sistemi:</strong> Bir ilandaki{" "}
              <em>Katıl</em> butonuna bastığında doğrudan o ilana ait sohbet odasına
              alınırsın. Takım arkadaşlarınla burada konuşup anlaştıktan sonra
              birbirinizi oyun içinde ekleyebilirsiniz.
            </li>
            <li>
              <strong>Kişiselleştirilebilir Arayüz:</strong> Favori oyunlarını
              sabitleyebilir, sosyal sekmesinden bağlantılarını yönetebilir ve LED
              ambiyans ayarlarıyla görünümü kendine göre düzenleyebilirsin.
            </li>
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">
            3. İlkelerimiz: Ücretsiz, Ticari İşlemsiz ve Güvenli
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.07] bg-[#171e2f] p-4">
              <h3 className="text-sm font-semibold text-white">Para Dönmez</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Platformda ücretli üyelik, boost, hesap satışı, item/skin ticareti
                veya aracılık hizmeti kesinlikle bulunmaz.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#171e2f] p-4">
              <h3 className="text-sm font-semibold text-white">
                Otomatik Moderasyon
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                İlan ve oda mesajlarında küfür, spam, harici davet bağlantıları,
                telefon numarası ve T.C. kimlik numarası paylaşımı engellenir.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#171e2f] p-4">
              <h3 className="text-sm font-semibold text-white">
                Doğrulanmış Hesaplar
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                E-posta doğrulama ve şikayet kayıt mekanizmasıyla sahte hesapların
                ve kötüye kullanımın önüne geçilmesi hedeflenir.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">4. Vizyonumuz ve İletişim</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            RND (RealNightDuo), her oyuncunun saygılı ve keyifli bir iletişim
            ortamında kendine kalıcı oyun arkadaşları edinebilmesi için sürekli
            geliştirilmektedir. Öneri, geri bildirim veya iş birliği taleplerin
            için{" "}
            <span className="font-semibold text-white">
              realnightduo.destek@gmail.com
            </span>{" "}
            adresinden bize ulaşabilir, platform kurallarını{" "}
            <Link
              href="/kurallar"
              className="text-[#9b87ff] underline underline-offset-2 hover:text-white"
            >
              Kurallar &amp; 5651
            </Link>{" "}
            sayfasından inceleyebilirsin.
          </p>
        </section>
      </div>
    </div>
  );
}