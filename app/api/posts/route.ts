import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { validateLfgText } from "@/lib/moderation";
import { supabase } from "@/lib/supabaseClient";

export type AgeGroup = "18-" | "18+";

export interface LfgPost {
  id: string;
  userId: string | null;
  nickname: string;
  game: string;
  rank: string;
  ageGroup: AgeGroup;
  mic: boolean;
  title?: string;
  description?: string;
  note: string;
  slots?: string;
  createdAt: string;
}

type ModerationResult = {
  ok?: boolean;
  valid?: boolean;
  reason?: string;
  error?: string;
};

interface DbPostRow {
  id: string;
  user_id: string | null;
  nickname: string;
  game: string;
  rank: string;
  age_group: string;
  mic: boolean;
  title: string | null;
  description: string | null;
  note: string;
  slots: string | null;
  created_at: string;
}

function mapRowToPost(row: DbPostRow): LfgPost {
  return {
    id: row.id,
    userId: row.user_id,
    nickname: row.nickname,
    game: row.game,
    rank: row.rank,
    ageGroup: row.age_group === "18-" ? "18-" : "18+",
    mic: Boolean(row.mic),
    title: row.title ?? undefined,
    description: row.description ?? undefined,
    note: row.note,
    slots: row.slots ?? undefined,
    createdAt: row.created_at,
  };
}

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

function parseSlots(body: Record<string, unknown>): string {
  const rawMax = Number(body.maxPlayers ?? body.max_players);
  if (Number.isFinite(rawMax) && rawMax >= 2) {
    return `1/${Math.min(20, Math.floor(rawMax))}`;
  }
  const rawSlots = cleanString(body.slots);
  if (/^\d+\/\d+$/.test(rawSlots)) return rawSlots;
  return "1/5";
}

function createAuthedClient(accessToken: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

async function getBearerUser(req: Request) {
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;

  const token = match[1].trim();
  if (!token) return null;

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;

  return { user: data.user, token };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const gameFilter = cleanString(searchParams.get("game"));

  let query = supabase
    .from("posts")
    .select("id, user_id, nickname, game, rank, age_group, mic, title, description, note, slots, created_at")
    .order("created_at", { ascending: false });

  if (gameFilter && gameFilter.toLowerCase() !== "all" && gameFilter !== "Tümü") {
    query = query.ilike("game", gameFilter);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  const posts = (data ?? []).map((row) => mapRowToPost(row as DbPostRow));
  return NextResponse.json(
    { ok: true, posts },
    {
      status: 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Geçersiz JSON gövdesi gönderildi." }, { status: 400 });
  }

  const auth = await getBearerUser(req);
  if (!auth) {
    return NextResponse.json({ error: "İlan açmak için giriş yapmalısın." }, { status: 401 });
  }

  const nickname = cleanString(body.nickname);
  const game = cleanString(body.game, "Valorant") || "Valorant";
  const rank = cleanString(body.rank, "Belirtilmedi") || "Belirtilmedi";
  const ageGroup: AgeGroup = body.ageGroup === "18-" ? "18-" : "18+";
  const mic = Boolean(body.mic);
  const title = cleanString(body.title);
  const description = cleanString(body.description);
  const note = cleanString(body.note ?? body.description ?? body.content);
  const slots = parseSlots(body);
  const acceptedRules = body.acceptedRules === true;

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

  const moderationError = checkModeration(`${nickname} ${title} ${description} ${note}`);
  if (moderationError) {
    return NextResponse.json({ error: moderationError }, { status: 400 });
  }

  const authedClient = createAuthedClient(auth.token) ?? supabase;

  const { data, error } = await authedClient
    .from("posts")
    .insert({
      user_id: auth.user.id,
      nickname,
      game,
      rank,
      age_group: ageGroup,
      mic,
      title,
      description,
      note,
      slots,
    })
    .select("id, user_id, nickname, game, rank, age_group, mic, title, description, note, slots, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "İlan kaydedilemedi." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { ok: true, post: mapRowToPost(data as DbPostRow) },
    { status: 201, headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = cleanString(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "Silinecek ilan id parametresi gerekli." }, { status: 400 });
  }

  const auth = await getBearerUser(req);
  if (!auth) {
    return NextResponse.json({ error: "İlan silmek için giriş yapmalısın." }, { status: 401 });
  }

  const { data: existing, error: readError } = await supabase
    .from("posts")
    .select("id, user_id")
    .eq("id", id)
    .maybeSingle();

  if (readError) {
    return NextResponse.json({ error: readError.message }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: "İlan bulunamadı." }, { status: 404 });
  }
  if (existing.user_id !== auth.user.id) {
    return NextResponse.json({ error: "Bu ilanı sadece açan kişi silebilir." }, { status: 403 });
  }

  const authedClient = createAuthedClient(auth.token) ?? supabase;
  const { data: deletedRows, error: deleteError } = await authedClient
    .from("posts")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("id");

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  if (!deletedRows || deletedRows.length === 0) {
    return NextResponse.json(
      { error: "Silme yetkisi reddedildi veya ilan zaten silinmiş." },
      { status: 403 }
    );
  }

  return NextResponse.json(
    { ok: true, deletedId: id },
    { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}