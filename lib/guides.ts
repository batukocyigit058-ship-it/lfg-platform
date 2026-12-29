export interface GuidePost {
  slug: string;
  title: string;
  game: string;
  readTime: string;
  summary: string;
  sections: { heading: string; paragraphs: string[] }[];
}

export const GUIDES: GuidePost[] = [
  {
    slug: "valorant-ve-cs2-icin-duo-bulma-rehberi",
    title: "Valorant ve CS2'de Kalıcı Duo Bulma ve İletişim Rehberi",
    game: "Valorant & CS2",
    readTime: "4 dk",
    summary:
      "Rastgele eşleşmelerde tilt olmadan takım sinerjisi kurmak, oda sohbetinde rol paylaşımı yapmak ve güvenli ekleme adımları.",
    sections: [
      {
        heading: "İlk Sohbette Netleştirilmesi Gerekenler",
        paragraphs: [
          "RealNightDuo oda sisteminde doğrudan maç kuyruğuna girmek yerine önce kısa bir sohbetle tempo ve hedef uyumu yakalamak maç kalitesini artırır.",
          "Mikrofon kullanımı, ajan veya rol esnekliği ve oynanan saat aralığı ilk dakikada konuşulursa yarıda kalan oyunlar azalır.",
        ],
      },
      {
        heading: "Oyun İçi Ekleme ve Hesap Güvenliği",
        paragraphs: [
          "Kişisel bilgi paylaşmadan oyun içi etiket üzerinden ekleme yapın ve sürekli uyum sağladığınız oyuncuları favori listenize alın.",
        ],
      },
    ],
  },
  {
    slug: "lol-ve-pubg-takim-iletisimi",
    title: "LoL ve PUBG Squad/Duo İletişiminde Yapılan 5 Hata",
    game: "LoL & PUBG",
    readTime: "4 dk",
    summary:
      "Koridor baskısı ve alan rotasyonlarında sesli karmaşayı önleyen kısa callout alışkanlıkları.",
    sections: [
      {
        heading: "Kısa ve Eyleme Dönük Çağrılar",
        paragraphs: [
          "Uzun savunmalar yerine konum, sayı avantajı ve bekleme süresi gibi tek kelimelik bilgiler karar hızını yükseltir.",
        ],
      },
    ],
  },
  {
    slug: "fifa-ve-fc-pro-clubs-co-op-takim-kurma",
    title: "FIFA / EA FC Co-op ve Pro Clubs'ta Uyumlu Kadro Kurma Rehberi",
    game: "FIFA",
    readTime: "5 dk",
    summary:
      "Pas temposu, savunma çizgisi ve rol disiplini üzerinden rastgele eşleşmeler yerine kalıcı takım arkadaşları bulma adımları.",
    sections: [
      {
        heading: "İlan Açarken Netleştirilmesi Gereken Roller",
        paragraphs: [
          "Spor oyunlarında yalnızca genel bir takım ilanı açmak yerine aranan mevkiyi (örneğin merkez orta saha, bek veya kaleci) ve tercih edilen oyun hızını baştan yazmak bekleme süresini azaltır.",
          "RealNightDuo oda sohbetinde ilk olarak kısa pas mı yoksa hızlı geçiş oyunu mu oynandığını netleştirmek, ilk yarıda kopan kadroların önüne geçer.",
        ],
      },
      {
        heading: "İletişim ve Baskı Yönetimi",
        paragraphs: [
          "Savunma arkasına sarkan koşularda ve pres tetiklerinde tek kelimelik uyarılar kullanmak ses kanalını temiz tutar.",
          "Hatalı pas sonrası suçlama yerine bir sonraki pozisyonun yerleşimine odaklanan oyuncularla kurulan listeler uzun vadede daha yüksek galibiyet oranı getirir.",
        ],
      },
    ],
  },
  {
    slug: "metin2-parti-farm-ve-lonca-guvenligi",
    title: "Metin2'de Güvenli Parti, Farm ve Lonca Arkadaşı Seçme Rehberi",
    game: "Metin2",
    readTime: "6 dk",
    summary:
      "Bölge paylaşımı, drop düzeni ve hesap güvenliği kurallarını baştan koyarak uzun soluklu MMORPG grupları oluşturma.",
    sections: [
      {
        heading: "Farm ve Boss Rotasyonlarında Şeffaflık",
        paragraphs: [
          "MMORPG oturumlarında anlaşmazlıkların çoğu eşya paylaşımı ve saat dilimi belirsizliğinden çıkar. Odaya girer girmez hedef harita, süre ve paylaşım kuralını yazılı olarak özetlemek güven kurar.",
          "RealNightDuo üzerinde para, hesap satışı veya takas yasak olduğu için ilanların yalnızca birlikte oynama ve görev tamamlama amacıyla açılması topluluk kalitesini korur.",
        ],
      },
      {
        heading: "Hesap ve Kişisel Veri Koruması",
        paragraphs: [
          "Oyun içi sohbetlerde şifre, doğrulama kodu veya kişisel iletişim bilgisi paylaşmaktan kaçının; eşleşmeleri yalnızca oyun içi kullanıcı adları üzerinden yürütün.",
        ],
      },
    ],
  },
  {
    slug: "minecraft-ve-roblox-sunucu-ekibi-rehberi",
    title: "Minecraft ve Roblox'ta Güvenilir Build, Survival ve Mini-Oyun Ekibi Kurma",
    game: "Minecraft & Roblox",
    readTime: "5 dk",
    summary:
      "Yaş grubu, mod/paket uyumu ve kurallı oda sohbetiyle keyifli sandbox ve topluluk seansları planlama.",
    sections: [
      {
        heading: "Mod, Sürüm ve Yaş Filtresi Uyumu",
        paragraphs: [
          "Sandbox oyunlarda zaman kaybının en büyük nedeni sürüm veya eklenti uyuşmazlığıdır. İlan başlığında sürüm bilgisini ve mikrofon beklentisini açıkça belirtmek doğru oyuncuyu çeker.",
          "Özellikle +18 veya chill etiketli odalarda beklentilerin baştan eşleşmesi, seansların yarım kalmasını engeller.",
        ],
      },
      {
        heading: "Topluluk Kuralları ve Moderasyon",
        paragraphs: [
          "Harici davet bağlantıları veya spam içerik yerine oda içi kısa koordinasyon kullanmak yeni tanışılan oyuncularla güvenli bir başlangıç sağlar.",
        ],
      },
    ],
  },
];