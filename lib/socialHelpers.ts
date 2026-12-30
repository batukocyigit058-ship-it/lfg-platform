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

export type DbNotificationType = "follow" | "friend_request" | "friend_accept" | "dm";

export type DbNotificationRow = {
  id: string;
  recipient_id: string;
  actor_id: string;
  actor_handle: string;
  type: DbNotificationType;
  preview?: string | null;
  read: boolean;
  created_at: string;
};

export type DirectMessageRow = {
  id: string;
  sender_id: string;
  recipient_id: string;
  sender_handle: string;
  content: string;
  created_at: string;
};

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
      .insert({ follower_id: followerId, following_id: followingId });

    if (error && error.code !== "23505") {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }

  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", followerId)
    .eq("following_id", followingId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/**
 * Karşı hesaba kalıcı bildirim kaydı düşürür (`public.notifications`).
 */
export async function createNotificationInSupabase(params: {
  recipientId: string;
  actorId: string;
  actorHandle: string;
  type: DbNotificationType;
  preview?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { recipientId, actorId, actorHandle, type, preview } = params;
  if (!recipientId || !actorId || recipientId === actorId) {
    return { ok: false, error: "Geçersiz bildirim hedefi." };
  }

  const { error } = await supabase.from("notifications").insert({
    recipient_id: recipientId,
    actor_id: actorId,
    actor_handle: actorHandle || "oyuncu",
    type,
    preview: preview ?? null,
    read: false,
  });

  return error ? { ok: false, error: error.message } : { ok: true };
}

/**
 * Kullanıcının gelen bildirimlerini Supabase'den çeker.
 */
export async function fetchNotificationsForUser(
  userId: string
): Promise<DbNotificationRow[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("notifications")
    .select("id, recipient_id, actor_id, actor_handle, type, preview, read, created_at")
    .eq("recipient_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error || !Array.isArray(data)) return [];
  return data as DbNotificationRow[];
}

export async function markNotificationReadInSupabase(
  notificationId: string
): Promise<void> {
  if (!notificationId) return;
  await supabase
    .from("notifications")
    .update({ read: true })
    .eq("id", notificationId);
}

export async function markAllNotificationsReadInSupabase(
  userId: string
): Promise<void> {
  if (!userId) return;
  await supabase
    .from("notifications")
    .update({ read: true })
    .eq("recipient_id", userId)
    .eq("read", false);
}

/**
 * İki kullanıcı arasındaki odaya bağlı olmayan özel mesajları (DM) çeker.
 */
export async function fetchDirectMessages(
  userId: string,
  peerId: string
): Promise<DirectMessageRow[]> {
  if (!userId || !peerId) return [];
  const { data, error } = await supabase
    .from("direct_messages")
    .select("id, sender_id, recipient_id, sender_handle, content, created_at")
    .or(
      `and(sender_id.eq.${userId},recipient_id.eq.${peerId}),and(sender_id.eq.${peerId},recipient_id.eq.${userId})`
    )
    .order("created_at", { ascending: true })
    .limit(100);

  if (error || !Array.isArray(data)) return [];
  return data as DirectMessageRow[];
}

/**
 * Özel mesaj (DM) gönderir.
 */
export async function sendDirectMessageInSupabase(params: {
  senderId: string;
  recipientId: string;
  senderHandle: string;
  content: string;
}): Promise<{ ok: boolean; error?: string; row?: DirectMessageRow }> {
  const { senderId, recipientId, senderHandle, content } = params;
  if (!senderId || !recipientId || senderId === recipientId) {
    return { ok: false, error: "Geçersiz alıcı." };
  }

  const guarded = guardSocialText(content, { maxLength: 500 });
  if (!guarded.ok) {
    return { ok: false, error: guarded.error };
  }

  const { data, error } = await supabase
    .from("direct_messages")
    .insert({
      sender_id: senderId,
      recipient_id: recipientId,
      sender_handle: senderHandle || "oyuncu",
      content: content.trim(),
    })
    .select("id, sender_id, recipient_id, sender_handle, content, created_at")
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, row: data as DirectMessageRow };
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