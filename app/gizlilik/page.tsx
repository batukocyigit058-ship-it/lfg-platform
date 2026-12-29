import Link from "next/link";

export const metadata = {
  title: "Gizlilik Politikası | RND (RealNightDuo)",
  description:
    "RND (RealNightDuo) gizlilik politikası, çerez kullanımı ve üçüncü taraf reklam/analitik hizmetleri hakkında bilgilendirme.",
};

export default function GizlilikPage() {
  return (
    <div className="min-h-screen bg-[#0b0e17] px-4 py-10 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b87ff]">
              Gizlilik &amp; Çerezler
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white">
              Gizlilik Politikası
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              RND (RealNightDuo) • Son güncelleme: 29 Aralık 2026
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
          <h2 className="text-base font-bold text-white">
            1. Toplanan Bilgiler ve Kullanım Amacı
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            <strong>RND (RealNightDuo)</strong>, kullanıcıların güvenli bir
            şekilde giriş yapabilmesi, ilan oluşturabilmesi ve sohbet odalarına
            katılabilmesi için yalnızca hizmetin çalışmasına yönelik temel hesap
            bilgilerini (e-posta, kullanıcı adı, profil tercihleri) ve işlem
            kayıtlarını kullanır.
          </p>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">
            2. Yerel Depolama ve Çerezler
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            LED ambiyans rengi, parlaklık ayarı ve favori oyun seçimleri gibi
            kişiselleştirme tercihlerin tarayıcının yerel depolama alanında (
            <code>localStorage</code>) saklanır. Oturum yönetimi için gerekli
            kimlik doğrulama verileri ise güvenli biçimde tarayıcıda tutulur.
          </p>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">
            3. Üçüncü Taraf Hizmetler ve Google AdSense
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Platformda ziyaretçi trafiğini ölçmek ve ücretsiz hizmeti sürdürmek
            amacıyla analitik veya reklam hizmetleri (örneğin{" "}
            <strong>Google AdSense</strong> ve <strong>Google Analytics</strong>)
            kullanılabilir. Bu sağlayıcılar, önceki ziyaretlerine dayalı olarak
            reklam sunmak veya site kullanımını analiz etmek için çerezler ya da
            benzeri teknolojiler kullanabilir.
          </p>
          <p className="text-sm leading-relaxed text-slate-300">
            Çerez tercihlerini dilediğin zaman tarayıcı ayarlarından
            kısıtlayabilir veya silebilirsin. Reklam kişiselleştirme ayarlarını
            Google&apos;ın reklam ayarları sayfasından da yönetebilirsin.
          </p>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">4. Veri Güvenliği ve İletişim</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Kişisel verilerin korunması ve gizlilik ilkelerimizle ilgili her
            türlü soru veya talebin için{" "}
            <span className="font-semibold text-white">
              realnightduo.destek@gmail.com
            </span>{" "}
            adresine yazabilir, detaylı veri işleme esaslarını{" "}
            <Link
              href="/kvkk"
              className="text-[#9b87ff] underline underline-offset-2 hover:text-white"
            >
              KVKK Aydınlatma Metni
            </Link>{" "}
            sayfasından inceleyebilirsin.
          </p>
        </section>
      </div>
    </div>
  );
}