export type GameSlug =
  | "lol"
  | "pubg"
  | "fifa"
  | "valorant"
  | "cs2"
  | "metin2"
  | "minecraft"
  | "roblox";

export type MainTab = "kesfet" | "sosyal" | "profil";

export type OnlineStatus = "online" | "in-room" | "away" | "offline";

export type FriendshipState =
  | "none"
  | "outgoing_pending"
  | "incoming_pending"
  | "friends"
  | "blocked";

export type ModerationReportReason =
  | "profanity"
  | "harassment"
  | "spam_link"
  | "personal_data"
  | "underage_risk"
  | "other";

export type ModerationReportStatus =
  | "pending"
  | "warned"
  | "removed"
  | "dismissed";

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetUserId: string;
  targetType: "user" | "room_message" | "post";
  targetId: string;
  reason: ModerationReportReason;
  note?: string;
  status: ModerationReportStatus;
  createdAt: string;
  resolvedAt?: string;
}

export interface FeedPostComment {
  id: string;
  authorId: string;
  authorHandle: string;
  authorDisplayName: string;
  authorAvatarUrl?: string;
  body: string;
  createdAt: string;
}

export type SocialNotificationType =
  | "like"
  | "comment"
  | "follow"
  | "friend_request"
  | "friend_accept";

export interface SocialNotification {
  id: string;
  type: SocialNotificationType;
  actorId: string;
  actorHandle: string;
  actorDisplayName: string;
  postId?: string;
  preview?: string;
  createdAt: string;
  read: boolean;
}

export interface SocialFeedPost {
  id: string;
  authorId: string;
  authorHandle: string;
  authorDisplayName: string;
  authorAvatarUrl?: string;
  gameSlug: GameSlug;
  caption: string;
  mediaUrl?: string;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  dwellSeconds: number;
  likedByUserIds: string[];
  comments?: FeedPostComment[];
}

export interface UserProfile {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  city?: string;
  favoriteGames: GameSlug[];
  primaryRankByGame: Partial<Record<GameSlug, string>>;
  status: OnlineStatus;
  followersCount: number;
  followingCount: number;
  friendsCount: number;
  trustScore: number;
  createdAt: string;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  note: string;
  gameSlug: GameSlug;
  status: "pending" | "accepted" | "declined";
  createdAt: string;
}

export interface FollowEdge {
  followerId: string;
  followingId: string;
  createdAt: string;
}

export interface RoomParticipant {
  userId: string;
  role: "host" | "member";
  ready: boolean;
  joinedAt: string;
}

export interface RoomChatMessage {
  id: string;
  roomId: string;
  gameSlug: GameSlug;
  senderId: string;
  body: string;
  createdAt: string;
  systemEvent?: "joined" | "left" | "ready_check";
}

export interface LfgRoomSession {
  id: string;
  postId: string;
  gameSlug: GameSlug;
  title: string;
  hostId: string;
  maxPlayers: number;
  micRequired: boolean;
  participants: RoomParticipant[];
  messages: RoomChatMessage[];
  updatedAt: string;
}

export interface SocialStoreSnapshot {
  currentUserId: string;
  users: Record<string, UserProfile>;
  friendRequests: FriendRequest[];
  friendIds: string[];
  followingIds: string[];
  followerIds: string[];
  blockedUserIds: string[];
  activeRoomId: string | null;
  rooms: Record<string, LfgRoomSession>;
  reports?: ModerationReport[];
  feedPosts?: SocialFeedPost[];
  notifications?: SocialNotification[];
}