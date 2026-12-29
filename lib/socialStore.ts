import { createInitialSocialSnapshot } from "@/lib/mockSocial";
import { guardSocialText } from "@/lib/socialHelpers";
import type {
  FeedPostComment,
  FriendRequest,
  GameSlug,
  ModerationReport,
  ModerationReportReason,
  ModerationReportStatus,
  RoomChatMessage,
  SocialFeedPost,
  SocialNotification,
  SocialNotificationType,
  SocialStoreSnapshot,
  UserProfile,
} from "@/types/social";

export type SocialAction =
  | {
      type: "HYDRATE_USERS";
      profiles: Array<{
        id: string;
        handle: string;
        display_name: string;
        avatar_url?: string | null;
        bio?: string | null;
      }>;
    }
  | {
      type: "REGISTER_USER";
      userId?: string;
      displayName: string;
      handle: string;
      city?: string;
      bio?: string;
      favoriteGames: GameSlug[];
    }
  | { type: "SWITCH_USER"; userId: string }
  | {
      type: "SEND_FRIEND_REQUEST";
      toUserId: string;
      note: string;
      gameSlug: GameSlug;
    }
  | {
      type: "RESPOND_FRIEND_REQUEST";
      requestId: string;
      action: "accepted" | "declined";
    }
  | { type: "TOGGLE_FOLLOW"; targetUserId: string }
  | { type: "TOGGLE_BLOCK"; targetUserId: string }
  | { type: "UPDATE_BIO"; bio: string }
  | { type: "SELECT_ROOM"; roomId: string }
  | { type: "JOIN_ROOM"; roomId: string; postId?: string; gameSlug?: GameSlug; title?: string }
  | { type: "LEAVE_ROOM"; roomId: string }
  | { type: "TOGGLE_ROOM_READY"; roomId: string }
  | { type: "SEND_ROOM_MESSAGE"; roomId: string; body: string }
  | {
      type: "CREATE_FEED_POST";
      gameSlug: GameSlug;
      caption: string;
      mediaUrl?: string;
      authorAvatarUrl?: string;
    }
  | { type: "TOGGLE_FEED_LIKE"; postId: string }
  | { type: "ADD_FEED_COMMENT_COUNT"; postId: string; delta?: number }
  | { type: "ADD_FEED_COMMENT"; postId: string; body: string; authorAvatarUrl?: string }
  | { type: "RECORD_FEED_DWELL"; postId: string; seconds: number }
  | { type: "MARK_NOTIFICATION_READ"; notificationId: string }
  | { type: "MARK_ALL_NOTIFICATIONS_READ" }
  | {
      type: "REPORT_CONTENT";
      targetUserId: string;
      targetType: "user" | "room_message" | "post";
      targetId: string;
      roomId?: string;
      reason: ModerationReportReason;
      note?: string;
    }
  | {
      type: "RESOLVE_REPORT";
      reportId: string;
      resolution: Extract<ModerationReportStatus, "warned" | "removed" | "dismissed">;
      roomId?: string;
    }
  | { type: "RESET_SOCIAL_STORE" };

function appendNotification(
  state: SocialStoreSnapshot,
  payload: {
    type: SocialNotificationType;
    actorId: string;
    postId?: string;
    preview?: string;
  }
): SocialNotification[] {
  const actor = state.users[payload.actorId];
  const notification: SocialNotification = {
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: payload.type,
    actorId: payload.actorId,
    actorHandle: actor?.handle ?? "oyuncu",
    actorDisplayName: actor?.displayName ?? "Oyuncu",
    postId: payload.postId,
    preview: payload.preview,
    createdAt: new Date().toISOString(),
    read: false,
  };
  return [notification, ...(state.notifications ?? [])].slice(0, 60);
}

