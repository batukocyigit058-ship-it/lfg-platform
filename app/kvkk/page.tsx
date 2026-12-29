import Link from "next/link";

export const metadata = {
  title: "KVKK Aydınlatma Metni | RND (RealNightDuo)",
  description:
    "RND (RealNightDuo) 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında aydınlatma metni ve ilgili kişi hakları.",
};

export default function KvkkPage() {
  return (
    <div className="min-h-screen bg-[#0b0e17] px-4 py-10 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b87ff]">
              Kişisel Verilerin Korunması
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white">
              KVKK Aydınlatma Metni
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
            1. İşlenen Kişisel Veriler ve Amaçları
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında;{" "}
            <strong>RND (RealNightDuo)</strong> üzerinde hesap oluşturma, e-posta
            doğrulama, ilan yayınlama, oda sohbeti ve moderasyon süreçlerinin
            yürütülebilmesi amacıyla aşağıdaki veriler işlenebilir:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
            <li>
              <strong>Kimlik ve İletişim Bilgileri:</strong> Kayıt ve doğrulama
              sürecinde kullanılan e-posta adresi, kullanıcı adı (handle) ve
              görünen ad.
            </li>
            <li>
              <strong>Platform İçi Kullanım Verileri:</strong> Oluşturulan ilanlar,
              katılınan sohbet odaları, oyun tercihleri, biyografi ve mesaj
              kayıtları.
            </li>
            <li>
              <strong>Güvenlik ve Moderasyon Kayıtları:</strong> Şikayet bildirimleri,
              kural ihlali tespitleri ve kötüye kullanımı önlemeye yönelik temel
              işlem kayıtları.
            </li>
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">
            2. Veri Toplama Yöntemi ve Saklama
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Veriler, platforma kayıt olurken ve özellikleri kullanırken elektronik
            ortamda otomatik olarak toplanır. Hesap, ilan ve oda verileri Supabase
            altyapısında; LED ambiyans ve favori oyun gibi arayüz tercihleri ise
            yalnızca tarayıcının yerel depolama alanında (<code>localStorage</code>)
            saklanır.
          </p>
          <p className="text-sm leading-relaxed text-slate-300">
            <strong>Önemli Uyarı:</strong> İlan başlıklarına, açıklamalara veya
            oda sohbetlerine T.C. kimlik numarası, telefon numarası, açık adres
            gibi özel veya üçüncü kişilere ait veriler yazılmamalıdır.
          </p>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">
            3. KVKK Madde 11 Kapsamındaki Hakların
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            KVKK&apos;nın 11. maddesi uyarınca kişisel verilerinin işlenip
            işlenmediğini öğrenme, düzeltilmesini isteme, silinmesini/yok edilmesini
            talep etme ve itiraz etme haklarına sahipsin.
          </p>
          <p className="text-sm leading-relaxed text-slate-300">
            Taleplerini{" "}
            <span className="font-semibold text-white">
              realnightduo.destek@gmail.com
            </span>{" "}
            adresine iletebilir veya{" "}
            <Link
              href="/iletisim"
              className="text-[#9b87ff] underline underline-offset-2 hover:text-white"
            >
              İletişim
            </Link>{" "}
            sayfasını inceleyebilirsin.
          </p>
        </section>
      </div>
    </div>
  );
}