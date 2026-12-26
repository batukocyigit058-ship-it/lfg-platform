export type ModerationResult = {
  ok: boolean;
  reason?: string;
};

const LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
};

const BLOCKED_WORDS = [
  "amk",
  "aq",
  "orospu",
  "piç",
  "pic",
  "yarak",
  "yarrak",
  "siktir",
  "sg",
];

function normalizeForTextCheck(input: string): string {
  const lower = input
    .toLocaleLowerCase("tr-TR")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");

  const mapped = lower
    .split("")
    .map((ch) => LEET_MAP[ch] ?? ch)
    .join("");

  return mapped.replace(/[^a-zçğıöşü]/g, "");
}

function normalizeForDigits(input: string): string {
  return input.replace(/\D/g, "");
}

function normalizeForLinkCheck(input: string): string {
  return input
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+/g, "")
    .replace(/\(dot\)|\[dot\]|\(\.\)|\[\.\]/g, ".");
}

export function isValidTurkishId(value: string): boolean {
  if (!/^[1-9]\d{10}$/.test(value)) return false;
  const d = value.split("").map(Number);
  const oddSum = d[0] + d[2] + d[4] + d[6] + d[8];
  const evenSum = d[1] + d[3] + d[5] + d[7];
  const d10 = (((oddSum * 7 - evenSum) % 10) + 10) % 10;
  const d11 = d.slice(0, 10).reduce((a, b) => a + b, 0) % 10;
  return d[9] === d10 && d[10] === d11;
}

export function validateLfgText(text: string): ModerationResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, reason: "İlan açıklaması boş bırakılamaz." };
  }

  const linkNorm = normalizeForLinkCheck(trimmed);
  const hasLink =
    /(https?:\/\/|www\.|discord\.gg|t\.me|bit\.ly|[a-z0-9-]+\.(com|net|org|gg|io|tr|xyz))/i.test(
      linkNorm
    );
  if (hasLink) {
    return {
      ok: false,
      reason: "Güvenlik nedeniyle ilanda link veya Discord daveti paylaşılamaz.",
    };
  }

  const digits = normalizeForDigits(trimmed);
  const hasPhone = /(0?5\d{9})/.test(digits);
  if (hasPhone) {
    return {
      ok: false,
      reason: "Kişisel veri güvenliği için telefon numarası paylaşılamaz.",
    };
  }

  const elevenDigitMatches = digits.match(/\d{11}/g) ?? [];
  if (elevenDigitMatches.some((candidate) => isValidTurkishId(candidate))) {
    return {
      ok: false,
      reason: "T.C. kimlik numarası içeren ilanlar kabul edilmez.",
    };
  }

  const textNorm = normalizeForTextCheck(trimmed);
  const hasProfanity = BLOCKED_WORDS.some((word) => textNorm.includes(word));
  if (hasProfanity) {
    return {
      ok: false,
      reason: "İlan metninde uygunsuz ifade tespit edildi. Lütfen düzenle.",
    };
  }

  return { ok: true };
}