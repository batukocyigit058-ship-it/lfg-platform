import type {
  FriendRequest,
  GameSlug,
  LfgRoomSession,
  SocialStoreSnapshot,
  UserProfile,
} from "@/types/social";

export const GAME_LABELS: Record<GameSlug, string> = {
  lol: "League of Legends",
  pubg: "PUBG Mobile",
  fifa: "EA FC / FIFA",
  valorant: "VALORANT",
  cs2: "Counter-Strike 2",
  metin2: "Metin2",
  minecraft: "Minecraft",
  roblox: "Roblox",
};

export const MOCK_USERS: Record<string, UserProfile> = {};

export const MOCK_FRIEND_REQUESTS: FriendRequest[] = [];

export const MOCK_ROOMS: Record<string, LfgRoomSession> = {};

export function createInitialSocialSnapshot(): SocialStoreSnapshot {
  return {
    currentUserId: "",
    users: {},
    friendRequests: [],
    friendIds: [],
    followingIds: [],
    followerIds: [],
    blockedUserIds: [],
    activeRoomId: "",
    rooms: {},
  };
}