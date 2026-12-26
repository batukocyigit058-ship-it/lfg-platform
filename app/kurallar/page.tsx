import Link from "next/link";

export const metadata = {
  title: "Kurallar, KVKK ve 5651 İletişim | LFG.TR",
  description:
    "Topluluk kuralları, para/hesap satışı yasağı, KVKK aydınlatma metni ve 5651 kapsamındaki şikayet/iletişim kanalları.",
};

export default function RulesPage() {
  return (
    <div className="min-h-screen bg-[#0b0e17] px-4 py-10 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b87ff]">
              Yasal &amp; Topluluk Bilgilendirmesi
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white">
              Topluluk Kuralları, KVKK ve 5651 İletişim
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Son güncelleme: 26 Aralık 2026 • Para veya hesap ticareti yapılmaz.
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
          <h2 className="text-base font-bold text-white">1. Topluluk Kuralları</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
            <li>
              Platform yalnızca oyun arkadaşı (LFG) bulma ve oda içi ön-sohbet amacı taşır;
              hesap/boost/item satışı, takas veya site içi ödeme bulunmaz.
            </li>
            <li>
              Küfür, nefret söylemi, taciz, dolandırıcılık girişimi ve spam bağlantılar
              otomatik filtreler ve moderasyon tarafından engellenir.
            </li>
            <li>
              18 yaş altı kullanıcıların güvenliği için yaş grubu etiketlerine uyulmalı,
              özel buluşma veya kişisel iletişim taleplerinde dikkatli olunmalıdır.
            </li>
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">
            2. 6698 Sayılı KVKK Aydınlatma Metni
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            İlan, profil ve oda sohbeti süreçlerinde işlenen kullanıcı adı, biyografi,
            oyun tercihleri ve moderasyon kayıtları yalnızca platform işleyişi,
            güvenlik denetimi ve kötüye kullanımın önlenmesi amacıyla kullanılır.
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
            <li>
              <strong>Kişisel Veri Yasağı:</strong> İlanlara ve sohbetlere T.C. kimlik
              numarası, telefon numarası veya üçüncü kişilere ait özel veriler girilmemelidir.
            </li>
            <li>
              <strong>Saklama ve Kalıcılık:</strong> Beta aşamasında bazı sosyal/LED tercihleri
              tarayıcı yerel depolamasında (`localStorage`) tutulur; veritabanı geçişinde
              yalnızca zorunlu profil ve moderasyon kayıtları saklanır.
            </li>
            <li>
              <strong>İlgili Kişi Hakları:</strong> KVKK m. 11 kapsamındaki erişim, düzeltme,
              silme ve itiraz taleplerini aşağıdaki iletişim kanalından iletebilirsin.
            </li>
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#111724] p-6">
          <h2 className="text-base font-bold text-white">
            3. 5651 Sayılı Kanun Kapsamında İletişim &amp; Uyar-Kaldır
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Hukuka aykırı olduğu değerlendirilen ilan, profil veya oda mesajları için önce
            içerik üzerindeki <strong>Şikayet Et</strong> akışını kullanabilir, ardından
            <strong>Profil &gt; Moderasyon &amp; Şikayet Kayıtları</strong> üzerinden
            durumu takip edebilirsin.
          </p>
          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.07] bg-[#171e2f] p-4 text-xs">
              <p className="font-semibold text-white">İçerik &amp; KVKK İletişim</p>
              <p className="mt-1 text-slate-300">destek@lfg-platform.local</p>
              <p className="mt-1 text-slate-400">
                Canlı yayında kendi alan adını ve kurumsal e-postanı tanımla.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#171e2f] p-4 text-xs">
              <p className="font-semibold text-white">İnceleme &amp; Müdahale</p>
              <p className="mt-1 text-slate-300">
                Uyarı (güven puanı düşümü), içerik kaldırma ve hesap engelleme.
              </p>
              <p className="mt-1 text-slate-400">
                Acil güvenlik ihlallerinde ilgili kayıtlar delil olarak saklanır.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}