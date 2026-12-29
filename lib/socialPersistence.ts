import { createInitialSocialSnapshot } from "@/lib/mockSocial";
import type { SocialStoreSnapshot } from "@/types/social";

const STORAGE_KEY = "lfg_tr_social_store_v1";

export function loadSocialSnapshot(): SocialStoreSnapshot {
  if (typeof window === "undefined") {
    return createInitialSocialSnapshot();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialSocialSnapshot();
    }

    const parsed = JSON.parse(raw) as Partial<SocialStoreSnapshot>;
    const initial = createInitialSocialSnapshot();

    if (!parsed.users || !parsed.rooms || !parsed.currentUserId) {
      return initial;
    }

    return {
      currentUserId: parsed.currentUserId,
      users: { ...initial.users, ...parsed.users },
      friendRequests: Array.isArray(parsed.friendRequests)
        ? parsed.friendRequests
        : initial.friendRequests,
      friendIds: Array.isArray(parsed.friendIds)
        ? parsed.friendIds
        : initial.friendIds,
      followingIds: Array.isArray(parsed.followingIds)
        ? parsed.followingIds
        : initial.followingIds,
      followerIds: Array.isArray(parsed.followerIds)
        ? parsed.followerIds
        : initial.followerIds,
      blockedUserIds: Array.isArray(parsed.blockedUserIds)
        ? parsed.blockedUserIds
        : initial.blockedUserIds,
      activeRoomId:
        parsed.activeRoomId !== undefined
          ? parsed.activeRoomId
          : initial.activeRoomId,
      rooms: { ...initial.rooms, ...parsed.rooms },
      reports: Array.isArray(parsed.reports)
        ? parsed.reports
        : initial.reports ?? [],
      feedPosts: Array.isArray(parsed.feedPosts)
        ? parsed.feedPosts
        : initial.feedPosts ?? [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : initial.notifications ?? [],
    };
  } catch {
    return createInitialSocialSnapshot();
  }
}

export function saveSocialSnapshot(snapshot: SocialStoreSnapshot): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Kota veya gizli pencere kısıtlarında sessizce geç
  }
}

export function clearSocialSnapshot(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sessizce geç
  }
}