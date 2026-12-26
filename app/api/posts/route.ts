import { NextResponse } from "next/server";
import { validateLfgText } from "@/lib/moderation";

export type AgeGroup = "18-" | "18+";

export interface LfgPost {
  id: number;
  nickname: string;
  game: string;
  rank: string;
  ageGroup: AgeGroup;
  mic: boolean;
  note: string;
  createdAt: string;
}

type ModerationResult = {
  ok?: boolean;
  valid?: boolean;
  reason?: string;
  error?: string;
};

// Geçici bellek deposu (sonraki adımda Supabase ile değiştirilecek)
const globalForPosts = globalThis as typeof globalThis & {
  __lfgPostsStore?: LfgPost[];
};

const postsStore: LfgPost[] =
  globalForPosts.__lfgPostsStore ??
  (globalForPosts.__lfgPostsStore = [
    {
      id: 1,
      nickname: "Apex_Sova",
      game: "Valorant",
      rank: "Dia 2",
      ageGroup: "18+",
      mic: true,
      note: "Yücelik kasmak için info veren Duelist/Smoke arıyoruz.",
      createdAt: new Date().toISOString(),
    },
    {
      id: 2,
      nickname: "Zeynep_Jett",
      game: "Valorant",
      rank: "Belirtilmedi",
      ageGroup: "18+",
      mic: false,
      note: "Chill derecesiz takılmalık, toxic olmayan ekip arıyorum.",
      createdAt: new Date().toISOString(),
    },
  ]);

function checkModeration(text: string): string | null {
  const result = validateLfgText(text) as ModerationResult | boolean | null | undefined;
  if (typeof result === "boolean") {
    return result ? null : "İlan moderasyon kurallarına uymuyor.";
  }
  if (result && typeof result === "object") {
    const isAllowed = result.ok ?? result.valid ?? true;
    if (!isAllowed) {
      return result.error || result.reason || "İlan moderasyon kurallarına uymuyor.";
    }
  }
  return null;
}

function cleanString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const gameFilter = cleanString(searchParams.get("game"));

  const filtered =
    gameFilter && gameFilter.toLowerCase() !== "all"
      ? postsStore.filter(
          (item) => item.game.toLowerCase() === gameFilter.toLowerCase()
        )
      : postsStore;

  return NextResponse.json({ ok: true, posts: filtered }, { status: 200 });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;

  if (!body) {
    return NextResponse.json(
      { error: "Geçersiz JSON gövdesi gönderildi." },
      { status: 400 }
    );
  }

  const nickname = cleanString(body.nickname);
  const game = cleanString(body.game, "Valorant") || "Valorant";
  const rank = cleanString(body.rank, "Belirtilmedi") || "Belirtilmedi";
  const ageGroup: AgeGroup = body.ageGroup === "18-" ? "18-" : "18+";
  const mic = Boolean(body.mic);
  const note = cleanString(body.note ?? body.description ?? body.content);
  const acceptedRules = body.acceptedRules === undefined ? true : Boolean(body.acceptedRules);

  if (nickname.length < 2 || note.length < 5) {
    return NextResponse.json(
      { error: "Takma ad en az 2, ilan notu en az 5 karakter olmalı." },
      { status: 400 }
    );
  }

  if (!acceptedRules) {
    return NextResponse.json(
      { error: "Topluluk kurallarını onaylamalısın." },
      { status: 400 }
    );
  }

  const combined = `${nickname} ${note}`;
  const moderationError = checkModeration(combined);
  if (moderationError) {
    return NextResponse.json({ error: moderationError }, { status: 400 });
  }

  const post: LfgPost = {
    id: Date.now(),
    nickname,
    game,
    rank,
    ageGroup,
    mic,
    note,
    createdAt: new Date().toISOString(),
  };

  postsStore.unshift(post);

  return NextResponse.json({ ok: true, post }, { status: 201 });
}