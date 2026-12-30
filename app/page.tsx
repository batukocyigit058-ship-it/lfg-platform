"use client";

import React, { useEffect, useState, useMemo, useCallback, useReducer, useRef } from "react";
import Link from "next/link";
import { AuthModal } from "@/components/AuthModal";
import HomeSeoIntro from "@/components/HomeSeoIntro";
import { LfgSidebar, type SidebarGameItem } from "@/components/LfgSidebar";
import { SocialHubSection } from "@/components/SocialHubSection";
import { supabase } from "@/lib/supabaseClient";
import { fetchProfilesDirectory, signOutUser } from "@/lib/authService";
import {
  clearSocialSnapshot,
  loadSocialSnapshot,
  saveSocialSnapshot,
} from "@/lib/socialPersistence";
import {
  createNotificationInSupabase,
  fetchDirectMessages,
  fetchFollowerCount,
  fetchFollowerUserIds,
  fetchFollowingUserIds,
  fetchNotificationsForUser,
  markAllNotificationsReadInSupabase,
  markNotificationReadInSupabase,
  sendDirectMessageInSupabase,
  syncFollowToSupabase,
  type DbNotificationRow,
  type DirectMessageRow,
} from "@/lib/socialHelpers";
import { socialReducer } from "@/lib/socialStore";
import type { GameSlug, MainTab } from "@/types/social";

type Post = {
  id?: string | number;
  userId?: string | null;
  user_id?: string | null;
  game?: string;
  title?: string;
  description?: string;
  content?: string;
  note?: string;
  nickname?: string;
  author?: string;
  rank?: string;
  mode?: string;
  ageGroup?: "18-" | "18+";
  mic?: boolean;
  slots?: string;
  maxPlayers?: number;
  max_players?: number;
  isLive?: boolean;
  created_at?: string;
  createdAt?: string;
};

type GameItem = {
  id: string;
  name: string;
  tag: string;
  badge: string;
  accent: string;
  logo?: string;
  slug?: GameSlug;
};

type SessionUserSummary = {
  id: string;
  email?: string;
  handle: string;
  displayName: string;
  avatarUrl?: string;
};

type RoomParticipantRow = {
  room_id: string;
  user_id: string;
};

type ActiveRoomState = {
  roomId: string;
  postId: string;
  gameSlug: GameSlug;
  gameName: string;
  title: string;
  maxPlayers: number;
};

type RoomMessageRow = {
  id: string;
  room_id: string;
  user_id: string;
  author_name: string;
  content: string;
  created_at: string;
};

const ROOM_TTL_MS = 15 * 60 * 1000;
const MAX_PLAYER_OPTIONS = [2, 3, 4, 5, 6, 8, 10] as const;

const PRESET_AVATARS = [
  "/avatars/avatar-1.png",
  "/avatars/avatar-2.png",
  "/avatars/avatar-3.png",
  "/avatars/avatar-4.png",
  "/avatars/avatar-5.png",
  "/avatars/avatar-6.png",
];

function isValidAvatarUrl(url?: string | null): boolean {
  if (!url) return false;
  if (PRESET_AVATARS.includes(url)) return true;
  return /^https?:\/\//i.test(url) || url.startsWith("data:image/");
}

const GAMES: GameItem[] = [
  { id: "Tümü", name: "Tüm Oyunlar", tag: "Hepsi", badge: "ALL", accent: "#71717a" },
  { id: "League of Legends", name: "League of Legends", tag: "MOBA", badge: "LOL", accent: "#c89b3c", logo: "/games/lol.png", slug: "lol" },
  { id: "PUBG: Battlegrounds", name: "PUBG", tag: "BR", badge: "PUBG", accent: "#eab308", logo: "/games/pubg.png", slug: "pubg" },
  { id: "FIFA", name: "FIFA", tag: "Spor", badge: "FIFA", accent: "#10b981", logo: "/games/fifa.png", slug: "fifa" },
  { id: "Valorant", name: "Valorant", tag: "FPS", badge: "VAL", accent: "#ff4655", logo: "/games/valorant.png", slug: "valorant" },
  { id: "Counter-Strike 2", name: "CS2", tag: "FPS", badge: "CS2", accent: "#f59e0b", logo: "/games/cs2.png", slug: "cs2" },
  { id: "Metin2", name: "Metin2", tag: "MMORPG", badge: "M2", accent: "#3b82f6", logo: "/games/metin2.png", slug: "metin2" },
  { id: "Minecraft", name: "Minecraft", tag: "Survival", badge: "MC", accent: "#22c55e", logo: "/games/minecraft.png", slug: "minecraft" },
  { id: "Roblox", name: "Roblox", tag: "Sandbox", badge: "RBLX", accent: "#e11d48", logo: "/games/roblox.png", slug: "roblox" },
];

const BASE_SIDEBAR_GAMES: SidebarGameItem[] = [
  { id: "League of Legends", name: "League of Legends", activeCount: 0, logo: "/games/lol.png", badge: "LOL", accent: "#c89b3c" },
  { id: "Valorant", name: "Valorant", activeCount: 0, logo: "/games/valorant.png", badge: "VAL", accent: "#ff4655" },
  { id: "PUBG: Battlegrounds", name: "PUBG", activeCount: 0, logo: "/games/pubg.png", badge: "PUBG", accent: "#eab308" },
  { id: "FIFA", name: "FIFA", activeCount: 0, logo: "/games/fifa.png", badge: "FIFA", accent: "#10b981" },
  { id: "Counter-Strike 2", name: "CS2", activeCount: 0, logo: "/games/cs2.png", badge: "CS2", accent: "#f59e0b" },
  { id: "Metin2", name: "Metin2", activeCount: 0, logo: "/games/metin2.png", badge: "M2", accent: "#3b82f6" },
  { id: "Minecraft", name: "Minecraft", activeCount: 0, logo: "/games/minecraft.png", badge: "MC", accent: "#22c55e" },
  { id: "Roblox", name: "Roblox", activeCount: 0, logo: "/games/roblox.png", badge: "RBLX", accent: "#e11d48" },
  { id: "Diğer / Sohbet", name: "Diğer / Sohbet", activeCount: 0, badge: "SOH", accent: "#64748b", isChat: true },
];

const FILTER_CHIPS = [
  { id: "Tümü", label: "Tümü" },
  { id: "Dereceli", label: "Dereceli" },
  { id: "Eğlence/Chill", label: "Eğlence/Chill" },
  { id: "Yaş +18", label: "Yaş +18" },
  { id: "Mikrofon Zorunlu", label: "Mikrofon Zorunlu" },
] as const;

const ANNOUNCEMENTS: Array<{ id: number; badge: string; title: string; text: string }> = [];

const LED_PRESETS = [
  { name: "Neon Mor", color: "#a855f7" },
  { name: "Siber Mavi", color: "#38bdf8" },
  { name: "Zümrüt Yeşil", color: "#10b981" },
  { name: "Kızıl", color: "#f43f5e" },
  { name: "Altın", color: "#f59e0b" },
];

function mapGameToSlug(gameName?: string): GameSlug {
  const key = (gameName || "").toLowerCase();
  if (key.includes("league") || key === "lol") return "lol";
  if (key.includes("pubg")) return "pubg";
  if (key.includes("fifa") || key.includes("fc")) return "fifa";
  if (key.includes("cs2") || key.includes("counter")) return "cs2";
  if (key.includes("metin2")) return "metin2";
  if (key.includes("minecraft")) return "minecraft";
  if (key.includes("roblox")) return "roblox";
  return "valorant";
}

function parseMaxPlayers(post: Post): number {
  const rawNum = post.maxPlayers ?? post.max_players;
  if (typeof rawNum === "number" && Number.isFinite(rawNum) && rawNum >= 2) {
    return Math.min(20, Math.floor(rawNum));
  }
  const match = post.slots?.match(/\/\s*(\d+)/);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed >= 2) return Math.min(20, parsed);
  }
  return 5;
}

function formatRelativeTime(iso?: string): { text: string; live: boolean } {
  if (!iso) return { text: "Canlı", live: true };
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { text: "Canlı", live: true };
  const diffMin = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMin < 2) return { text: "Canlı", live: true };
  if (diffMin < 60) return { text: `${diffMin} dk önce`, live: false };
  const diffHour = Math.floor(diffMin / 60);
  return { text: `${diffHour} sa önce`, live: false };
}

