import { validateLfgText } from "@/lib/moderation";
import type {
  FriendshipState,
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

  const isAllowed =
    modResult.ok ?? modResult.valid ?? true;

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