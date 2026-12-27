import { createInitialSocialSnapshot } from "@/lib/mockSocial";
import { guardSocialText } from "@/lib/socialHelpers";
import type {
  FriendRequest,
  GameSlug,
  ModerationReport,
  ModerationReportReason,
  ModerationReportStatus,
  RoomChatMessage,
  SocialStoreSnapshot,
  UserProfile,
} from "@/types/social";

export type SocialAction =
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

export function socialReducer(
  state: SocialStoreSnapshot,
  action: SocialAction
): SocialStoreSnapshot {
  const meId = state.currentUserId;

  switch (action.type) {
    case "RESET_SOCIAL_STORE":
      return createInitialSocialSnapshot();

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

      // Aynı handle başka bir kullanıcıya aitse engelle; kendi kaydını güncellemeye izin ver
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
        return createInitialSocialSnapshot();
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
      const check = guardSocialText(action.bio, { maxLength: 240 });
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