function formatClock(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function formatTopNotificationText(type: string, actorHandle: string, preview?: string | null) {
  if (type === "like") return `@${actorHandle} paylaşımını beğendi.`;
  if (type === "comment") return `@${actorHandle} yorum yaptı${preview ? `: "${preview}"` : "."}`;
  if (type === "follow") return preview || `@${actorHandle} seni takip etti.`;
  if (type === "dm") return preview || `@${actorHandle} sana özel mesaj gönderdi.`;
  if (type === "friend_request") return `@${actorHandle} arkadaşlık isteği gönderdi.`;
  if (type === "friend_accept") return `@${actorHandle} arkadaşlık isteğini kabul etti.`;
  return `@${actorHandle} etkileşimde bulundu.`;
}

export default function HomePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGame, setSelectedGame] = useState("Tümü");
  const [activeChip, setActiveChip] = useState<string>("Tümü");
  const [searchQuery, setSearchQuery] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [followNotice, setFollowNotice] = useState<string | null>(null);
  const [followerCount, setFollowerCount] = useState<number>(0);
  const [followerUserIds, setFollowerUserIds] = useState<string[]>([]);
  const [dbFollowingIds, setDbFollowingIds] = useState<string[]>([]);
  const [followBusyIds, setFollowBusyIds] = useState<string[]>([]);
  const [dbNotifications, setDbNotifications] = useState<DbNotificationRow[]>([]);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);
  const [dbParticipants, setDbParticipants] = useState<RoomParticipantRow[]>([]);

  const [isDmOpen, setIsDmOpen] = useState(false);
  const [dmPeerId, setDmPeerId] = useState<string | null>(null);
  const [dmMessages, setDmMessages] = useState<DirectMessageRow[]>([]);
  const [dmInput, setDmInput] = useState("");
  const [dmLoading, setDmLoading] = useState(false);
  const [dmSending, setDmSending] = useState(false);
  const [dmError, setDmError] = useState<string | null>(null);
  const dmBottomRef = useRef<HTMLDivElement | null>(null);

  const [activeRoom, setActiveRoom] = useState<ActiveRoomState | null>(null);
  const [roomMessages, setRoomMessages] = useState<RoomMessageRow[]>([]);
  const [roomInput, setRoomInput] = useState("");
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomSending, setRoomSending] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [roomNotice, setRoomNotice] = useState<string | null>(null);
  const roomBottomRef = useRef<HTMLDivElement | null>(null);
  const socialChatBottomRef = useRef<HTMLDivElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [authUser, setAuthUser] = useState<SessionUserSummary | null>(null);
  const sessionUserId = authUser?.id ?? null;

  const [socialStore, dispatchSocial] = useReducer(
    socialReducer,
    undefined,
    loadSocialSnapshot
  );
  const [activeSection, setActiveSection] = useState<"ilanlar" | "sosyal" | "kullanici_ara">("ilanlar");
  const [socialTab, setSocialTab] = useState<MainTab>("kesfet");
  const [viewedUserId, setViewedUserId] = useState<string | null>(null);
  const [socialHydrated, setSocialHydrated] = useState(false);
  const [isHeaderNotifOpen, setIsHeaderNotifOpen] = useState(false);

  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarTick, setAvatarTick] = useState(0);

  const [favoriteGameIds, setFavoriteGameIds] = useState<string[]>([]);
  const [allGamesOpen, setAllGamesOpen] = useState(true);

  const [game, setGame] = useState("Valorant");
  const [nickname, setNickname] = useState("");
  const [rank, setRank] = useState("Belirtilmedi");
  const [maxPlayers, setMaxPlayers] = useState<number>(5);
  const [ageGroup, setAgeGroup] = useState<"18-" | "18+">("18+");
  const [mic, setMic] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [acceptedRules, setAcceptedRules] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [ledEnabled, setLedEnabled] = useState(false);
  const [ledColor, setLedColor] = useState("#7c5cff");
  const [ledIntensity, setLedIntensity] = useState(18);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onAvatar = () => setAvatarTick((t) => t + 1);
    window.addEventListener("rnd:avatar-updated", onAvatar);
    return () => window.removeEventListener("rnd:avatar-updated", onAvatar);
  }, []);

  const currentUser = authUser
    ? socialStore.users[authUser.id] ?? {
        id: authUser.id,
        handle: authUser.handle,
        displayName: authUser.displayName,
      }
    : null;

  const currentAvatarUrl = useMemo(() => {
    void avatarTick;
    if (!authUser) return null;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`rnd_avatar_${authUser.id}`);
      if (isValidAvatarUrl(saved)) return saved;
    }
    if (isValidAvatarUrl(authUser.avatarUrl)) {
      return authUser.avatarUrl || null;
    }
    return PRESET_AVATARS[0] || null;
  }, [authUser, avatarTick]);

  const unreadNotificationsCount = dbNotifications.filter((n) => !n.read).length;

  const effectiveFollowingIds = useMemo(() => {
    return Array.from(
      new Set([...(dbFollowingIds ?? []), ...(socialStore.followingIds ?? [])])
    );
  }, [dbFollowingIds, socialStore.followingIds]);

  const storeWithDbFollows = useMemo(
    () => ({
      ...socialStore,
      followingIds: effectiveFollowingIds,
    }),
    [effectiveFollowingIds, socialStore]
  );

  const dmContacts = useMemo(() => {
    const usersList = Object.values(socialStore.users).filter(
      (u) => u.id !== sessionUserId && !socialStore.blockedUserIds.includes(u.id)
    );
    return usersList.sort((a, b) => {
      const aFollow = effectiveFollowingIds.includes(a.id) ? 1 : 0;
      const bFollow = effectiveFollowingIds.includes(b.id) ? 1 : 0;
      if (aFollow !== bFollow) return bFollow - aFollow;
      return a.handle.localeCompare(b.handle, "tr");
    });
  }, [effectiveFollowingIds, sessionUserId, socialStore.blockedUserIds, socialStore.users]);

  const syncProfilesDirectory = useCallback(async () => {
    const rows = await fetchProfilesDirectory(100);
    if (rows.length > 0) {
      dispatchSocial({ type: "HYDRATE_USERS", profiles: rows });
    }
  }, []);

  const refreshFollowStats = useCallback(async (userId: string) => {
    if (!userId) return;
    const [count, followerIds, followingIds] = await Promise.all([
      fetchFollowerCount(userId),
      fetchFollowerUserIds(userId),
      fetchFollowingUserIds(userId),
    ]);
    setFollowerCount(count);
    setFollowerUserIds(followerIds);
    setDbFollowingIds(followingIds);
  }, []);

  const refreshNotifications = useCallback(async (userId: string) => {
    if (!userId) {
      setDbNotifications([]);
      return;
    }
    const rows = await fetchNotificationsForUser(userId);
    setDbNotifications(rows);
  }, []);

  const openUserProfile = useCallback(
    (targetUserId: string) => {
      if (!targetUserId) return;
      setActiveRoom(null);
      setIsDmOpen(false);
      setActiveSection("sosyal");
      setSocialTab("profil");
      setViewedUserId(targetUserId === sessionUserId ? null : targetUserId);
    },
    [sessionUserId]
  );

  const openDirectChatWith = useCallback(
    (targetUserId: string) => {
      if (!sessionUserId) {
        setIsAuthModalOpen(true);
        return;
      }
      if (!targetUserId || targetUserId === sessionUserId) return;
      setDmPeerId(targetUserId);
      setIsDmOpen(true);
      setIsHeaderNotifOpen(false);
    },
    [sessionUserId]
  );

  const handleToggleFollowPersisted = useCallback(
    async (targetUserId: string) => {
      if (!sessionUserId) {
        setIsAuthModalOpen(true);
        return;
      }
      if (targetUserId === sessionUserId) return;
      if (followBusyIds.includes(targetUserId)) return;

      const currentlyFollowing = effectiveFollowingIds.includes(targetUserId);
      const nextFollow = !currentlyFollowing;

      setFollowBusyIds((prev) => [...prev, targetUserId]);
      dispatchSocial({ type: "TOGGLE_FOLLOW", targetUserId });
      setDbFollowingIds((prev) =>
        nextFollow
          ? Array.from(new Set([...prev, targetUserId]))
          : prev.filter((id) => id !== targetUserId)
      );
      setFollowNotice(null);

      try {
        const res = await syncFollowToSupabase({
          followerId: sessionUserId,
          followingId: targetUserId,
          follow: nextFollow,
        });

        if (!res.ok && res.error) {
          setFollowNotice(`Yerel takip güncellendi (follows tablosu: ${res.error})`);
        } else {
          if (nextFollow) {
            const actorHandle = currentUser?.handle || "oyuncu";
            await createNotificationInSupabase({
              recipientId: targetUserId,
              actorId: sessionUserId,
              actorHandle,
              type: "follow",
              preview: `@${actorHandle} seni takip etti.`,
            });
          }
          await refreshFollowStats(sessionUserId);
        }
      } finally {
        setFollowBusyIds((prev) => prev.filter((id) => id !== targetUserId));
      }
    },
    [currentUser?.handle, effectiveFollowingIds, followBusyIds, refreshFollowStats, sessionUserId]
  );

  const searchedUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase().replace(/^@/, "");
    return Object.values(socialStore.users).filter((u) => {
      if (u.id === sessionUserId || socialStore.blockedUserIds.includes(u.id)) {
        return false;
      }
      if (!q) return true;
      return (
        u.handle.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q)
      );
    });
  }, [sessionUserId, socialStore.blockedUserIds, socialStore.users, userSearchQuery]);

  const getAccessToken = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setAuthUser(null);
    setFollowerCount(0);
    setFollowerUserIds([]);
    setDbFollowingIds([]);
    setFollowBusyIds([]);
    setDbNotifications([]);
    setIsDmOpen(false);
    setDmPeerId(null);
    setDmMessages([]);
    setActiveRoom(null);
    setViewedUserId(null);
    setIsAvatarModalOpen(false);
    setIsHeaderNotifOpen(false);
    clearSocialSnapshot();
    dispatchSocial({ type: "RESET_SOCIAL_STORE" });
    setIsAuthModalOpen(false);
  }, []);

  const applyAvatarUrl = useCallback(
    async (avatarUrl: string) => {
      if (!authUser) return;
      if (typeof window !== "undefined") {
        localStorage.setItem(`rnd_avatar_${authUser.id}`, avatarUrl);
        window.dispatchEvent(
          new CustomEvent("rnd:avatar-updated", {
            detail: { userId: authUser.id, avatarUrl },
          })
        );
      }
      setAuthUser((prev) => (prev ? { ...prev, avatarUrl } : prev));
      setAvatarTick((t) => t + 1);
      await supabase.auth.updateUser({
        data: { avatar_url: avatarUrl },
      });
    },
    [authUser]
  );

  const handleSelectAvatar = useCallback(
    async (avatarPath: string) => {
      if (!authUser || !PRESET_AVATARS.includes(avatarPath)) return;
      setAvatarSaving(true);
      setAvatarError(null);
      try {
        await applyAvatarUrl(avatarPath);
        setIsAvatarModalOpen(false);
      } finally {
        setAvatarSaving(false);
      }
    },
    [applyAvatarUrl, authUser]
  );

  const handleGalleryUpload = useCallback(
    async (file: File | undefined) => {
      if (!authUser || !file) return;
      if (!file.type.startsWith("image/")) {
        setAvatarError("Lütfen geçerli bir görsel dosyası seç.");
        return;
      }
      if (file.size > 3 * 1024 * 1024) {
        setAvatarError("Görsel boyutu en fazla 3 MB olabilir.");
        return;
      }

      setAvatarSaving(true);
      setAvatarError(null);
      try {
        const ext = file.name.split(".").pop()?.toLowerCase() || "png";
        const filePath = `${authUser.id}/avatar.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, file, { upsert: true, contentType: file.type });

        if (!uploadError) {
          const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
          const publicUrl = `${data.publicUrl}?v=${Date.now()}`;
          await applyAvatarUrl(publicUrl);
          setIsAvatarModalOpen(false);
          return;
        }

        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Dosya okunamadı."));
          reader.readAsDataURL(file);
        });

        if (dataUrl.startsWith("data:image/")) {
          if (typeof window !== "undefined") {
            localStorage.setItem(`rnd_avatar_${authUser.id}`, dataUrl);
            window.dispatchEvent(
              new CustomEvent("rnd:avatar-updated", {
                detail: { userId: authUser.id, avatarUrl: dataUrl },
              })
            );
          }
          setAuthUser((prev) => (prev ? { ...prev, avatarUrl: dataUrl } : prev));
          setAvatarTick((t) => t + 1);
          setIsAvatarModalOpen(false);
        } else {
          setAvatarError("Fotoğraf yüklenemedi.");
        }
      } catch {
        setAvatarError("Galeri yüklemesi sırasında bir sorun oluştu.");
      } finally {
        setAvatarSaving(false);
      }
    },
    [applyAvatarUrl, authUser]
  );

  const loadRoomParticipants = useCallback(async () => {
    const { data, error } = await supabase
      .from("room_participants")
      .select("room_id, user_id");
    if (error || !Array.isArray(data)) return;
    setDbParticipants(data as RoomParticipantRow[]);
  }, []);

  const roomActiveCountByPostId = useMemo(() => {
    const map = new Map<string, number>();
    const dbUsers = new Map<string, Set<string>>();

    for (const row of dbParticipants) {
      if (!row.room_id.startsWith("room_post_")) continue;
      const postId = row.room_id.replace("room_post_", "");
      const set = dbUsers.get(postId) ?? new Set<string>();
      set.add(row.user_id);
      dbUsers.set(postId, set);
    }

    for (const post of posts) {
      if (post.id === undefined) continue;
      const postId = String(post.id);
      const dbCount = dbUsers.get(postId)?.size ?? 0;
      const storeRoom = socialStore.rooms[`room_post_${postId}`];
      const storeCount = storeRoom?.participants.length ?? 0;
      map.set(postId, Math.max(dbCount, storeCount));
    }

    for (const [postId, usersSet] of dbUsers.entries()) {
      if (!map.has(postId)) {
        map.set(postId, usersSet.size);
      }
    }

    return map;
  }, [dbParticipants, posts, socialStore.rooms]);

  const activeJoinedRoomId = useMemo(() => {
    if (!sessionUserId) return null;
    const dbRow = dbParticipants.find((r) => r.user_id === sessionUserId);
    if (dbRow) return dbRow.room_id;
    for (const room of Object.values(socialStore.rooms)) {
      const inRoom = room.participants.some((p) => p.userId === sessionUserId);
      if (inRoom) return room.id;
    }
    return null;
  }, [dbParticipants, socialStore.rooms, sessionUserId]);

  const joinedPostIds = useMemo(() => {
    const set = new Set<string>();
    if (!sessionUserId) return set;
    for (const row of dbParticipants) {
      if (row.user_id === sessionUserId && row.room_id.startsWith("room_post_")) {
        set.add(row.room_id.replace("room_post_", ""));
      }
    }
    for (const room of Object.values(socialStore.rooms)) {
      const inRoom = room.participants.some((p) => p.userId === sessionUserId);
      if (inRoom && room.postId) {
        set.add(String(room.postId));
      }
    }
    return set;
  }, [dbParticipants, socialStore.rooms, sessionUserId]);

  const liveRoomIdForChat = activeRoom?.roomId ?? activeJoinedRoomId ?? null;

  useEffect(() => {
    setSocialHydrated(true);
    void syncProfilesDirectory();
  }, [syncProfilesDirectory]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rawHash = window.location.hash;
    if (!rawHash || !rawHash.includes("error")) return;

    const hashParams = new URLSearchParams(rawHash.replace(/^#/, ""));
    const errorCode = hashParams.get("error_code");
    const errorDesc = hashParams.get("error_description");

    if (errorCode === "otp_expired") {
      setListError(
        "Şifre sıfırlama bağlantısının süresi dolmuş veya daha önce kullanılmış. Yeni bir bağlantı iste."
      );
    } else if (errorDesc) {
      setListError(`Bağlantı hatası: ${decodeURIComponent(errorDesc.replace(/\+/g, " "))}`);
    }

    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }, []);

  const fetchPosts = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setListError(null);
    try {
      const res = await fetch("/api/posts", { cache: "no-store" });
      if (!res.ok) throw new Error("İlanlar alınamadı.");
      const data = await res.json();
      const list: Post[] = Array.isArray(data) ? data : data.posts || data.data || [];
      setPosts(list);
    } catch (err) {
      console.error(err);
      if (!silent) setListError("İlanlar yüklenirken bir sorun oluştu.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPosts(false);
  }, [fetchPosts]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void fetchPosts(true);
      if (sessionUserId) {
        void loadRoomParticipants();
        void syncProfilesDirectory();
        void refreshFollowStats(sessionUserId);
        void refreshNotifications(sessionUserId);
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [fetchPosts, loadRoomParticipants, refreshFollowStats, refreshNotifications, sessionUserId, syncProfilesDirectory]);

  useEffect(() => {
    if (!sessionUserId) return;
    void loadRoomParticipants();
    void syncProfilesDirectory();
    void refreshFollowStats(sessionUserId);
    void refreshNotifications(sessionUserId);

    const participantsChannel = supabase
      .channel("room_participants_live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "room_participants" },
        () => {
          void loadRoomParticipants();
          void fetchPosts(true);
        }
      )
      .subscribe();

    const followsChannel = supabase
      .channel("follows_live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "follows" },
        () => {
          void refreshFollowStats(sessionUserId);
        }
      )
      .subscribe();

    const notificationsChannel = supabase
      .channel(`notifications_live_${sessionUserId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${sessionUserId}`,
        },
        (payload) => {
          const incoming = payload.new as DbNotificationRow;
          setDbNotifications((prev) =>
            prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev]
          );
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(participantsChannel);
      void supabase.removeChannel(followsChannel);
      void supabase.removeChannel(notificationsChannel);
    };
  }, [fetchPosts, loadRoomParticipants, refreshFollowStats, refreshNotifications, sessionUserId, syncProfilesDirectory]);

  useEffect(() => {
    if (!isDmOpen || !sessionUserId) return;
    if (!dmPeerId && dmContacts.length > 0) {
      setDmPeerId(dmContacts[0].id);
    }
  }, [dmContacts, dmPeerId, isDmOpen, sessionUserId]);

  useEffect(() => {
    if (!isDmOpen || !sessionUserId || !dmPeerId) {
      setDmMessages([]);
      return;
    }
    let cancelled = false;
    setDmLoading(true);
    setDmError(null);

    void fetchDirectMessages(sessionUserId, dmPeerId).then((rows) => {
      if (cancelled) return;
      setDmMessages(rows);
      setDmLoading(false);
    });

    const dmChannel = supabase
      .channel(`dm_live_${sessionUserId}_${dmPeerId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "direct_messages" },
        (payload) => {
          const row = payload.new as DirectMessageRow;
          const isPair =
            (row.sender_id === sessionUserId && row.recipient_id === dmPeerId) ||
            (row.sender_id === dmPeerId && row.recipient_id === sessionUserId);
          if (!isPair) return;
          setDmMessages((prev) =>
            prev.some((m) => m.id === row.id) ? prev : [...prev, row]
          );
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(dmChannel);
    };
  }, [dmPeerId, isDmOpen, sessionUserId]);

  useEffect(() => {
    dmBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [dmMessages]);

  useEffect(() => {
    if (!liveRoomIdForChat) {
      setRoomMessages([]);
      return;
    }
    const roomId = liveRoomIdForChat;
    let cancelled = false;

    const loadMessages = async () => {
      setRoomLoading(true);
      setRoomError(null);
      setRoomNotice(null);
      const { data, error } = await supabase
        .from("room_messages")
        .select("id, room_id, user_id, author_name, content, created_at")
        .eq("room_id", roomId)
        .order("created_at", { ascending: true });

      if (cancelled) return;
      if (error) {
        setRoomError("Mesajlar yüklenemedi: " + error.message);
      } else if (Array.isArray(data)) {
        setRoomMessages(data as RoomMessageRow[]);
      }
      setRoomLoading(false);
    };

    void loadMessages();

    const channel = supabase
      .channel(`room_chat_${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "room_messages",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const incoming = payload.new as RoomMessageRow;
          setRoomMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [liveRoomIdForChat]);

  useEffect(() => {
    roomBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    socialChatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [roomMessages]);

  useEffect(() => {
    let active = true;

    const syncAuthUser = (
      user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null
    ) => {
      if (!active) return;

      if (!user) {
        setAuthUser(null);
        setFollowerCount(0);
        setFollowerUserIds([]);
        setDbFollowingIds([]);
        setDbNotifications([]);
        clearSocialSnapshot();
        dispatchSocial({ type: "RESET_SOCIAL_STORE" });
        return;
      }

      const metaHandle =
        typeof user.user_metadata?.handle === "string"
          ? user.user_metadata.handle
          : user.email?.split("@")[0] ?? "oyuncu";
      const metaDisplay =
        typeof user.user_metadata?.display_name === "string"
          ? user.user_metadata.display_name
          : metaHandle;
      const rawMetaAvatar =
        typeof user.user_metadata?.avatar_url === "string"
          ? user.user_metadata.avatar_url
          : undefined;
      const metaAvatar = isValidAvatarUrl(rawMetaAvatar) ? rawMetaAvatar : undefined;

      if (metaAvatar && typeof window !== "undefined") {
        localStorage.setItem(`rnd_avatar_${user.id}`, metaAvatar);
      }

      const summary: SessionUserSummary = {
        id: user.id,
        email: user.email,
        handle: metaHandle.toLowerCase(),
        displayName: metaDisplay,
        avatarUrl: metaAvatar,
      };

      setAuthUser(summary);

      dispatchSocial({
        type: "REGISTER_USER",
        userId: user.id,
        displayName: summary.displayName,
        handle: summary.handle,
        favoriteGames: ["valorant"],
      });
      dispatchSocial({ type: "SWITCH_USER", userId: user.id });
      void syncProfilesDirectory();
      void refreshFollowStats(user.id);
      void refreshNotifications(user.id);
    };

    supabase.auth.getSession().then(({ data }) => {
      syncAuthUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && typeof window !== "undefined") {
        window.location.replace("/sifre-yenile");
        return;
      }
      syncAuthUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshFollowStats, refreshNotifications, syncProfilesDirectory]);

  useEffect(() => {
    if (!socialHydrated || !sessionUserId) return;
    saveSocialSnapshot(socialStore);
  }, [socialStore, socialHydrated, sessionUserId]);

  useEffect(() => {
    try {
      const savedEnabled = localStorage.getItem("lfg_led_enabled");
      const savedColor = localStorage.getItem("lfg_led_color");
      const savedIntensity = localStorage.getItem("lfg_led_intensity");
      const savedFavs = localStorage.getItem("lfg_favorite_games");
      const savedOpen = localStorage.getItem("lfg_all_games_open");

      if (savedEnabled !== null) setLedEnabled(savedEnabled === "true");
      if (savedColor) setLedColor(savedColor);
      if (savedIntensity) setLedIntensity(Number(savedIntensity));
      if (savedFavs) {
        const parsed: unknown = JSON.parse(savedFavs);
        if (Array.isArray(parsed)) {
          setFavoriteGameIds(parsed.filter((x): x is string => typeof x === "string"));
        }
      }
      if (savedOpen !== null) setAllGamesOpen(savedOpen === "true");
    } catch {
      // yoksay
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("lfg_led_enabled", String(ledEnabled));
      localStorage.setItem("lfg_led_color", ledColor);
      localStorage.setItem("lfg_led_intensity", String(ledIntensity));
    } catch {
      // yoksay
    }
  }, [ledEnabled, ledColor, ledIntensity]);

  useEffect(() => {
    try {
      localStorage.setItem("lfg_favorite_games", JSON.stringify(favoriteGameIds));
    } catch {
      // yoksay
    }
  }, [favoriteGameIds]);

  useEffect(() => {
    try {
      localStorage.setItem("lfg_all_games_open", String(allGamesOpen));
    } catch {
      // yoksay
    }
  }, [allGamesOpen]);

  const handleToggleFavorite = useCallback((id: string) => {
    setFavoriteGameIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleSendDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionUserId || !dmPeerId || dmSending) return;
    const text = dmInput.trim();
    if (!text) return;

    setDmSending(true);
    setDmError(null);
    const actorHandle = currentUser?.handle || "oyuncu";
    const res = await sendDirectMessageInSupabase({
      senderId: sessionUserId,
      recipientId: dmPeerId,
      senderHandle: actorHandle,
      content: text,
    });
    if (!res.ok) {
      setDmError(res.error || "Özel mesaj gönderilemedi.");
      setDmSending(false);
      return;
    }
    setDmInput("");
    if (res.row) {
      const row = res.row;
      setDmMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
    }
    await createNotificationInSupabase({
      recipientId: dmPeerId,
      actorId: sessionUserId,
      actorHandle,
      type: "dm",
      preview: `@${actorHandle}: "${text.slice(0, 60)}"`,
    });
    setDmSending(false);
  };

  const handleDeletePost = useCallback(
    async (postId: string | number) => {
      const key = String(postId);
      const token = await getAccessToken();
      if (!sessionUserId || !token) {
        setIsAuthModalOpen(true);
        return;
      }

      const confirmed = window.confirm(
        "Bu ilanı kalıcı olarak silmek istediğine emin misin?"
      );
      if (!confirmed) return;

      setDeletingPostId(key);
      setListError(null);
      setDeleteSuccess(null);
      try {
        const res = await fetch(`/api/posts?id=${encodeURIComponent(key)}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setListError(data.error || "İlan silinemedi.");
          return;
        }
        setPosts((prev) => prev.filter((item) => String(item.id) !== key));
        if (activeRoom?.postId === key) setActiveRoom(null);
        dispatchSocial({ type: "LEAVE_ROOM", roomId: `room_post_${key}` });
        await supabase
          .from("room_participants")
          .delete()
          .eq("room_id", `room_post_${key}`);
        await loadRoomParticipants();
        setDeleteSuccess("İlan silindi.");
      } catch {
        setListError("Silme isteği sırasında sunucuya ulaşılamadı.");
      } finally {
        setDeletingPostId(null);
      }
    },
    [activeRoom?.postId, getAccessToken, loadRoomParticipants, sessionUserId]
  );

  const sendMessageToRoom = useCallback(
    async (targetRoomId: string, rawText: string) => {
      if (!sessionUserId || roomSending) return false;
      const text = rawText.trim();
      if (!text) return false;

      setRoomSending(true);
      setRoomError(null);

      const lower = text.toLowerCase();
      const hasLink = /(https?:\/\/|www\.|discord\.gg|t\.me\/|bit\.ly\/)/i.test(text);
      const hasPhone = /(\+?\d[\d\s\-()]{8,}\d)/.test(text);
      const hasTc = /\b[1-9]\d{10}\b/.test(text);
      const hasProfanity = /(aq|amk|oç|orospu|piç|sikerim|siktir)/i.test(lower);

      if (hasLink || hasPhone || hasTc || hasProfanity) {
        setRoomError(
          "Mesaj moderasyon kuralına takıldı (link, telefon, T.C. veya uygunsuz ifade yasak)."
        );
        setRoomSending(false);
        return false;
      }

      const authorName = currentUser?.handle
        ? `@${currentUser.handle}`
        : currentUser?.displayName || "Oyuncu";

      const { data, error } = await supabase
        .from("room_messages")
        .insert({
          room_id: targetRoomId,
          user_id: sessionUserId,
          author_name: authorName,
          content: text,
        })
        .select("id, room_id, user_id, author_name, content, created_at")
        .single();

      if (error) {
        setRoomError("Mesaj gönderilemedi: " + error.message);
        setRoomSending(false);
        return false;
      }

      setRoomInput("");
      if (data) {
        const row = data as RoomMessageRow;
        setRoomMessages((prev) =>
          prev.some((m) => m.id === row.id) ? prev : [...prev, row]
        );
      }
      setRoomSending(false);
      return true;
    },
    [currentUser?.displayName, currentUser?.handle, roomSending, sessionUserId]
  );

  const handleSendRoomMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveRoomIdForChat) return;
    await sendMessageToRoom(liveRoomIdForChat, roomInput);
  };

  const handleLeaveActiveRoom = useCallback(async () => {
    const roomId = liveRoomIdForChat;
    if (!roomId || !sessionUserId) {
      setActiveRoom(null);
      return;
    }
    dispatchSocial({ type: "LEAVE_ROOM", roomId });
    await supabase
      .from("room_participants")
      .delete()
      .eq("room_id", roomId)
      .eq("user_id", sessionUserId);
    await loadRoomParticipants();
    await fetchPosts(true);
    setActiveRoom(null);
  }, [fetchPosts, liveRoomIdForChat, loadRoomParticipants, sessionUserId]);

  useEffect(() => {
    if (!liveRoomIdForChat || !sessionUserId || loading) return;

    const checkRoomExpiry = () => {
      const targetPostId = liveRoomIdForChat.replace("room_post_", "");
      const targetPost = posts.find((p) => String(p.id) === targetPostId);
      const rawDate = targetPost?.created_at || targetPost?.createdAt;
      const createdMs = rawDate ? new Date(rawDate).getTime() : NaN;
      const isExpired =
        Number.isFinite(createdMs) && Date.now() - createdMs >= ROOM_TTL_MS;

      if (!targetPost || isExpired) {
        setRoomNotice(
          "Odanın 15 dakikalık süresi dolduğu için otomatik olarak çıkarıldın."
        );
        void handleLeaveActiveRoom();
      }
    };

    checkRoomExpiry();
    const timer = window.setInterval(checkRoomExpiry, 10_000);
    return () => window.clearInterval(timer);
  }, [handleLeaveActiveRoom, liveRoomIdForChat, loading, posts, sessionUserId]);

  const sidebarGames = useMemo<SidebarGameItem[]>(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      const key = (post.game || "").toLowerCase();
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return BASE_SIDEBAR_GAMES.map((item) => ({
      ...item,
      activeCount: item.isChat ? 0 : counts.get(item.id.toLowerCase()) ?? 0,
    }));
  }, [posts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const token = await getAccessToken();
    if (!sessionUserId || !token) {
      setIsPostModalOpen(false);
      setIsAuthModalOpen(true);
      return;
    }

    const combinedNote = [title.trim(), description.trim()].filter(Boolean).join(" — ");
    if (combinedNote.length < 5) {
      setFeedback({ type: "error", text: "Lütfen en az 5 karakterlik başlık veya açıklama gir." });
      return;
    }
    if (!acceptedRules) {
      setFeedback({ type: "error", text: "İlan açmak için topluluk kurallarını onaylamalısın." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          game,
          nickname: nickname.trim() || currentUser?.displayName || "Anonim Oyuncu",
          rank,
          ageGroup,
          mic,
          maxPlayers,
          slots: `1/${maxPlayers}`,
          title: title.trim(),
          description: description.trim(),
          content: combinedNote,
          note: combinedNote,
          acceptedRules,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || data.message || "İlan moderasyon filtresine takıldı." });
        return;
      }
      setFeedback({ type: "success", text: "İlanın başarıyla yayınlandı!" });
      setTitle("");
      setDescription("");
      setMaxPlayers(5);
      await fetchPosts(true);
      await loadRoomParticipants();
      setTimeout(() => {
        setIsPostModalOpen(false);
        setFeedback(null);
      }, 650);
    } catch {
      setFeedback({ type: "error", text: "Sunucuya bağlanılamadı. Lütfen tekrar dene." });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const postGame = (post.game || "Genel").toLowerCase();
      const matchesGame =
        selectedGame === "Tümü" ||
        selectedGame === "Diğer / Sohbet" ||
        postGame === selectedGame.toLowerCase();
      if (!matchesGame) return false;

      const text = `${post.title || ""} ${post.description || ""} ${post.content || ""} ${post.note || ""} ${post.nickname || ""} ${post.author || ""} ${post.rank || ""} ${post.game || ""}`.toLowerCase();

      if (activeChip === "Dereceli") {
        if (!/dereceli|ranked|elo|dia|plat|faceit|flex/.test(text)) return false;
      } else if (activeChip === "Eğlence/Chill") {
        if (!/chill|eğlence|sohbet|derecesiz|normal/.test(text)) return false;
      } else if (activeChip === "Yaş +18") {
        if (post.ageGroup !== "18+" && !/\+18|18\+|20\+/.test(text)) return false;
      } else if (activeChip === "Mikrofon Zorunlu") {
        if (!post.mic && !/mic|mikrofon/.test(text)) return false;
      }

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return text.includes(q);
    });
  }, [posts, selectedGame, activeChip, searchQuery]);

  const gameMetaMap = useMemo(() => {
    const map = new Map<string, GameItem>();
    for (const g of GAMES) map.set(g.id.toLowerCase(), g);
    return map;
  }, []);

  const selectedSocialGame: GameSlug | "all" =
    selectedGame === "Tümü" || selectedGame === "Diğer / Sohbet"
      ? "all"
      : mapGameToSlug(selectedGame);

  const pendingIncomingCount = sessionUserId
    ? socialStore.friendRequests.filter(
        (r) => r.status === "pending" && r.toUserId === sessionUserId
      ).length
    : 0;

  const ledBoxShadow = ledEnabled
    ? `inset 0 0 ${ledIntensity}px ${ledColor}, inset 0 0 ${ledIntensity * 2}px ${ledColor}55`
    : "none";

  const liveRoomMeta = useMemo(() => {
    if (!liveRoomIdForChat) return null;
    if (activeRoom && activeRoom.roomId === liveRoomIdForChat) {
      return activeRoom;
    }
    const postId = liveRoomIdForChat.replace("room_post_", "");
    const targetPost = posts.find((p) => String(p.id) === postId);
    return {
      roomId: liveRoomIdForChat,
      postId,
      gameSlug: mapGameToSlug(targetPost?.game),
      gameName: targetPost?.game || "Oyun",
      title:
        targetPost?.title ||
        targetPost?.note ||
        targetPost?.description ||
        "Aktif Sohbet Odası",
      maxPlayers: targetPost ? parseMaxPlayers(targetPost) : 5,
    };
  }, [activeRoom, liveRoomIdForChat, posts]);

  if (activeRoom) {
    const roomParticipantCount = dbParticipants.filter(
      (r) => r.room_id === activeRoom.roomId
    ).length;
    const ownerPost = posts.find((p) => String(p.id) === activeRoom.postId);
    const ownerNick = ownerPost?.nickname || ownerPost?.author || "";
    const ownerId = ownerPost?.userId ?? ownerPost?.user_id ?? null;
    const isRoomOwner = Boolean(sessionUserId && ownerId && ownerId === sessionUserId);
    const activeCount = Math.max(
      roomParticipantCount,
      roomActiveCountByPostId.get(activeRoom.postId) ?? 0
    );
    const slotLabel = `${activeCount}/${activeRoom.maxPlayers}`;

    return (
      <div
        className="relative flex min-h-screen w-full flex-col bg-[#0b0e17] text-zinc-100"
        style={{ boxShadow: ledBoxShadow }}
      >
        {ledEnabled && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50 transition-all duration-300"
            style={{
              border: `2px solid ${ledColor}99`,
              boxShadow: `0 0 ${ledIntensity}px ${ledColor}66, inset 0 0 ${ledIntensity}px ${ledColor}66`,
            }}
          />
        )}

        <header className="sticky top-0 z-40 flex min-h-[68px] flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0e1320]/95 px-3 py-2 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setActiveRoom(null)}
              className="shrink-0 rounded-xl border border-white/10 bg-[#151c2c] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-white/25 hover:text-white sm:px-3 sm:text-xs"
            >
              ← İlanlara Dön
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold text-white sm:text-base">
                  {activeRoom.title}
                </h1>
                {isRoomOwner && (
                  <span className="shrink-0 rounded-md border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                    👑 Kurucu
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-slate-400">
                {activeRoom.gameName} • {slotLabel} Oyuncu Odada
                {ownerNick ? ` • Nick: ${ownerNick}` : ""}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {ownerNick && (
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(ownerNick);
                  setRoomNotice(`Oyun içi nick kopyalandı: ${ownerNick}`);
                }}
                className="shrink-0 rounded-xl border border-[#6d4aff]/35 bg-[#6d4aff]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#c4b5fd] transition hover:bg-[#6d4aff]/25 sm:px-3 sm:text-xs"
              >
                Nick Kopyala
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleLeaveActiveRoom()}
              className="shrink-0 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/25 sm:px-3.5 sm:text-xs"
            >
              Odadan Ayrıl
            </button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3 overflow-y-auto px-4 py-5 sm:px-6">
          {roomNotice && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200">
              {roomNotice}
            </div>
          )}
          {roomError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              {roomError}
            </div>
          )}

          {roomLoading ? (
            <div className="my-auto rounded-2xl border border-white/[0.07] bg-[#111724] p-8 text-center text-sm text-slate-400">
              Sohbet odası yükleniyor...
            </div>
          ) : roomMessages.length === 0 ? (
            <div className="my-auto rounded-2xl border border-dashed border-white/10 bg-[#111724]/70 p-10 text-center">
              <p className="text-sm font-semibold text-slate-200">Bu odada henüz mesaj yok.</p>
              <p className="mt-1 text-xs text-slate-400">
                İlk mesajı yazarak takım arkadaşlarınla koordinasyona başla!
              </p>
            </div>
          ) : (
            roomMessages.map((msg) => {
              const isMine = Boolean(sessionUserId && msg.user_id === sessionUserId);
              return (
                <div
                  key={msg.id}
                  className={`flex max-w-[82%] flex-col ${
                    isMine ? "self-end items-end" : "self-start items-start"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openUserProfile(msg.user_id)}
                    className="mb-1 px-1 text-[11px] text-slate-400 underline-offset-2 hover:text-white hover:underline"
                  >
                    {msg.author_name || "Oyuncu"}
                  </button>
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isMine
                        ? "bg-[#6d4aff] text-white"
                        : "border border-white/[0.08] bg-[#171e2f] text-slate-100"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })
          )}
          <div ref={roomBottomRef} />
        </main>

        <footer className="sticky bottom-0 z-40 border-t border-white/[0.08] bg-[#0e1320]/95 px-4 py-3 pb-14 backdrop-blur-md sm:px-6 sm:pb-3">
          <form
            onSubmit={handleSendRoomMessage}
            className="mx-auto flex w-full max-w-4xl items-center gap-2.5"
          >
            <input
              type="text"
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value)}
              placeholder={
                sessionUserId
                  ? "Odaya mesaj yaz..."
                  : "Mesaj yazmak için giriş yapmalısın"
              }
              disabled={!sessionUserId || roomSending}
              className="flex-1 rounded-xl border border-white/10 bg-[#141b2b] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#6d4aff] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!sessionUserId || !roomInput.trim() || roomSending}
              className="rounded-xl bg-[#6d4aff] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7b5cff] disabled:opacity-50"
            >
              {roomSending ? "..." : "Gönder"}
            </button>
          </form>
        </footer>
      </div>
    );
  }

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip bg-[#0b0e17] text-zinc-100 transition-shadow duration-300"
      style={{ boxShadow: ledBoxShadow }}
    >
      {ledEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 transition-all duration-300"
          style={{
            border: `2px solid ${ledColor}99`,
            boxShadow: `0 0 ${ledIntensity}px ${ledColor}66, inset 0 0 ${ledIntensity}px ${ledColor}66`,
          }}
        />
      )}

      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        <LfgSidebar
          games={sidebarGames}
          selectedGame={selectedGame}
          onSelectGame={(id) => {
            setSelectedGame(id);
            if (id !== "Diğer / Sohbet") setGame(id);
          }}
          favoriteGameIds={favoriteGameIds}
          onToggleFavorite={handleToggleFavorite}
          allGamesOpen={allGamesOpen}
          onToggleAllGames={() => setAllGamesOpen((prev) => !prev)}
          ledEnabled={ledEnabled}
          ledColor={ledColor}
          onToggleLed={() => setLedEnabled((prev) => !prev)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 min-h-[68px] w-full border-b border-white/[0.06] bg-[#0e1320]/90 py-2 backdrop-blur-md">
            <div className="flex h-full w-full flex-wrap items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
              <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                <h1 className="whitespace-nowrap text-sm font-bold tracking-tight text-white sm:text-lg">
                  {activeSection === "kullanici_ara"
                    ? "Kullanıcı Ara"
                    : activeSection === "sosyal"
                    ? socialTab === "profil"
                      ? "Profil"
                      : "Sosyal"
                    : selectedGame === "Tümü"
                    ? "Tüm Oyunlar"
                    : selectedGame}
                </h1>

                <div className="flex items-center rounded-xl border border-white/10 bg-[#141b2b] p-0.5 text-[11px] sm:text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveSection("ilanlar")}
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-medium transition sm:px-3 ${
                      activeSection === "ilanlar"
                        ? "bg-[#6d4aff] text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    İlanlar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection("sosyal");
                      setSocialTab("sosyal");
                    }}
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-medium transition sm:px-3 ${
                      activeSection === "sosyal" && socialTab !== "profil"
                        ? "bg-[#6d4aff] text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Sosyal{pendingIncomingCount > 0 ? ` (${pendingIncomingCount})` : ""}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewedUserId(null);
                      setActiveSection("sosyal");
                      setSocialTab("profil");
                    }}
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-medium transition sm:px-3 ${
                      activeSection === "sosyal" && socialTab === "profil"
                        ? "bg-[#6d4aff] text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Profil
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void syncProfilesDirectory();
                      setActiveSection("kullanici_ara");
                    }}
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-medium transition sm:px-3 ${
                      activeSection === "kullanici_ara"
                        ? "bg-[#6d4aff] text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Kullanıcı Ara
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!sessionUserId) {
                        setIsAuthModalOpen(true);
                        return;
                      }
                      void syncProfilesDirectory();
                      setIsDmOpen((prev) => !prev);
                      setIsHeaderNotifOpen(false);
                    }}
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-medium transition sm:px-3 ${
                      isDmOpen
                        ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    DM
                  </button>
                  {activeJoinedRoomId && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetPostId = activeJoinedRoomId.replace("room_post_", "");
                        const targetPost = posts.find((p) => String(p.id) === targetPostId);
                        setActiveRoom({
                          roomId: activeJoinedRoomId,
                          postId: targetPostId,
                          gameSlug: mapGameToSlug(targetPost?.game),
                          gameName: targetPost?.game || "Oyun",
                          title:
                            targetPost?.title ||
                            targetPost?.note ||
                            targetPost?.description ||
                            "Aktif Sohbet Odası",
                          maxPlayers: targetPost ? parseMaxPlayers(targetPost) : 5,
                        });
                      }}
                      className="ml-0.5 flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/25 sm:px-3"
                    >
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      Odam
                    </button>
                  )}
                </div>

                {activeSection === "ilanlar" && selectedGame !== "Tümü" && (
                  <button
                    type="button"
                    onClick={() => setSelectedGame("Tümü")}
                    className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/[0.08]"
                  >
                    Tümü
                  </button>
                )}
              </div>

              <div className="relative flex shrink-0 items-center gap-2 sm:gap-3">
                {currentUser && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="h-10 shrink-0 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
                  >
                    Çıkış Yap
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!sessionUserId) {
                      setIsAuthModalOpen(true);
                      return;
                    }
                    setFeedback(null);
                    setIsPostModalOpen(true);
                  }}
                  className="h-10 shrink-0 rounded-xl bg-[#6d4aff] px-4 text-xs font-semibold text-white shadow-[0_0_20px_rgba(109,74,255,0.38)] transition hover:bg-[#7b5cff] sm:text-sm"
                >
                  + İlan Aç
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsHeaderNotifOpen((prev) => !prev);
                    setIsDmOpen(false);
                  }}
                  className="relative flex h-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#161e30] px-3 text-sm font-semibold text-white transition hover:border-[#6d4aff]/60 hover:bg-[#1e2840]"
                  title="Bildirimler"
                >
                  <span>🔔</span>
                  {unreadNotificationsCount > 0 && (
                    <span className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) {
                      setIsAuthModalOpen(true);
                      return;
                    }
                    setAvatarError(null);
                    setIsAvatarModalOpen(true);
                  }}
                  className="flex h-11 shrink-0 items-center gap-2.5 rounded-xl border border-white/15 bg-[#161e30] pl-2 pr-4 text-sm font-semibold text-white transition hover:border-[#6d4aff]/60 hover:bg-[#1e2840]"
                >
                  {currentUser ? (
                    <>
                      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#6d4aff]/25 text-xs font-bold text-white ring-2 ring-[#6d4aff]/50">
                        {currentAvatarUrl ? (
                          <img
                            src={currentAvatarUrl}
                            alt={currentUser.handle}
                            className="absolute inset-0 h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : null}
                        <span className="pointer-events-none">
                          {(currentUser.handle || "R").slice(0, 1).toUpperCase()}
                        </span>
                      </span>
                      <span className="max-w-[130px] truncate">@{currentUser.handle}</span>
                    </>
                  ) : (
                    <span>Giriş Yap</span>
                  )}
                </button>

                {isHeaderNotifOpen && (
                  <div className="absolute right-0 top-14 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-[#121826] p-3.5 shadow-2xl">
                    <div className="mb-2.5 flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <h2 className="text-xs font-bold text-white">Bildirimler</h2>
                      <div className="flex items-center gap-2">
                        {unreadNotificationsCount > 0 && sessionUserId && (
                          <button
                            type="button"
                            onClick={() => {
                              setDbNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                              void markAllNotificationsReadInSupabase(sessionUserId);
                            }}
                            className="text-[10px] font-semibold text-[#c4b5fd] hover:text-white"
                          >
                            Tümünü Okundu Yap
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsHeaderNotifOpen(false)}
                          className="text-xs text-slate-400 hover:text-white"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    {dbNotifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">
                        Henüz bildirim yok.
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-1.5 overflow-y-auto">
                        {dbNotifications.map((notif) => (
                          <button
                            key={notif.id}
                            type="button"
                            onClick={() => {
                              setDbNotifications((prev) =>
                                prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
                              );
                              void markNotificationReadInSupabase(notif.id);
                              setIsHeaderNotifOpen(false);
                              if (notif.type === "dm") {
                                openDirectChatWith(notif.actor_id);
                              } else {
                                openUserProfile(notif.actor_id);
                              }
                            }}
                            className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                              notif.read
                                ? "border-white/[0.05] bg-[#0e1320] text-slate-400"
                                : "border-[#6d4aff]/40 bg-[#6d4aff]/10 text-white"
                            }`}
                          >
                            <p className="leading-snug">
                              {formatTopNotificationText(
                                notif.type,
                                notif.actor_handle,
                                notif.preview
                              )}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {isDmOpen && sessionUserId && (
                  <div className="fixed inset-x-3 bottom-3 top-20 z-50 flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#111724] shadow-2xl sm:left-auto sm:right-6 sm:top-20 sm:h-[520px] sm:w-[460px]">
                    <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#151c2d] px-4 py-3">
                      <div>
                        <h2 className="text-sm font-bold text-white">Özel Sohbet (DM)</h2>
                        <p className="text-[11px] text-slate-400">Odaya girmeden doğrudan mesajlaş</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsDmOpen(false)}
                        className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/5 hover:text-white"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
                      <div className="max-h-28 overflow-y-auto border-b border-white/[0.08] bg-[#0e1320] p-2 sm:max-h-none sm:w-40 sm:border-b-0 sm:border-r">
                        {dmContacts.length === 0 ? (
                          <p className="p-2 text-[11px] text-slate-500">Kullanıcı bulunamadı.</p>
                        ) : (
                          dmContacts.map((peer) => {
                            const active = dmPeerId === peer.id;
                            const isFollowingPeer = effectiveFollowingIds.includes(peer.id);
                            return (
                              <button
                                key={peer.id}
                                type="button"
                                onClick={() => setDmPeerId(peer.id)}
                                className={`mb-1 flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition ${
                                  active
                                    ? "bg-[#6d4aff]/25 text-white ring-1 ring-[#6d4aff]/50"
                                    : "text-slate-300 hover:bg-white/[0.05]"
                                }`}
                              >
                                <span className="truncate font-medium">@{peer.handle}</span>
                                {isFollowingPeer && (
                                  <span className="ml-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>

                      <div className="flex min-h-0 flex-1 flex-col">
                        {dmError && (
                          <div className="border-b border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-200">
                            {dmError}
                          </div>
                        )}
                        <div className="flex-1 space-y-2 overflow-y-auto p-3">
                          {!dmPeerId ? (
                            <p className="py-10 text-center text-xs text-slate-400">
                              Sohbet etmek için bir kullanıcı seç.
                            </p>
                          ) : dmLoading ? (
                            <p className="py-10 text-center text-xs text-slate-400">
                              Mesajlar yükleniyor...
                            </p>
                          ) : dmMessages.length === 0 ? (
                            <p className="py-10 text-center text-xs text-slate-400">
                              Bu kişiyle henüz özel mesaj yok.
                            </p>
                          ) : (
                            dmMessages.map((msg) => {
                              const isMine = msg.sender_id === sessionUserId;
                              return (
                                <div
                                  key={msg.id}
                                  className={`flex flex-col ${
                                    isMine ? "items-end" : "items-start"
                                  }`}
                                >
                                  <div
                                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs ${
                                      isMine
                                        ? "bg-[#6d4aff] text-white"
                                        : "border border-white/[0.08] bg-[#1a2236] text-slate-100"
                                    }`}
                                  >
                                    {msg.content}
                                  </div>
                                  <span className="mt-0.5 px-1 text-[10px] text-slate-500">
                                    {formatClock(msg.created_at)}
                                  </span>
                                </div>
                              );
                            })
                          )}
                          <div ref={dmBottomRef} />
                        </div>

                        <form
                          onSubmit={handleSendDirectMessage}
                          className="flex items-center gap-2 border-t border-white/[0.08] bg-[#0e1320] p-2.5"
                        >
                          <input
                            type="text"
                            value={dmInput}
                            onChange={(e) => setDmInput(e.target.value)}
                            placeholder={dmPeerId ? "Özel mesaj yaz..." : "Kişi seç"}
                            disabled={!dmPeerId || dmSending}
                            className="flex-1 rounded-xl border border-white/10 bg-[#141b2b] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-[#6d4aff] disabled:opacity-50"
                          />
                          <button
                            type="submit"
                            disabled={!dmPeerId || !dmInput.trim() || dmSending}
                            className="rounded-xl bg-[#6d4aff] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#7b5cff] disabled:opacity-50"
                          >
                            {dmSending ? "..." : "Gönder"}
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {activeSection === "kullanici_ara" ? (
            <main className="mx-auto w-full max-w-4xl flex-1 space-y-4 px-4 py-6 sm:px-6">
              <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111724] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-white">Kullanıcı Ara</h2>
                    <p className="text-xs text-slate-400">
                      @kullanıcıadı veya görünen ad yaz; sonuçlar aşağıda profil fotoğrafıyla aksın.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void syncProfilesDirectory()}
                    className="rounded-xl border border-white/10 bg-[#182033] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-white/25 hover:text-white"
                  >
                    Yenile
                  </button>
                </div>

                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                    🔍
                  </span>
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="@kullaniciadi veya isim ara..."
                    className="w-full rounded-xl border border-white/10 bg-[#0d121d] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
                  />
                </div>

                {followNotice && (
                  <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                    {followNotice}
                  </div>
                )}

                {searchedUsers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 bg-[#0e1320] p-8 text-center text-xs text-slate-400">
                    Aramana uygun kullanıcı bulunamadı.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {searchedUsers.map((user) => {
                      const following = effectiveFollowingIds.includes(user.id);
                      const isBusy = followBusyIds.includes(user.id);
                      return (
                        <div
                          key={user.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#161e30] p-3.5 transition hover:border-[#6d4aff]/50"
                        >
                          <button
                            type="button"
                            onClick={() => openUserProfile(user.id)}
                            className="flex min-w-0 items-center gap-3 text-left"
                          >
                            <img
                              src={user.avatarUrl || PRESET_AVATARS[0]}
                              alt={user.displayName}
                              className="h-12 w-12 shrink-0 rounded-full border border-white/15 object-cover ring-2 ring-[#6d4aff]/40"
                              onError={(e) => {
                                e.currentTarget.src = PRESET_AVATARS[0];
                              }}
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-white hover:underline">
                                {user.displayName}
                              </p>
                              <p className="truncate text-xs text-slate-400">
                                @{user.handle}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openDirectChatWith(user.id)}
                              className="rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
                            >
                              DM
                            </button>
                            <button
                              type="button"
                              onClick={() => openUserProfile(user.id)}
                              className="rounded-lg border border-white/10 bg-[#0e1320] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-white/25 hover:text-white"
                            >
                              Profili Gör
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleFollowPersisted(user.id)}
                              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                                following
                                  ? "border border-sky-500/40 bg-sky-500/15 text-sky-300"
                                  : "bg-[#6d4aff] text-white hover:bg-[#7b5cff]"
                              }`}
                            >
                              {isBusy ? "..." : following ? "Takip Ediliyor" : "Takip Et"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </main>
          ) : activeSection === "sosyal" ? (
            <main className="grid min-w-0 flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
              <div className="min-w-0 space-y-4 lg:col-span-8">
                <SocialHubSection
                  store={storeWithDbFollows}
                  activeTab={socialTab}
                  onChangeTab={(tab) => {
                    if (tab !== "profil") setViewedUserId(null);
                    setSocialTab(tab);
                  }}
                  selectedGame={selectedSocialGame}
                  currentUserAvatar={currentAvatarUrl}
                  followerCount={followerCount}
                  followerUserIds={followerUserIds}
                  viewedUserId={viewedUserId}
                  onClearViewedUser={() => setViewedUserId(null)}
                  onOpenUserProfile={openUserProfile}
                  onOpenDirectChat={openDirectChatWith}
                  onOpenEditProfile={() => {
                    if (!currentUser) {
                      setIsAuthModalOpen(true);
                      return;
                    }
                    setAvatarError(null);
                    setIsAvatarModalOpen(true);
                  }}
                  onCreateFeedPost={(payload) =>
                    dispatchSocial({ type: "CREATE_FEED_POST", ...payload })
                  }
                  onToggleFeedLike={(postId) =>
                    dispatchSocial({ type: "TOGGLE_FEED_LIKE", postId })
                  }
                  onAddFeedComment={(postId, delta) =>
                    dispatchSocial({ type: "ADD_FEED_COMMENT_COUNT", postId, delta })
                  }
                  onAddFeedCommentBody={(postId, body, authorAvatarUrl) =>
                    dispatchSocial({
                      type: "ADD_FEED_COMMENT",
                      postId,
                      body,
                      authorAvatarUrl,
                    })
                  }
                  onRecordFeedDwell={(postId, seconds) =>
                    dispatchSocial({ type: "RECORD_FEED_DWELL", postId, seconds })
                  }
                  onMarkNotificationRead={(notificationId) => {
                    setDbNotifications((prev) =>
                      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
                    );
                    void markNotificationReadInSupabase(notificationId);
                    dispatchSocial({ type: "MARK_NOTIFICATION_READ", notificationId });
                  }}
                  onMarkAllNotificationsRead={() => {
                    if (sessionUserId) {
                      setDbNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                      void markAllNotificationsReadInSupabase(sessionUserId);
                    }
                    dispatchSocial({ type: "MARK_ALL_NOTIFICATIONS_READ" });
                  }}
                  onSendFriendRequest={(toUserId, note, gameSlug) =>
                    dispatchSocial({
                      type: "SEND_FRIEND_REQUEST",
                      toUserId,
                      note,
                      gameSlug,
                    })
                  }
                  onRespondFriendRequest={(requestId, action) =>
                    dispatchSocial({
                      type: "RESPOND_FRIEND_REQUEST",
                      requestId,
                      action,
                    })
                  }
                  onToggleFollow={(targetUserId) => {
                    void handleToggleFollowPersisted(targetUserId);
                  }}
                  onToggleBlock={(targetUserId) =>
                    dispatchSocial({ type: "TOGGLE_BLOCK", targetUserId })
                  }
                  onUpdateBio={(bio) =>
                    dispatchSocial({ type: "UPDATE_BIO", bio })
                  }
                  onSelectRoom={(roomId) =>
                    dispatchSocial({ type: "SELECT_ROOM", roomId })
                  }
                  onSendRoomMessage={(roomId, body) => {
                    void sendMessageToRoom(roomId, body);
                  }}
                  onToggleRoomReady={(roomId) =>
                    dispatchSocial({ type: "TOGGLE_ROOM_READY", roomId })
                  }
                  onLeaveRoom={() => {
                    void handleLeaveActiveRoom();
                  }}
                  onReportContent={(payload) =>
                    dispatchSocial({ type: "REPORT_CONTENT", ...payload })
                  }
                  onResolveReport={(payload) =>
                    dispatchSocial({ type: "RESOLVE_REPORT", ...payload })
                  }
                />
              </div>

              <aside className="flex min-w-0 flex-col lg:col-span-4">
                <div className="flex h-[540px] flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111724]">
                  <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#141b2b] px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {liveRoomMeta?.gameName || "ODA SOHBETİ"}
                        </span>
                        {liveRoomMeta && (
                          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                            Canlı
                          </span>
                        )}
                      </div>
                      <h2 className="truncate text-sm font-bold text-white">
                        {liveRoomMeta ? liveRoomMeta.title : "Aktif oda yok"}
                      </h2>
                    </div>

                    {liveRoomMeta && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveRoom(liveRoomMeta)}
                          className="rounded-lg border border-white/10 bg-[#1c253a] px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
                        >
                          Tam Ekran
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleLeaveActiveRoom()}
                          className="rounded-lg border border-rose-500/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/25"
                        >
                          Odadan Çık
                        </button>
                      </div>
                    )}
                  </div>

                  {roomError && (
                    <div className="border-b border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
                      {roomError}
                    </div>
                  )}

                  <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
                    {!liveRoomMeta ? (
                      <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
                        <p className="font-semibold text-slate-200">Şu an aktif bir odada değilsin.</p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          İlanlar sekmesinden bir odaya katılınca sohbet burada akar.
                        </p>
                      </div>
                    ) : roomLoading ? (
                      <div className="py-10 text-center text-xs text-slate-400">
                        Mesajlar yükleniyor...
                      </div>
                    ) : roomMessages.length === 0 ? (
                      <div className="py-10 text-center text-xs text-slate-400">
                        Bu odada henüz mesaj yok.
                      </div>
                    ) : (
                      roomMessages.map((msg) => {
                        const isMine = Boolean(sessionUserId && msg.user_id === sessionUserId);
                        const timeStr = formatClock(msg.created_at);
                        return (
                          <div
                            key={msg.id}
                            className={`flex max-w-[88%] flex-col ${
                              isMine ? "ml-auto items-end" : "mr-auto items-start"
                            }`}
                          >
                            <div className="mb-0.5 flex items-center gap-1.5 px-1 text-[10px] text-slate-400">
                              <button
                                type="button"
                                onClick={() => openUserProfile(msg.user_id)}
                                className="underline-offset-2 hover:text-white hover:underline"
                              >
                                {msg.author_name || "Oyuncu"}
                              </button>
                              {timeStr && <span>{timeStr}</span>}
                            </div>
                            <div
                              className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                                isMine
                                  ? "bg-[#6d4aff] text-white"
                                  : "border border-white/[0.08] bg-[#1a2236] text-slate-100"
                              }`}
                            >
                              {msg.content}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={socialChatBottomRef} />
                  </div>

                  <form
                    onSubmit={handleSendRoomMessage}
                    className="flex items-center gap-2 border-t border-white/[0.08] bg-[#0e1320] p-3"
                  >
                    <input
                      type="text"
                      value={roomInput}
                      onChange={(e) => setRoomInput(e.target.value)}
                      placeholder={
                        liveRoomMeta && sessionUserId
                          ? "Odaya mesaj yaz..."
                          : "Aktif odaya katıl"
                      }
                      disabled={!liveRoomMeta || !sessionUserId || roomSending}
                      className="flex-1 rounded-xl border border-white/10 bg-[#141b2b] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-[#6d4aff] disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!liveRoomMeta || !sessionUserId || !roomInput.trim() || roomSending}
                      className="rounded-xl bg-[#6d4aff] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#7b5cff] disabled:opacity-50"
                    >
                      {roomSending ? "..." : "Gönder"}
                    </button>
                  </form>
                </div>
              </aside>
            </main>
          ) : (
            <main className="grid min-w-0 flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
              <section className="space-y-5 lg:col-span-8">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                    🔍
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Oyun, oyuncu veya ilan ara..."
                    className="w-full rounded-xl border border-white/[0.08] bg-[#131926] py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-400 outline-none transition focus:border-[#6d4aff]"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                    CANLI İLANLAR - {selectedGame === "Tümü" ? "TÜM OYUNLAR" : selectedGame.toUpperCase()}
                  </span>
                  <span className="text-xs text-slate-500">{filteredPosts.length} ilan</span>
                </div>

                {listError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                    {listError}
                  </div>
                )}

                {deleteSuccess && (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
                    {deleteSuccess}
                  </div>
                )}

                <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111724] p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-base font-bold text-white">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/20 text-xs text-rose-400">
                      ●
                    </span>
                    <span>Canlı İlanlar</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {FILTER_CHIPS.map((chip) => {
                      const active = activeChip === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setActiveChip(chip.id)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            active
                              ? "bg-[#6d4aff] text-white shadow-[0_0_14px_rgba(109,74,255,0.4)]"
                              : "border border-white/[0.08] bg-[#1b2234] text-slate-300 hover:border-white/20 hover:text-white"
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>

                  {loading ? (
                    <div className="rounded-xl border border-white/[0.06] bg-[#161d2d] p-8 text-center text-sm text-slate-400">
                      İlanlar yükleniyor...
                    </div>
                  ) : filteredPosts.length === 0 ? (
                    <div className="rounded-xl border border-white/[0.06] bg-[#161d2d] p-8 text-center text-sm text-slate-400">
                      Bu filtrede henüz ilan yok. Sağ üstteki <strong>+ İlan Aç</strong> butonundan ilk ilanı sen açabilirsin.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredPosts.map((post, idx) => {
                        const postKey = post.id ?? idx;
                        const postKeyStr = String(postKey);
                        const postOwnerId = post.userId ?? post.user_id ?? null;
                        const canDelete = Boolean(
                          sessionUserId && postOwnerId && postOwnerId === sessionUserId
                        );
                        const gameKey = (post.game || "Valorant").toLowerCase();
                        const meta = gameMetaMap.get(gameKey);
                        const timeInfo = formatRelativeTime(post.created_at || post.createdAt);
                        const isJoined = joinedPostIds.has(postKeyStr);
                        const isDeleting = deletingPostId === postKeyStr;
                        const maxPlayersForPost = parseMaxPlayers(post);
                        const activeCountForPost = roomActiveCountByPostId.get(postKeyStr) ?? 0;
                        const isFull = !isJoined && activeCountForPost >= maxPlayersForPost;
                        const headline = post.title || post.note || post.description || post.content || "Oyun arkadaşı aranıyor";
                        const playerName = post.nickname || post.author || "Anonim Oyuncu";

                        const badges: string[] = [];
                        if (post.mode) badges.push(post.mode);
                        else badges.push("Ranked");
                        if (post.mic) badges.push("Mic On");
                        if (post.ageGroup === "18+") badges.push("Yaş +18");
                        if (post.rank && post.rank !== "Belirtilmedi") badges.push(post.rank);

                        return (
                          <article
                            key={postKey}
                            className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#171e2f] p-4 transition hover:border-[#6d4aff]/50 sm:flex-row sm:items-center"
                          >
                            <div className="flex min-w-0 items-start gap-3.5">
                              <div
                                className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 text-xs font-black text-white"
                                style={{ backgroundColor: `${meta?.accent || "#6d4aff"}26` }}
                              >
                                {meta?.logo ? (
                                  <img
                                    src={meta.logo}
                                    alt={post.game || "Oyun"}
                                    className="h-full w-full object-contain p-1"
                                  />
                                ) : (
                                  meta?.badge || "RND"
                                )}
                              </div>

                              <div className="min-w-0 space-y-1.5">
                                <h3 className="text-[15px] font-bold leading-snug text-white">
                                  {headline}
                                </h3>

                                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                                  <span>👤</span>
                                  <span className="font-medium text-slate-300">{playerName}</span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                  {badges.map((tag) => (
                                    <span
                                      key={tag}
                                      className="rounded-md border border-white/[0.07] bg-[#222b42] px-2 py-0.5 text-[11px] font-medium text-slate-200"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                  <span className="rounded-md border border-[#6d4aff]/30 bg-[#6d4aff]/15 px-2 py-0.5 text-[11px] font-semibold text-[#c4b5fd]">
                                    👥 {activeCountForPost}/{maxPlayersForPost}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                  timeInfo.live
                                    ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                                    : "border-white/[0.08] bg-[#1d2538] text-slate-300"
                                }`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${timeInfo.live ? "bg-rose-400" : "bg-slate-400"}`} />
                                {timeInfo.text}
                              </span>

                              <div className="flex items-center gap-2">
                                {canDelete && post.id !== undefined && (
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => handleDeletePost(post.id!)}
                                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50"
                                  >
                                    {isDeleting ? "Siliniyor..." : "Sil"}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isFull}
                                  onClick={async () => {
                                    if (!sessionUserId) {
                                      setIsAuthModalOpen(true);
                                      return;
                                    }
                                    const roomId = `room_post_${postKeyStr}`;
                                    setListError(null);

                                    if (isJoined) {
                                      setActiveRoom({
                                        roomId,
                                        postId: postKeyStr,
                                        gameSlug: mapGameToSlug(post.game),
                                        gameName: post.game || "Oyun",
                                        title: headline,
                                        maxPlayers: maxPlayersForPost,
                                      });
                                      return;
                                    }

                                    if (activeJoinedRoomId && activeJoinedRoomId !== roomId) {
                                      const switchRoom = window.confirm(
                                        "Zaten aktif bir odadasın. Mevcut odadan çıkıp bu odaya geçilsin mi?"
                                      );
                                      if (!switchRoom) return;

                                      dispatchSocial({ type: "LEAVE_ROOM", roomId: activeJoinedRoomId });
                                      await supabase
                                        .from("room_participants")
                                        .delete()
                                        .eq("room_id", activeJoinedRoomId)
                                        .eq("user_id", sessionUserId);
                                    }

                                    dispatchSocial({
                                      type: "JOIN_ROOM",
                                      roomId,
                                      postId: postKeyStr,
                                      gameSlug: mapGameToSlug(post.game),
                                      title: headline,
                                    });
                                    await supabase
                                      .from("room_participants")
                                      .upsert(
                                        { room_id: roomId, user_id: sessionUserId },
                                        { onConflict: "room_id,user_id" }
                                      );
                                    await loadRoomParticipants();
                                    await fetchPosts(true);

                                    setActiveRoom({
                                      roomId,
                                      postId: postKeyStr,
                                      gameSlug: mapGameToSlug(post.game),
                                      gameName: post.game || "Oyun",
                                      title: headline,
                                      maxPlayers: maxPlayersForPost,
                                    });
                                  }}
                                  className={`rounded-lg px-4 py-1.5 text-xs font-bold text-white transition ${
                                    isJoined
                                      ? "bg-emerald-600 hover:bg-emerald-500"
                                      : isFull
                                        ? "cursor-not-allowed bg-zinc-800 text-zinc-400"
                                        : activeJoinedRoomId
                                          ? "bg-zinc-700 hover:bg-zinc-600"
                                          : "bg-[#6d4aff] hover:bg-[#7d5eff]"
                                  }`}
                                >
                                  {isJoined ? "Odada" : isFull ? "Dolu" : "Katıl"}
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>

                <HomeSeoIntro />
              </section>

              <aside className="space-y-4 lg:col-span-4">
                {ANNOUNCEMENTS.length > 0 && (
                  <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#111724] p-4">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Etkinlikler &amp; Duyurular
                    </h2>
                    <div className="space-y-3">
                      {ANNOUNCEMENTS.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-white/[0.06] bg-[#171e2f] p-3"
                        >
                          <span className="mb-1 inline-block rounded bg-[#232c42] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                            {item.badge}
                          </span>
                          <h3 className="text-xs font-semibold text-white">{item.title}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#111724] p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      LED Ambiyans
                    </h2>
                    <button
                      type="button"
                      onClick={() => setLedEnabled((prev) => !prev)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                        ledEnabled
                          ? "border border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                          : "border border-zinc-700 bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {ledEnabled ? "Açık" : "Kapalı"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {LED_PRESETS.map((preset) => (
                      <button
                        key={preset.color}
                        type="button"
                        onClick={() => setLedColor(preset.color)}
                        title={preset.name}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          ledColor === preset.color ? "scale-110 border-white" : "border-transparent opacity-80 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: preset.color }}
                      />
                    ))}
                    <input
                      type="color"
                      value={ledColor}
                      onChange={(e) => setLedColor(e.target.value)}
                      title="Özel renk seç"
                      className="h-7 w-7 cursor-pointer rounded-full border border-zinc-700 bg-transparent p-0"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Parlaklık</span>
                      <span>{ledIntensity}px</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={36}
                      value={ledIntensity}
                      onChange={(e) => setLedIntensity(Number(e.target.value))}
                      className="w-full accent-[#6d4aff]"
                    />
                  </div>
                </div>
              </aside>
            </main>
          )}

          <footer className="border-t border-white/[0.06] bg-[#0e1320]/90 px-4 py-3.5 pb-14 text-xs text-slate-400 sm:px-6 sm:pb-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                RND (RealNightDuo) • Ücretsiz oyuncu eşleşmesi; para, hesap satışı veya takas yoktur.
              </span>
              <nav aria-label="Yasal ve kurumsal bağlantılar" className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <Link
                  href="/rehberler"
                  className="text-slate-300 underline-offset-2 hover:text-white hover:underline"
                >
                  Rehberler
                </Link>
                <Link
                  href="/hakkimizda"
                  className="text-slate-300 underline-offset-2 hover:text-white hover:underline"
                >
                  Hakkımızda
                </Link>
                <Link
                  href="/kurallar"
                  className="text-slate-300 underline-offset-2 hover:text-white hover:underline"
                >
                  Kurallar &amp; 5651
                </Link>
                <Link
                  href="/kvkk"
                  className="text-slate-300 underline-offset-2 hover:text-white hover:underline"
                >
                  KVKK
                </Link>
                <Link
                  href="/gizlilik"
                  className="text-slate-300 underline-offset-2 hover:text-white hover:underline"
                >
                  Gizlilik Politikası
                </Link>
                <Link
                  href="/iletisim"
                  className="text-slate-300 underline-offset-2 hover:text-white hover:underline"
                >
                  İletişim
                </Link>
              </nav>
            </div>
          </footer>
        </div>
      </div>

      {isPostModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setIsPostModalOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#121826] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h2 className="text-base font-bold text-white">Yeni Oyun Arkadaşı İlanı</h2>
                <p className="text-[11px] text-slate-400">Link / Tel / T.C. / Küfür filtresi aktif</p>
              </div>
              <button
                type="button"
                onClick={() => setIsPostModalOpen(false)}
                className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={game}
                  onChange={(e) => setGame(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white outline-none focus:border-[#6d4aff]"
                >
                  {GAMES.filter((g) => g.id !== "Tümü").map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Oyun içi nick (min 2 karakter)"
                  className="rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
                />
                <input
                  type="text"
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  placeholder="Rank (ör: Dia 2)"
                  className="rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Oda Kişi Sınırı
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MAX_PLAYER_OPTIONS.map((count) => {
                    const active = maxPlayers === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setMaxPlayers(count)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "bg-[#6d4aff] text-white ring-1 ring-[#a78bfa]"
                            : "border border-white/10 bg-[#0c101a] text-slate-300 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {count} Kişi
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Başlık (ör: Diamond 2 / Yücelik - Info veren duo arıyoruz)"
                className="w-full rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
              />

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Oyun modu, rol veya oynayacağın saatleri yaz..."
                className="w-full resize-none rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
              />

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-300">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={mic} onChange={(e) => setMic(e.target.checked)} className="accent-[#6d4aff]" />
                  Mikrofon zorunlu
                </label>
                <select
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value === "18-" ? "18-" : "18+")}
                  className="rounded border border-white/10 bg-[#0c101a] px-2 py-1 text-xs text-white"
                >
                  <option value="18+">18+ Yaş</option>
                  <option value="18-">18- Yaş</option>
                </select>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={acceptedRules} onChange={(e) => setAcceptedRules(e.target.checked)} className="accent-[#6d4aff]" />
                  <span>
                    <Link
                      href="/kurallar"
                      className="text-[#9b87ff] underline underline-offset-2 hover:text-white"
                    >
                      Kuralları
                    </Link>{" "}
                    kabul ediyorum
                  </span>
                </label>
              </div>

              {feedback && (
                <div
                  className={`rounded-lg px-3 py-2 text-xs ${
                    feedback.type === "error"
                      ? "border border-rose-500/40 bg-rose-500/10 text-rose-300"
                      : "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPostModalOpen(false)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#6d4aff] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#7b5cff] disabled:opacity-50"
                >
                  {submitting ? "Yayınlanıyor..." : "İlanı Yayınla"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAvatarModalOpen && currentUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setIsAvatarModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121826] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h2 className="text-base font-bold text-white">Profil Fotoğrafı Seç</h2>
                <p className="text-[11px] text-slate-400">
                  Hazır avatar seç veya galerinden fotoğraf yükle
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAvatarModalOpen(false)}
                className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
              >
                ✕
              </button>
            </div>

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.currentTarget.value = "";
                void handleGalleryUpload(file);
              }}
            />

            <button
              type="button"
              disabled={avatarSaving}
              onClick={() => galleryInputRef.current?.click()}
              className="mb-3.5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#6d4aff]/60 bg-[#6d4aff]/10 px-4 py-2.5 text-xs font-semibold text-[#c4b5fd] transition hover:bg-[#6d4aff]/20 disabled:opacity-50"
            >
              <span>{avatarSaving ? "Yükleniyor..." : "Galeriden Fotoğraf Yükle"}</span>
            </button>

            {avatarError && (
              <p className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {avatarError}
              </p>
            )}

            <div className="grid grid-cols-3 gap-3">
              {PRESET_AVATARS.map((avatarPath, i) => {
                const selected = currentAvatarUrl === avatarPath;
                return (
                  <button
                    key={avatarPath}
                    type="button"
                    disabled={avatarSaving}
                    onClick={() => void handleSelectAvatar(avatarPath)}
                    className={`group relative overflow-hidden rounded-2xl border p-1.5 transition ${
                      selected
                        ? "border-[#6d4aff] bg-[#6d4aff]/20 ring-2 ring-[#6d4aff]"
                        : "border-white/10 bg-[#171e2f] hover:border-white/30"
                    }`}
                  >
                    <img
                      src={avatarPath}
                      alt={`Avatar ${i + 1}`}
                      className="aspect-square w-full rounded-xl object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUserId={sessionUserId ?? ""}
        users={socialStore.users}
        onRegister={(payload) =>
          dispatchSocial({ type: "REGISTER_USER", ...payload })
        }
        onSwitchUser={(userId) => {
          if (!userId) {
            setAuthUser(null);
            clearSocialSnapshot();
            dispatchSocial({ type: "RESET_SOCIAL_STORE" });
            return;
          }
          dispatchSocial({ type: "SWITCH_USER", userId });
        }}
        onSignOut={handleSignOut}
      />
    </div>
  );
}