export function socialReducer(
  state: SocialStoreSnapshot,
  action: SocialAction
): SocialStoreSnapshot {
  const meId = state.currentUserId;

  switch (action.type) {
    case "HYDRATE_USERS": {
      if (!Array.isArray(action.profiles) || action.profiles.length === 0) {
        return state;
      }

      const nextUsers: Record<string, UserProfile> = { ...state.users };
      let changed = false;

      for (const row of action.profiles) {
        const cleanId = row.id?.trim();
        const cleanHandle = (row.handle || "")
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "");
        if (!cleanId || !cleanHandle) continue;

        const displayName = (row.display_name || cleanHandle).trim();
        const existing = nextUsers[cleanId];

        if (existing) {
          const mergedAvatar = row.avatar_url?.trim() || existing.avatarUrl;
          const mergedBio = row.bio?.trim() ?? existing.bio;
          if (
            existing.handle !== cleanHandle ||
            existing.displayName !== displayName ||
            existing.avatarUrl !== mergedAvatar ||
            existing.bio !== mergedBio
          ) {
            nextUsers[cleanId] = {
              ...existing,
              handle: cleanHandle,
              displayName,
              avatarUrl: mergedAvatar,
              bio: mergedBio,
            };
            changed = true;
          }
        } else {
          nextUsers[cleanId] = {
            id: cleanId,
            handle: cleanHandle,
            displayName,
            avatarUrl: row.avatar_url?.trim() || "/avatars/avatar-1.png",
            bio: row.bio?.trim() || "",
            city: "",
            favoriteGames: ["valorant"],
            primaryRankByGame: {},
            status: "online",
            followersCount: 0,
            followingCount: 0,
            friendsCount: 0,
            trustScore: 100,
            createdAt: new Date().toISOString(),
          };
          changed = true;
        }
      }

      return changed ? { ...state, users: nextUsers } : state;
    }

    case "RESET_SOCIAL_STORE":
      return {
        ...createInitialSocialSnapshot(),
        feedPosts: [],
        notifications: [],
      };

    case "REGISTER_USER": {
      const cleanName = action.displayName.trim();
      const cleanHandle = action.handle
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "");

      if (cleanName.length < 2 || cleanHandle.length < 2) {
        return state;
      }

      const resolvedUserId = action.userId?.trim() || `u_${Date.now()}`;

      const handleTakenByOther = Object.entries(state.users).some(
        ([id, u]) => id !== resolvedUserId && u.handle.toLowerCase() === cleanHandle
      );
      if (handleTakenByOther) {
        return state;
      }

      const nameCheck = guardSocialText(cleanName, { maxLength: 40 });
      const handleCheck = guardSocialText(cleanHandle, { maxLength: 24 });
      const bioText = (action.bio ?? "").trim();
      const bioCheck = guardSocialText(bioText, {
        maxLength: 240,
        allowEmpty: true,
      });

      if (!nameCheck.ok || !handleCheck.ok || !bioCheck.ok) {
        return state;
      }

      const favGames: GameSlug[] =
        action.favoriteGames.length > 0 ? action.favoriteGames : ["valorant"];
      const existingUser = state.users[resolvedUserId];

      const nextUser: UserProfile = existingUser
        ? {
            ...existingUser,
            handle: cleanHandle,
            displayName: cleanName,
            city: action.city?.trim() || existingUser.city,
            bio: bioText || existingUser.bio,
            favoriteGames: favGames,
          }
        : {
            id: resolvedUserId,
            handle: cleanHandle,
            displayName: cleanName,
            avatarUrl: `/games/${favGames[0]}.png`,
            bio: bioText || "",
            city: action.city?.trim() || "",
            favoriteGames: favGames,
            primaryRankByGame: {},
            status: "online",
            followersCount: 0,
            followingCount: 0,
            friendsCount: 0,
            trustScore: 100,
            createdAt: new Date().toISOString(),
          };

      return {
        ...state,
        currentUserId: resolvedUserId,
        users: {
          ...state.users,
          [resolvedUserId]: nextUser,
        },
        friendIds: existingUser ? state.friendIds : [],
        followingIds: existingUser ? state.followingIds : [],
        followerIds: existingUser ? state.followerIds : [],
        blockedUserIds: existingUser ? state.blockedUserIds : [],
      };
    }

    case "SWITCH_USER": {
      if (!action.userId) {
        return {
          ...createInitialSocialSnapshot(),
          feedPosts: [],
          notifications: [],
        };
      }
      if (!state.users[action.userId]) return state;
      return {
        ...state,
        currentUserId: action.userId,
      };
    }

    case "SEND_FRIEND_REQUEST": {
      if (!meId || action.toUserId === meId || state.blockedUserIds.includes(action.toUserId)) {
        return state;
      }
      if (state.friendIds.includes(action.toUserId)) {
        return state;
      }
      const check = guardSocialText(action.note, { maxLength: 180 });
      if (!check.ok) {
        return state;
      }
      const existsPending = state.friendRequests.some(
        (r) =>
          r.status === "pending" &&
          ((r.fromUserId === meId && r.toUserId === action.toUserId) ||
            (r.fromUserId === action.toUserId && r.toUserId === meId))
      );
      if (existsPending) {
        return state;
      }
      const newReq: FriendRequest = {
        id: `fr_${Date.now()}`,
        fromUserId: meId,
        toUserId: action.toUserId,
        note: action.note.trim(),
        gameSlug: action.gameSlug,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      return {
        ...state,
        friendRequests: [newReq, ...state.friendRequests],
        notifications: appendNotification(state, {
          type: "friend_request",
          actorId: meId,
          preview: action.note.trim(),
        }),
      };
    }

    case "RESPOND_FRIEND_REQUEST": {
      if (!meId) return state;
      const target = state.friendRequests.find((r) => r.id === action.requestId);
      if (!target || target.status !== "pending") {
        return state;
      }
      const updatedRequests = state.friendRequests.map((r) =>
        r.id === action.requestId ? { ...r, status: action.action } : r
      );
      if (action.action !== "accepted") {
        return { ...state, friendRequests: updatedRequests };
      }
      const otherId = target.fromUserId === meId ? target.toUserId : target.fromUserId;
      const nextFriendIds = state.friendIds.includes(otherId)
        ? state.friendIds
        : [...state.friendIds, otherId];
      return {
        ...state,
        friendRequests: updatedRequests,
        friendIds: nextFriendIds,
        notifications: appendNotification(state, {
          type: "friend_accept",
          actorId: otherId,
          preview: "Arkadaşlık isteği kabul edildi.",
        }),
      };
    }

    case "TOGGLE_FOLLOW": {
      if (!meId || action.targetUserId === meId) return state;
      const already = state.followingIds.includes(action.targetUserId);
      return {
        ...state,
        followingIds: already
          ? state.followingIds.filter((id) => id !== action.targetUserId)
          : [...state.followingIds, action.targetUserId],
        notifications: already
          ? state.notifications
          : appendNotification(state, {
              type: "follow",
              actorId: meId,
              preview: `@${state.users[action.targetUserId]?.handle ?? "oyuncu"} takip edildi.`,
            }),
      };
    }

    case "TOGGLE_BLOCK": {
      if (!meId || action.targetUserId === meId) return state;
      const isBlocked = state.blockedUserIds.includes(action.targetUserId);
      if (isBlocked) {
        return {
          ...state,
          blockedUserIds: state.blockedUserIds.filter((id) => id !== action.targetUserId),
        };
      }
      return {
        ...state,
        blockedUserIds: [...state.blockedUserIds, action.targetUserId],
        friendIds: state.friendIds.filter((id) => id !== action.targetUserId),
        followingIds: state.followingIds.filter((id) => id !== action.targetUserId),
      };
    }

    case "UPDATE_BIO": {
      const check = guardSocialText(action.bio, { maxLength: 240, allowEmpty: true });
      if (!check.ok || !meId || !state.users[meId]) return state;
      return {
        ...state,
        users: {
          ...state.users,
          [meId]: {
            ...state.users[meId],
            bio: action.bio.trim(),
          },
        },
      };
    }

    case "SELECT_ROOM": {
      if (!state.rooms[action.roomId]) return state;
      return { ...state, activeRoomId: action.roomId };
    }

    case "JOIN_ROOM": {
      if (!meId) return state;
      const existing = state.rooms[action.roomId];
      if (!existing) {
        const gameSlug = action.gameSlug ?? "valorant";
        const createdRoom = {
          id: action.roomId,
          postId: action.postId ?? `post_${action.roomId}`,
          gameSlug,
          title: action.title ?? "Yeni LFG Odası",
          hostId: meId,
          maxPlayers: 5,
          micRequired: true,
          updatedAt: new Date().toISOString(),
          participants: [
            { userId: meId, role: "host" as const, ready: true, joinedAt: new Date().toISOString() },
          ],
          messages: [],
        };
        return {
          ...state,
          activeRoomId: action.roomId,
          rooms: { ...state.rooms, [action.roomId]: createdRoom },
        };
      }

      const alreadyIn = existing.participants.some((p) => p.userId === meId);
      const nextParticipants = alreadyIn
        ? existing.participants
        : [
            ...existing.participants,
            { userId: meId, role: "member" as const, ready: false, joinedAt: new Date().toISOString() },
          ];

      return {
        ...state,
        activeRoomId: action.roomId,
        rooms: {
          ...state.rooms,
          [action.roomId]: {
            ...existing,
            participants: nextParticipants,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    }

    case "LEAVE_ROOM": {
      if (!meId) return state;
      const room = state.rooms[action.roomId];
      if (!room) return state;
      const filtered = room.participants.filter((p) => p.userId !== meId);
      const nextActive =
        state.activeRoomId === action.roomId
          ? Object.keys(state.rooms).find((id) => id !== action.roomId) ?? null
          : state.activeRoomId;
      return {
        ...state,
        activeRoomId: nextActive,
        rooms: {
          ...state.rooms,
          [action.roomId]: {
            ...room,
            participants: filtered,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    }

    case "TOGGLE_ROOM_READY": {
      if (!meId) return state;
      const room = state.rooms[action.roomId];
      if (!room) return state;
      return {
        ...state,
        rooms: {
          ...state.rooms,
          [action.roomId]: {
            ...room,
            participants: room.participants.map((p) =>
              p.userId === meId ? { ...p, ready: !p.ready } : p
            ),
            updatedAt: new Date().toISOString(),
          },
        },
      };
    }

    case "SEND_ROOM_MESSAGE": {
      if (!meId) return state;
      const room = state.rooms[action.roomId];
      if (!room) return state;
      const check = guardSocialText(action.body, { maxLength: 280 });
      if (!check.ok) return state;

      const msg: RoomChatMessage = {
        id: `m_${Date.now()}`,
        roomId: room.id,
        gameSlug: room.gameSlug,
        senderId: meId,
        body: action.body.trim(),
        createdAt: new Date().toISOString(),
      };

      return {
        ...state,
        rooms: {
          ...state.rooms,
          [action.roomId]: {
            ...room,
            messages: [...room.messages, msg],
            updatedAt: msg.createdAt,
          },
        },
      };
    }

    case "CREATE_FEED_POST": {
      if (!meId) return state;
      const author = state.users[meId];
      const check = guardSocialText(action.caption, { maxLength: 320 });
      if (!check.ok) return state;

      const cleanMediaUrl = action.mediaUrl?.trim();
      const isSafeMedia =
        !cleanMediaUrl ||
        /^https?:\/\//i.test(cleanMediaUrl) ||
        cleanMediaUrl.startsWith("data:image/") ||
        cleanMediaUrl.startsWith("/");

      const post: SocialFeedPost = {
        id: `feed_${Date.now()}`,
        authorId: meId,
        authorHandle: author?.handle ?? "oyuncu",
        authorDisplayName: author?.displayName ?? "Oyuncu",
        authorAvatarUrl: action.authorAvatarUrl ?? author?.avatarUrl,
        gameSlug: action.gameSlug,
        caption: action.caption.trim(),
        mediaUrl: isSafeMedia ? cleanMediaUrl : undefined,
        createdAt: new Date().toISOString(),
        likesCount: 0,
        commentsCount: 0,
        dwellSeconds: 0,
        likedByUserIds: [],
        comments: [],
      };

      return {
        ...state,
        feedPosts: [post, ...(state.feedPosts ?? [])],
      };
    }

    case "TOGGLE_FEED_LIKE": {
      if (!meId) return state;
      const currentFeed = state.feedPosts ?? [];
      let likedNow = false;
      let targetPost: SocialFeedPost | undefined;

      const nextFeed = currentFeed.map((post) => {
        if (post.id !== action.postId) return post;
        targetPost = post;
        const liked = post.likedByUserIds.includes(meId);
        likedNow = !liked;
        const nextLikedBy = liked
          ? post.likedByUserIds.filter((id) => id !== meId)
          : [...post.likedByUserIds, meId];
        return {
          ...post,
          likedByUserIds: nextLikedBy,
          likesCount: Math.max(0, post.likesCount + (liked ? -1 : 1)),
        };
      });

      return {
        ...state,
        feedPosts: nextFeed,
        notifications:
          likedNow && targetPost
            ? appendNotification(state, {
                type: "like",
                actorId: meId,
                postId: targetPost.id,
                preview: targetPost.caption,
              })
            : state.notifications,
      };
    }

    case "ADD_FEED_COMMENT_COUNT": {
      const delta = action.delta ?? 1;
      const currentFeed = state.feedPosts ?? [];
      return {
        ...state,
        feedPosts: currentFeed.map((post) =>
          post.id === action.postId
            ? { ...post, commentsCount: Math.max(0, post.commentsCount + delta) }
            : post
        ),
      };
    }

    case "ADD_FEED_COMMENT": {
      if (!meId) return state;
      const check = guardSocialText(action.body, { maxLength: 200 });
      if (!check.ok) return state;

      const author = state.users[meId];
      const comment: FeedPostComment = {
        id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        authorId: meId,
        authorHandle: author?.handle ?? "oyuncu",
        authorDisplayName: author?.displayName ?? "Oyuncu",
        authorAvatarUrl: action.authorAvatarUrl ?? author?.avatarUrl,
        body: action.body.trim(),
        createdAt: new Date().toISOString(),
      };

      const currentFeed = state.feedPosts ?? [];
      let commentedPost: SocialFeedPost | undefined;

      const nextFeed = currentFeed.map((post) => {
        if (post.id !== action.postId) return post;
        commentedPost = post;
        const existingComments = post.comments ?? [];
        const nextComments = [...existingComments, comment];
        return {
          ...post,
          comments: nextComments,
          commentsCount: nextComments.length,
        };
      });

      return {
        ...state,
        feedPosts: nextFeed,
        notifications: commentedPost
          ? appendNotification(state, {
              type: "comment",
              actorId: meId,
              postId: commentedPost.id,
              preview: comment.body,
            })
          : state.notifications,
      };
    }

    case "RECORD_FEED_DWELL": {
      const safeSec = Math.max(0, Math.min(600, Math.floor(action.seconds)));
      if (safeSec <= 0) return state;
      const currentFeed = state.feedPosts ?? [];
      return {
        ...state,
        feedPosts: currentFeed.map((post) =>
          post.id === action.postId
            ? { ...post, dwellSeconds: post.dwellSeconds + safeSec }
            : post
        ),
      };
    }

    case "MARK_NOTIFICATION_READ": {
      const current = state.notifications ?? [];
      return {
        ...state,
        notifications: current.map((n) =>
          n.id === action.notificationId ? { ...n, read: true } : n
        ),
      };
    }

    case "MARK_ALL_NOTIFICATIONS_READ": {
      const current = state.notifications ?? [];
      return {
        ...state,
        notifications: current.map((n) => ({ ...n, read: true })),
      };
    }

    case "REPORT_CONTENT": {
      if (!meId || action.targetUserId === meId) return state;
      const noteText = (action.note ?? "").trim();
      const noteCheck = guardSocialText(noteText, {
        maxLength: 220,
        allowEmpty: true,
      });
      if (!noteCheck.ok) return state;

      const report: ModerationReport = {
        id: `rep_${Date.now()}`,
        reporterId: meId,
        targetUserId: action.targetUserId,
        targetType: action.targetType,
        targetId: action.targetId,
        reason: action.reason,
        note: noteText || undefined,
        status: "pending",
        createdAt: new Date().toISOString(),
      };

      return {
        ...state,
        reports: [report, ...(state.reports ?? [])],
      };
    }

    case "RESOLVE_REPORT": {
      const reports = state.reports ?? [];
      const targetReport = reports.find((r) => r.id === action.reportId);
      if (!targetReport) return state;

      const resolvedAt = new Date().toISOString();
      const nextReports = reports.map((r) =>
        r.id === action.reportId
          ? { ...r, status: action.resolution, resolvedAt }
          : r
      );

      let nextUsers = state.users;
      if (action.resolution === "warned" && state.users[targetReport.targetUserId]) {
        const current = state.users[targetReport.targetUserId];
        nextUsers = {
          ...state.users,
          [targetReport.targetUserId]: {
            ...current,
            trustScore: Math.max(0, current.trustScore - 15),
          },
        };
      }

      let nextRooms = state.rooms;
      if (
        action.resolution === "removed" &&
        targetReport.targetType === "room_message"
      ) {
        const targetRoomId = action.roomId ?? state.activeRoomId;
        if (targetRoomId && state.rooms[targetRoomId]) {
          const room = state.rooms[targetRoomId];
          nextRooms = {
            ...state.rooms,
            [targetRoomId]: {
              ...room,
              messages: room.messages.filter((m) => m.id !== targetReport.targetId),
              updatedAt: resolvedAt,
            },
          };
        }
      }

      return {
        ...state,
        users: nextUsers,
        rooms: nextRooms,
        reports: nextReports,
      };
    }

    default:
      return state;
  }
}