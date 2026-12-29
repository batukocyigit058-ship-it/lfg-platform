import { validateLfgText } from "@/lib/moderation";
import { supabase } from "@/lib/supabaseClient";
import type {
  FriendshipState,
  SocialFeedPost,
  SocialStoreSnapshot,
} from "@/types/social";

export interface GuardedTextResult {
  ok: boolean;
  error?: string;
}

export function guardSocialText(
  text: string,
  options?: { maxLength?: number; allowEmpty?: boolean }
): GuardedTextResult {
  const trimmed = text.trim();
  const maxLength = options?.maxLength ?? 400;

  if (!trimmed) {
    return options?.allowEmpty
      ? { ok: true }
      : { ok: false, error: "Metin boş bırakılamaz." };
  }

  if (trimmed.length > maxLength) {
    return {
      ok: false,
      error: `Metin en fazla ${maxLength} karakter olabilir.`,
    };
  }

  const modResult = validateLfgText(trimmed) as
    | boolean
    | { ok?: boolean; valid?: boolean; reason?: string; message?: string };

  if (typeof modResult === "boolean") {
    return modResult
      ? { ok: true }
      : {
          ok: false,
          error:
            "İçerik kurallarına uymayan ifade, bağlantı, telefon veya T.C. kimlik algılandı.",
        };
  }

  const isAllowed = modResult.ok ?? modResult.valid ?? true;

  if (!isAllowed) {
    return {
      ok: false,
      error:
        modResult.reason ??
        modResult.message ??
        "İçerik kurallarına uymayan ifade, bağlantı, telefon veya T.C. kimlik algılandı.",
    };
  }

  return { ok: true };
}

export function getFriendshipState(
  store: SocialStoreSnapshot,
  targetUserId: string
): FriendshipState {
  if (targetUserId === store.currentUserId) {
    return "none";
  }

  if (store.blockedUserIds.includes(targetUserId)) {
    return "blocked";
  }

  if (store.friendIds.includes(targetUserId)) {
    return "friends";
  }

  const hasOutgoing = store.friendRequests.some(
    (req) =>
      req.status === "pending" &&
      req.fromUserId === store.currentUserId &&
      req.toUserId === targetUserId
  );
  if (hasOutgoing) {
    return "outgoing_pending";
  }

  const hasIncoming = store.friendRequests.some(
    (req) =>
      req.status === "pending" &&
      req.fromUserId === targetUserId &&
      req.toUserId === store.currentUserId
  );
  if (hasIncoming) {
    return "incoming_pending";
  }

  return "none";
}

export function isFollowingUser(
  store: SocialStoreSnapshot,
  targetUserId: string
): boolean {
  return store.followingIds.includes(targetUserId);
}

/**
 * Supabase `follows` tablosundan kullanıcının takip ettiği ID'leri çeker.
 */
export async function fetchFollowingUserIds(userId: string): Promise<string[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", userId);

  if (error || !Array.isArray(data)) return [];
  return data
    .map((row) => (row as { following_id?: string }).following_id)
    .filter((id): id is string => Boolean(id));
}

/**
 * Supabase `follows` tablosundan kullanıcıyı takip eden ID'leri çeker.
 */
export async function fetchFollowerUserIds(userId: string): Promise<string[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("following_id", userId);

  if (error || !Array.isArray(data)) return [];
  return data
    .map((row) => (row as { follower_id?: string }).follower_id)
    .filter((id): id is string => Boolean(id));
}

/**
 * Supabase `follows` tablosundan kullanıcının gerçek takipçi sayısını döndürür.
 */
export async function fetchFollowerCount(userId: string): Promise<number> {
  if (!userId) return 0;
  const { count, error } = await supabase
    .from("follows")
    .select("*", { count: "exact", head: true })
    .eq("following_id", userId);

  if (error || typeof count !== "number") return 0;
  return count;
}

/**
 * Takip / takipten çıkma durumunu Supabase `follows` tablosuna yazar.
 */
export async function syncFollowToSupabase(params: {
  followerId: string;
  followingId: string;
  follow: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const { followerId, followingId, follow } = params;
  if (!followerId || !followingId || followerId === followingId) {
    return { ok: false, error: "Geçersiz takip hedefi." };
  }

  if (follow) {
    const { error } = await supabase
      .from("follows")
      .upsert(
        { follower_id: followerId, following_id: followingId },
        { onConflict: "follower_id,following_id" }
      );
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", followerId)
    .eq("following_id", followingId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/**
 * Instagram-style ranking score:
 * - Likes (x3) + Comments (x4) + Dwell seconds (x0.4)
 * - Affinity boost if user follows the author or shares a favorite game
 * - Time decay so stale posts naturally rotate out
 */
export function computeFeedRankingScore(
  post: SocialFeedPost,
  options?: {
    followingIds?: string[];
    favoriteGames?: string[];
    nowMs?: number;
  }
): number {
  const nowMs = options?.nowMs ?? Date.now();
  const createdMs = new Date(post.createdAt).getTime();
  const ageHours = Number.isFinite(createdMs)
    ? Math.max(0, (nowMs - createdMs) / 3_600_000)
    : 24;

  const engagement =
    post.likesCount * 3 +
    post.commentsCount * 4 +
    Math.min(post.dwellSeconds, 300) * 0.4;

  const affinity =
    (options?.followingIds?.includes(post.authorId) ? 12 : 0) +
    (options?.favoriteGames?.includes(post.gameSlug) ? 6 : 0);

  const recencyDecay = Math.pow(ageHours + 2, 1.15);

  return (engagement + affinity + 2) / recencyDecay;
}

export function rankDiscoveryFeedPosts(
  posts: SocialFeedPost[],
  options?: {
    followingIds?: string[];
    favoriteGames?: string[];
    blockedUserIds?: string[];
    minEngagementThreshold?: number;
  }
): SocialFeedPost[] {
  const blocked = new Set(options?.blockedUserIds ?? []);
  const following = new Set(options?.followingIds ?? []);
  const threshold = options?.minEngagementThreshold ?? 0;

  return posts
    .filter((post) => {
      if (blocked.has(post.authorId)) return false;
      const totalSignals =
        post.likesCount + post.commentsCount + Math.floor(post.dwellSeconds / 15);
      if (following.has(post.authorId)) return true;
      return totalSignals >= threshold;
    })
    .slice()
    .sort(
      (a, b) =>
        computeFeedRankingScore(b, options) - computeFeedRankingScore(a, options)
    );
}