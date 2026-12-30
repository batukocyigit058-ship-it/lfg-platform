"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GAME_LABELS } from "@/lib/mockSocial";
import {
  getFriendshipState,
  guardSocialText,
  isFollowingUser,
  rankDiscoveryFeedPosts,
} from "@/lib/socialHelpers";
import type {
  GameSlug,
  MainTab,
  ModerationReportReason,
  ModerationReportStatus,
  SocialFeedPost,
  SocialStoreSnapshot,
  UserProfile,
} from "@/types/social";

type NotificationKind =
  | "like"
  | "comment"
  | "follow"
  | "friend_request"
  | "friend_accept"
  | "dm"
  | string;

interface SocialHubSectionProps {
  store: SocialStoreSnapshot;
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  selectedGame: GameSlug | "all";
  currentUserAvatar?: string | null;
  followerCount?: number;
  followerUserIds?: string[];
  viewedUserId?: string | null;
  onClearViewedUser?: () => void;
  onOpenUserProfile?: (userId: string) => void;
  onOpenDirectChat?: (userId: string) => void;
  onOpenEditProfile?: () => void;
  onOpenCreatePost?: () => void;
  onCreateFeedPost?: (payload: {
    gameSlug: GameSlug;
    caption: string;
    mediaUrl?: string;
    authorAvatarUrl?: string;
  }) => void;
  onToggleFeedLike?: (postId: string) => void;
  onAddFeedComment?: (postId: string, delta?: number) => void;
  onAddFeedCommentBody?: (
    postId: string,
    body: string,
    authorAvatarUrl?: string
  ) => void;
  onRecordFeedDwell?: (postId: string, seconds: number) => void;
  onMarkNotificationRead?: (notificationId: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onSendFriendRequest: (toUserId: string, note: string, gameSlug: GameSlug) => void;
  onRespondFriendRequest: (requestId: string, action: "accepted" | "declined") => void;
  onToggleFollow: (targetUserId: string) => void;
  onToggleBlock: (targetUserId: string) => void;
  onUpdateBio: (bio: string) => void;
  onSelectRoom?: (roomId: string) => void;
  onSendRoomMessage?: (roomId: string, body: string) => void;
  onToggleRoomReady?: (roomId: string) => void;
  onLeaveRoom?: (roomId: string) => void;
  onReportContent?: (payload: {
    targetUserId: string;
    targetType: "user" | "room_message" | "post";
    targetId: string;
    roomId?: string;
    reason: ModerationReportReason;
    note?: string;
  }) => void;
  onResolveReport?: (payload: {
    reportId: string;
    resolution: Extract<ModerationReportStatus, "warned" | "removed" | "dismissed">;
    roomId?: string;
  }) => void;
}

const STATUS_LABEL: Record<UserProfile["status"], string> = {
  online: "Çevrimiçi",
  "in-room": "Odada",
  away: "Uzakta",
  offline: "Çevrimdışı",
};

const STATUS_DOT: Record<UserProfile["status"], string> = {
  online: "bg-emerald-400",
  "in-room": "bg-sky-400",
  away: "bg-amber-400",
  offline: "bg-zinc-500",
};

const REPORT_REASON_LABEL: Record<ModerationReportReason, string> = {
  harassment: "Taciz / Hakaret",
  profanity: "Küfür",
  spam_link: "Spam / Link",
  personal_data: "Kişisel Veri / T.C. / Tel",
  underage_risk: "Yaş / Güvenlik Riski",
  other: "Diğer",
};

const REPORT_STATUS_LABEL: Record<ModerationReportStatus, string> = {
  pending: "Beklemede",
  warned: "Uyarıldı (-15 Güven)",
  removed: "Kaldırıldı",
  dismissed: "Reddedildi",
};

const GAME_OPTIONS: GameSlug[] = [
  "valorant",
  "lol",
  "pubg",
  "fifa",
  "cs2",
  "metin2",
  "minecraft",
  "roblox",
];

const DEFAULT_AVATAR = "/avatars/avatar-1.png";

export function SocialHubSection({
  store,
  activeTab,
  onChangeTab,
  selectedGame,
  currentUserAvatar,
  followerCount,
  followerUserIds,
  viewedUserId,
  onClearViewedUser,
  onOpenUserProfile,
  onOpenDirectChat,
  onOpenEditProfile,
  onOpenCreatePost,
  onCreateFeedPost,
  onToggleFeedLike,
  onAddFeedComment,
  onAddFeedCommentBody,
  onRecordFeedDwell,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onSendFriendRequest,
  onRespondFriendRequest,
  onToggleFollow,
  onToggleBlock,
  onUpdateBio,
  onReportContent,
  onResolveReport,
}: SocialHubSectionProps) {
  const me = store.currentUserId ? store.users[store.currentUserId] : undefined;
  const [playerSearch, setPlayerSearch] = useState("");
  const [followModalMode, setFollowModalMode] = useState<"followers" | "following" | null>(null);

  const otherUsers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase().replace(/^@/, "");
    return Object.values(store.users).filter((u) => {
      if (u.id === store.currentUserId || store.blockedUserIds.includes(u.id)) {
        return false;
      }
      if (!q) return true;
      return (
        u.handle.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q)
      );
    });
  }, [playerSearch, store.blockedUserIds, store.currentUserId, store.users]);

  const profileTarget = useMemo(() => {
    if (viewedUserId && store.users[viewedUserId]) {
      return store.users[viewedUserId];
    }
    return me;
  }, [me, store.users, viewedUserId]);

  const isViewingOwnProfile = Boolean(
    me && profileTarget && me.id === profileTarget.id
  );

  const [liveAvatarUrl, setLiveAvatarUrl] = useState<string | null>(
    currentUserAvatar ?? null
  );

  useEffect(() => {
    if (currentUserAvatar) {
      setLiveAvatarUrl(currentUserAvatar);
      return;
    }
    if (typeof window !== "undefined" && store.currentUserId) {
      const saved = localStorage.getItem(`rnd_avatar_${store.currentUserId}`);
      if (saved) {
        setLiveAvatarUrl(saved);
        return;
      }
    }
    setLiveAvatarUrl(me?.avatarUrl ?? DEFAULT_AVATAR);
  }, [currentUserAvatar, store.currentUserId, me?.avatarUrl]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleAvatarUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<{
        userId?: string;
        avatarUrl?: string;
      }>;
      if (
        customEvent.detail?.userId &&
        customEvent.detail.userId === store.currentUserId &&
        customEvent.detail.avatarUrl
      ) {
        setLiveAvatarUrl(customEvent.detail.avatarUrl);
      }
    };
    window.addEventListener("rnd:avatar-updated", handleAvatarUpdated);
    return () => {
      window.removeEventListener("rnd:avatar-updated", handleAvatarUpdated);
    };
  }, [store.currentUserId]);

  const effectiveMyAvatar =
    currentUserAvatar || liveAvatarUrl || me?.avatarUrl || DEFAULT_AVATAR;

  const profileAvatar = isViewingOwnProfile
    ? effectiveMyAvatar
    : profileTarget?.avatarUrl || DEFAULT_AVATAR;

  const resolvedFollowerIds = useMemo(() => {
    const merged = new Set<string>([
      ...(followerUserIds ?? []),
      ...(store.followerIds ?? []),
    ]);
    return Array.from(merged);
  }, [followerUserIds, store.followerIds]);

  const displayedFollowerCount = useMemo(() => {
    if (!profileTarget) return 0;
    if (isViewingOwnProfile) {
      return Math.max(followerCount ?? 0, resolvedFollowerIds.length);
    }
    return profileTarget.followersCount ?? 0;
  }, [followerCount, isViewingOwnProfile, profileTarget, resolvedFollowerIds.length]);

  const modalFollowUserIds = useMemo(() => {
    if (!followModalMode) return [];
    if (followModalMode === "followers") return resolvedFollowerIds;
    return store.followingIds ?? [];
  }, [followModalMode, resolvedFollowerIds, store.followingIds]);

  const [requestNotes, setRequestNotes] = useState<Record<string, string>>({});
  const [requestErrors, setRequestErrors] = useState<Record<string, string>>({});

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [bioDraft, setBioDraft] = useState(me?.bio ?? "");
  const [bioError, setBioError] = useState<string | null>(null);
  const [bioSaved, setBioSaved] = useState(false);

  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [postGameSlug, setPostGameSlug] = useState<GameSlug>(
    selectedGame !== "all" ? selectedGame : "valorant"
  );
  const [postCaption, setPostCaption] = useState("");
  const [postMediaUrl, setPostMediaUrl] = useState("");
  const [postError, setPostError] = useState<string | null>(null);

  const [openCommentPostIds, setOpenCommentPostIds] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({});
  const [likesModalPost, setLikesModalPost] = useState<SocialFeedPost | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const dwellTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    setBioDraft(me?.bio ?? "");
    setBioError(null);
    setBioSaved(false);
  }, [me?.id, me?.bio]);

  const [reportTarget, setReportTarget] = useState<{
    targetUserId: string;
    targetType: "user" | "room_message" | "post";
    targetId: string;
    roomId?: string;
    label: string;
  } | null>(null);
  const [reportReason, setReportReason] =
    useState<ModerationReportReason>("harassment");
  const [reportNote, setReportNote] = useState("");

  const incomingRequests = store.currentUserId
    ? store.friendRequests.filter(
        (r) => r.status === "pending" && r.toUserId === store.currentUserId
      )
    : [];
  const outgoingRequests = store.currentUserId
    ? store.friendRequests.filter(
        (r) => r.status === "pending" && r.fromUserId === store.currentUserId
      )
    : [];

  const friendUsers = store.friendIds
    .map((id) => store.users[id])
    .filter((u): u is UserProfile => Boolean(u));

  const reports = store.reports ?? [];
  const feedPosts = store.feedPosts ?? [];
  const notifications = store.notifications ?? [];
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const rankedDiscoveryPosts = useMemo(() => {
    const filtered =
      selectedGame === "all"
        ? feedPosts
        : feedPosts.filter((p) => p.gameSlug === selectedGame);

    return rankDiscoveryFeedPosts(filtered, {
      followingIds: store.followingIds,
      favoriteGames: me?.favoriteGames ?? [],
      blockedUserIds: store.blockedUserIds,
      minEngagementThreshold: 0,
    });
  }, [feedPosts, me?.favoriteGames, selectedGame, store.blockedUserIds, store.followingIds]);

  const profileFeedPosts = useMemo(() => {
    if (!profileTarget) return [];
    return feedPosts.filter((p) => p.authorId === profileTarget.id);
  }, [feedPosts, profileTarget]);

  useEffect(() => {
    if (activeTab !== "kesfet" || !onRecordFeedDwell || rankedDiscoveryPosts.length === 0) {
      return;
    }

    const interval = window.setInterval(() => {
      for (const post of rankedDiscoveryPosts.slice(0, 3)) {
        dwellTimersRef.current[post.id] = (dwellTimersRef.current[post.id] ?? 0) + 5;
        onRecordFeedDwell(post.id, 5);
      }
    }, 5000);

    return () => window.clearInterval(interval);
  }, [activeTab, onRecordFeedDwell, rankedDiscoveryPosts]);

  function openCreatePostModal() {
    if (!me) return;
    if (onOpenCreatePost) {
      onOpenCreatePost();
    }
    setPostGameSlug(selectedGame !== "all" ? selectedGame : "valorant");
    setPostCaption("");
    setPostMediaUrl("");
    setPostError(null);
    setIsCreatePostOpen(true);
  }

  function handleCreatePostSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    const check = guardSocialText(postCaption, { maxLength: 320 });
    if (!check.ok) {
      setPostError(check.error ?? "Paylaşım metni kurallara uymuyor.");
      return;
    }
    setPostError(null);
    onCreateFeedPost?.({
      gameSlug: postGameSlug,
      caption: postCaption.trim(),
      mediaUrl: postMediaUrl.trim() || undefined,
      authorAvatarUrl: effectiveMyAvatar,
    });
    setIsCreatePostOpen(false);
    setPostCaption("");
    setPostMediaUrl("");
  }

  function handleRequestSubmit(targetUserId: string, gameSlug: GameSlug) {
    const rawNote =
      requestNotes[targetUserId] ??
      "Odadaki uyumumuz iyiydi, arkadaş listesine ekleyelim mi?";
    const check = guardSocialText(rawNote, { maxLength: 180 });
    if (!check.ok) {
      setRequestErrors((prev) => ({
        ...prev,
        [targetUserId]: check.error ?? "İstek notu kurallara uymuyor.",
      }));
      return;
    }

    setRequestErrors((prev) => ({ ...prev, [targetUserId]: "" }));
    onSendFriendRequest(targetUserId, rawNote.trim(), gameSlug);
    setRequestNotes((prev) => ({ ...prev, [targetUserId]: "" }));
  }

  function handleBioSave(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    const check = guardSocialText(bioDraft, { maxLength: 240, allowEmpty: true });
    if (!check.ok) {
      setBioError(check.error ?? "Biyografi kaydedilemedi.");
      setBioSaved(false);
      return;
    }
    setBioError(null);
    onUpdateBio(bioDraft.trim());
    setBioSaved(true);
    setTimeout(() => {
      setIsEditModalOpen(false);
      setBioSaved(false);
    }, 350);
  }

  function handleCommentSubmit(postId: string) {
    const draft = (commentDrafts[postId] ?? "").trim();
    const check = guardSocialText(draft, { maxLength: 200 });
    if (!check.ok) {
      setCommentErrors((prev) => ({
        ...prev,
        [postId]: check.error ?? "Yorum kurallara uymuyor.",
      }));
      return;
    }
    setCommentErrors((prev) => ({ ...prev, [postId]: "" }));
    if (onAddFeedCommentBody) {
      onAddFeedCommentBody(postId, draft, effectiveMyAvatar);
    } else {
      onAddFeedComment?.(postId, 1);
    }
    setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    setOpenCommentPostIds((prev) => ({ ...prev, [postId]: true }));
  }

  function formatNotificationText(
    type: NotificationKind,
    actorHandle: string,
    preview?: string
  ) {
    if (type === "like") return `@${actorHandle} paylaşımını beğendi.`;
    if (type === "comment") return `@${actorHandle} yorum yaptı${preview ? `: "${preview}"` : "."}`;
    if (type === "follow") return preview || `@${actorHandle} takip etti.`;
    if (type === "dm") return preview || `@${actorHandle} sana özel mesaj gönderdi.`;
    if (type === "friend_request") return `@${actorHandle} arkadaşlık isteği gönderdi.`;
    if (type === "friend_accept") return `@${actorHandle} arkadaşlık isteğini kabul etti.`;
    return `@${actorHandle} etkileşimde bulundu.`;
  }

  return (
    <div className="space-y-4">
      <div className="relative flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-2">
        <div className="flex items-center gap-1">
          {(
            [
              { id: "kesfet", label: "Keşfet" },
              { id: "sosyal", label: `Sosyal (${incomingRequests.length})` },
              { id: "profil", label: "Profil" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-white text-zinc-950"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {me && (
            <button
              type="button"
              onClick={openCreatePostModal}
              className="rounded-xl bg-[#6d4aff] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#7b5cff]"
            >
              + Paylaşım Yap
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsNotificationsOpen((prev) => !prev)}
            className="relative rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-100 transition hover:border-zinc-600"
            title="Bildirimler"
          >
            🔔
            {unreadNotificationsCount > 0 && (
              <span className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
          <span className="px-2 text-[11px] text-zinc-400">
            Oyun filtresi:{" "}
            <strong className="text-zinc-200">
              {selectedGame === "all" ? "Tümü" : GAME_LABELS[selectedGame]}
            </strong>
          </span>
        </div>

        {isNotificationsOpen && (
          <div className="absolute right-2 top-14 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-[#121826] p-3.5 shadow-2xl">
            <div className="mb-2.5 flex items-center justify-between border-b border-white/[0.08] pb-2">
              <h3 className="text-xs font-bold text-white">Bildirimler</h3>
              <div className="flex items-center gap-2">
                {unreadNotificationsCount > 0 && onMarkAllNotificationsRead && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="text-[10px] font-semibold text-[#c4b5fd] hover:text-white"
                  >
                    Tümünü Okundu Yap
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsNotificationsOpen(false)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>
            {notifications.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                Henüz bildirim yok.
              </p>
            ) : (
              <div className="max-h-72 space-y-1.5 overflow-y-auto">
                {notifications.map((notif) => {
                  const kind: NotificationKind = notif.type;
                  return (
                    <button
                      key={notif.id}
                      type="button"
                      onClick={() => {
                        onMarkNotificationRead?.(notif.id);
                        if (kind === "dm") {
                          onOpenDirectChat?.(notif.actorId);
                        }
                      }}
                      className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                        notif.read
                          ? "border-white/[0.05] bg-[#0e1320] text-slate-400"
                          : "border-[#6d4aff]/40 bg-[#6d4aff]/10 text-white"
                      }`}
                    >
                      <p className="leading-snug">
                        {formatNotificationText(kind, notif.actorHandle, notif.preview)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {activeTab === "kesfet" && (
        <div className="space-y-4">
          <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Oyuncu Ara &amp; Bağlan
                </h2>
                <p className="text-[11px] text-zinc-400">
                  Kullanıcı adı (@handle) veya görünen ad ile kayıtlı oyuncuları bul
                </p>
              </div>
              <input
                type="text"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder="@kullaniciadi veya isim ara..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#6d4aff] focus:outline-none sm:w-64"
              />
            </div>

            {otherUsers.length === 0 ? (
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-6 text-center text-xs text-zinc-400">
                Aramana uygun kayıtlı oyuncu bulunamadı.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {otherUsers.map((user) => {
                  const state = getFriendshipState(store, user.id);
                  const following = isFollowingUser(store, user.id);
                  const primaryGame =
                    selectedGame !== "all"
                      ? selectedGame
                      : user.favoriteGames[0] ?? "valorant";

                  return (
                    <article
                      key={user.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={user.avatarUrl || DEFAULT_AVATAR}
                              alt={user.displayName}
                              className="h-10 w-10 rounded-xl border border-zinc-700 object-cover"
                              onError={(e) => {
                                e.currentTarget.src = DEFAULT_AVATAR;
                              }}
                            />
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-semibold text-white">
                                  {user.displayName}
                                </span>
                                <span
                                  className={`h-2 w-2 rounded-full ${STATUS_DOT[user.status]}`}
                                  title={STATUS_LABEL[user.status]}
                                />
                              </div>
                              <p className="text-[11px] text-zinc-400">
                                @{user.handle} • Güven %{user.trustScore}
                              </p>
                            </div>
                          </div>
                          <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-300">
                            {STATUS_LABEL[user.status]}
                          </span>
                        </div>

                        {user.bio && (
                          <p className="text-xs leading-relaxed text-zinc-300">
                            {user.bio}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 border-t border-zinc-800/80 pt-2.5">
                        {state === "none" && (
                          <>
                            <input
                              type="text"
                              value={requestNotes[user.id] ?? ""}
                              onChange={(e) =>
                                setRequestNotes((prev) => ({
                                  ...prev,
                                  [user.id]: e.target.value,
                                }))
                              }
                              placeholder="Kısa istek notu (opsiyonel)..."
                              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
                            />
                            {requestErrors[user.id] && (
                              <p className="text-[11px] text-red-400">
                                {requestErrors[user.id]}
                              </p>
                            )}
                          </>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleFollow(user.id)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                              following
                                ? "border border-sky-500/40 bg-sky-500/15 text-sky-300"
                                : "border border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                            }`}
                          >
                            {following ? "Takip Ediliyor" : "Takip Et"}
                          </button>

                          {onOpenDirectChat && (
                            <button
                              type="button"
                              onClick={() => onOpenDirectChat(user.id)}
                              className="rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20"
                            >
                              DM
                            </button>
                          )}

                          {state === "friends" && (
                            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                              Arkadaş ✓
                            </span>
                          )}
                          {state === "outgoing_pending" && (
                            <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-300">
                              İstek Gönderildi
                            </span>
                          )}
                          {state === "incoming_pending" && (
                            <button
                              type="button"
                              onClick={() => onChangeTab("sosyal")}
                              className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-950"
                            >
                              İsteği İncele
                            </button>
                          )}
                          {state === "none" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRequestSubmit(user.id, primaryGame)
                              }
                              className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-950 hover:bg-zinc-200"
                            >
                              Arkadaş Ekle
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setReportReason("harassment");
                              setReportNote("");
                              setReportTarget({
                                targetUserId: user.id,
                                targetType: "user",
                                targetId: user.id,
                                label: `${user.displayName} (@${user.handle})`,
                              });
                            }}
                            className="rounded-lg px-2 py-1 text-[11px] text-amber-300/85 hover:text-amber-200"
                          >
                            Şikayet Et
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleBlock(user.id)}
                            className="ml-auto rounded-lg px-2 py-1 text-[11px] text-zinc-500 hover:text-red-300"
                          >
                            Engelle
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Keşfet Akışı
                </h2>
                <p className="text-[11px] text-zinc-400">
                  Beğeni, yorum, kalma süresi ve takip yakınlığına göre sıralanır
                </p>
              </div>
              {me && (
                <button
                  type="button"
                  onClick={openCreatePostModal}
                  className="rounded-xl border border-[#6d4aff]/40 bg-[#6d4aff]/15 px-3 py-1.5 text-xs font-semibold text-[#c4b5fd] hover:bg-[#6d4aff]/25"
                >
                  + Paylaşım Yap
                </button>
              )}
            </div>

            {rankedDiscoveryPosts.length === 0 ? (
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-6 text-center text-xs text-zinc-400">
                Henüz öne çıkan paylaşım yok. Profilinden <strong>+ Paylaşım Yap</strong> ile ilk içeriğini ekle.
              </div>
            ) : (
              <div className="mx-auto max-w-xl space-y-5">
                {rankedDiscoveryPosts.map((post) => {
                  const isLiked = me ? post.likedByUserIds.includes(me.id) : false;
                  const isCommentsOpen = Boolean(openCommentPostIds[post.id]);
                  const draft = commentDrafts[post.id] ?? "";
                  const comments = post.comments ?? [];

                  return (
                    <article
                      key={post.id}
                      className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#101522]"
                    >
                      <div className="flex items-center justify-between gap-2 px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={post.authorAvatarUrl || DEFAULT_AVATAR}
                            alt={post.authorDisplayName}
                            className="h-9 w-9 rounded-full border border-zinc-700 object-cover ring-1 ring-[#6d4aff]/50"
                            onError={(e) => {
                              e.currentTarget.src = DEFAULT_AVATAR;
                            }}
                          />
                          <div>
                            <p className="text-xs font-semibold text-white">
                              @{post.authorHandle}
                            </p>
                            <p className="text-[10px] text-zinc-400">
                              {GAME_LABELS[post.gameSlug]} • {post.dwellSeconds}sn izlenme
                            </p>
                          </div>
                        </div>

                        {me && post.authorId !== me.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setReportReason("other");
                              setReportNote("");
                              setReportTarget({
                                targetUserId: post.authorId,
                                targetType: "post",
                                targetId: post.id,
                                label: `@${post.authorHandle} paylaşımı`,
                              });
                            }}
                            className="rounded-lg px-2 py-1 text-[11px] text-amber-300/85 hover:text-amber-200"
                          >
                            Şikayet Et
                          </button>
                        )}
                      </div>

                      {post.mediaUrl ? (
                        <div className="aspect-square w-full overflow-hidden border-y border-zinc-800 bg-zinc-950">
                          <img
                            src={post.mediaUrl}
                            alt={post.caption}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        </div>
                      ) : (
                        <div className="flex aspect-[16/9] w-full flex-col justify-between border-y border-zinc-800 bg-gradient-to-br from-[#1d1b38] via-[#141928] to-[#0d121d] p-5">
                          <span className="w-fit rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-purple-200">
                            {GAME_LABELS[post.gameSlug]}
                          </span>
                          <p className="text-base font-medium leading-relaxed text-white">
                            {post.caption}
                          </p>
                        </div>
                      )}

                      <div className="space-y-2.5 px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => onToggleFeedLike?.(post.id)}
                            className={`rounded-lg px-3 py-1 font-medium transition ${
                              isLiked
                                ? "border border-rose-500/40 bg-rose-500/20 text-rose-200"
                                : "border border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                            }`}
                          >
                            {isLiked ? "♥" : "♡"} Beğen
                          </button>
                          <button
                            type="button"
                            onClick={() => setLikesModalPost(post)}
                            className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-zinc-600"
                          >
                            {post.likesCount} beğeni
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenCommentPostIds((prev) => ({
                                ...prev,
                                [post.id]: !prev[post.id],
                              }))
                            }
                            className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-zinc-600"
                          >
                            💬 Yorumları {isCommentsOpen ? "Gizle" : "Aç"} ({post.commentsCount})
                          </button>
                        </div>

                        <p className="text-xs leading-relaxed text-zinc-100">
                          <strong className="mr-1.5 text-white">@{post.authorHandle}</strong>
                          {post.caption}
                        </p>

                        {isCommentsOpen && (
                          <div className="space-y-2 rounded-xl border border-zinc-800/90 bg-zinc-950/90 p-3">
                            {comments.length === 0 ? (
                              <p className="text-[11px] text-zinc-500">
                                Henüz yorum yok. İlk yorumu sen yaz.
                              </p>
                            ) : (
                              <div className="space-y-1.5">
                                {comments.map((cmt) => (
                                  <div
                                    key={cmt.id}
                                    className="rounded-lg bg-zinc-900/80 px-2.5 py-1.5 text-[11px]"
                                  >
                                    <span className="font-semibold text-white">
                                      @{cmt.authorHandle}
                                    </span>{" "}
                                    <span className="text-zinc-200">{cmt.body}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleCommentSubmit(post.id);
                              }}
                              className="flex items-center gap-2 pt-1"
                            >
                              <input
                                type="text"
                                value={draft}
                                onChange={(e) =>
                                  setCommentDrafts((prev) => ({
                                    ...prev,
                                    [post.id]: e.target.value,
                                  }))
                                }
                                placeholder="Yorum yaz..."
                                className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
                              />
                              <button
                                type="submit"
                                disabled={!draft.trim()}
                                className="rounded-lg bg-[#6d4aff] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#7b5cff] disabled:opacity-50"
                              >
                                Gönder
                              </button>
                            </form>
                            {commentErrors[post.id] && (
                              <p className="text-[11px] text-rose-400">
                                {commentErrors[post.id]}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === "sosyal" && (
        <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Gelen Arkadaş İstekleri ({incomingRequests.length})
              </h3>
              {incomingRequests.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Bekleyen gelen istek yok.
                </p>
              ) : (
                incomingRequests.map((req) => {
                  const sender = store.users[req.fromUserId];
                  return (
                    <div
                      key={req.id}
                      className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white">
                          {sender?.displayName ?? req.fromUserId}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {GAME_LABELS[req.gameSlug]}
                        </span>
                      </div>
                      <p className="text-zinc-300">{req.note}</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onRespondFriendRequest(req.id, "accepted")
                          }
                          className="rounded-lg bg-emerald-500 px-3 py-1 text-[11px] font-semibold text-zinc-950 hover:bg-emerald-400"
                        >
                          Kabul Et
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRespondFriendRequest(req.id, "declined")
                          }
                          className="rounded-lg border border-zinc-700 px-3 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
                        >
                          Reddet
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Giden İstekler ({outgoingRequests.length})
              </h3>
              {outgoingRequests.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Bekleyen giden istek yok.
                </p>
              ) : (
                outgoingRequests.map((req) => {
                  const target = store.users[req.toUserId];
                  return (
                    <div
                      key={req.id}
                      className="space-y-1 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white">
                          {target?.displayName ?? req.toUserId}
                        </span>
                        <span className="text-[11px] text-amber-300">
                          Beklemede
                        </span>
                      </div>
                      <p className="text-zinc-400">{req.note}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Arkadaş Listesi ({friendUsers.length})
            </h3>
            {friendUsers.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Henüz ekli arkadaşın yok. Odalarda tanıştığın oyuncuları
                ekleyebilirsin.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {friendUsers.map((friend) => (
                  <div
                    key={friend.id}
                    className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${STATUS_DOT[friend.status]}`}
                      />
                      <div>
                        <p className="font-medium text-white">
                          {friend.displayName}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {STATUS_LABEL[friend.status]}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {onOpenDirectChat && (
                        <button
                          type="button"
                          onClick={() => onOpenDirectChat(friend.id)}
                          className="rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-[11px] text-sky-200 hover:bg-sky-500/20"
                        >
                          DM
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleFollow(friend.id)}
                        className="rounded-md border border-zinc-800 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
                      >
                        {isFollowingUser(store, friend.id)
                          ? "Takipte"
                          : "Takip Et"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {activeTab === "profil" && (
        <div className="space-y-6">
          {!profileTarget ? (
            <section className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-6 text-center text-xs text-zinc-400">
              Profil bilgilerini görüntülemek için giriş yapmalısın.
            </section>
          ) : (
            <>
              <section className="relative overflow-hidden rounded-2xl border border-[#6d4aff]/35 bg-gradient-to-br from-[#191733] via-[#121826] to-[#0e1320] p-5 shadow-[0_0_35px_rgba(109,74,255,0.14)]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={profileAvatar}
                      alt={profileTarget.displayName}
                      className="h-16 w-16 rounded-2xl border border-white/15 object-cover ring-2 ring-[#6d4aff]/70"
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_AVATAR;
                      }}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-white">
                          {profileTarget.displayName}
                        </h2>
                        <span className="text-xs text-slate-400">
                          @{profileTarget.handle}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                        <span>
                          <strong className="text-white">{profileFeedPosts.length}</strong> Paylaşım
                        </span>
                        <button
                          type="button"
                          onClick={() => setFollowModalMode("followers")}
                          className="underline-offset-2 hover:text-white hover:underline"
                        >
                          <strong className="text-white">{displayedFollowerCount}</strong>{" "}
                          Takipçi
                        </button>
                        <button
                          type="button"
                          onClick={() => setFollowModalMode("following")}
                          className="underline-offset-2 hover:text-white hover:underline"
                        >
                          <strong className="text-white">
                            {isViewingOwnProfile ? store.followingIds.length : profileTarget.followingCount}
                          </strong>{" "}
                          Takip
                        </button>
                        <span>
                          <strong className="text-white">
                            {isViewingOwnProfile ? store.friendIds.length : profileTarget.friendsCount}
                          </strong>{" "}
                          Arkadaş
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isViewingOwnProfile ? (
                      <>
                        <button
                          type="button"
                          onClick={openCreatePostModal}
                          className="rounded-xl bg-[#6d4aff] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#7b5cff]"
                        >
                          + Paylaşım Yap
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenEditProfile) {
                              onOpenEditProfile();
                            } else {
                              setBioDraft(profileTarget.bio ?? "");
                              setBioError(null);
                              setBioSaved(false);
                              setIsEditModalOpen(true);
                            }
                          }}
                          className="rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.1]"
                        >
                          Profili Düzenle
                        </button>
                      </>
                    ) : (
                      <>
                        {onOpenDirectChat && (
                          <button
                            type="button"
                            onClick={() => onOpenDirectChat(profileTarget.id)}
                            className="rounded-xl border border-sky-500/35 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                          >
                            DM Gönder
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleFollow(profileTarget.id)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                            isFollowingUser(store, profileTarget.id)
                              ? "border border-sky-500/40 bg-sky-500/15 text-sky-300"
                              : "bg-[#6d4aff] text-white hover:bg-[#7b5cff]"
                          }`}
                        >
                          {isFollowingUser(store, profileTarget.id)
                            ? "Takip Ediliyor"
                            : "Takip Et"}
                        </button>
                        {onClearViewedUser && (
                          <button
                            type="button"
                            onClick={onClearViewedUser}
                            className="rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.1]"
                          >
                            Kendi Profilime Dön
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {profileTarget.bio && (
                  <p className="mt-3.5 border-t border-white/[0.08] pt-3 text-xs leading-relaxed text-slate-300">
                    {profileTarget.bio}
                  </p>
                )}
              </section>

              <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                    {isViewingOwnProfile ? "Paylaşımlarım" : "Paylaşımlar"} ({profileFeedPosts.length})
                  </h3>
                </div>

                {profileFeedPosts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 p-8 text-center text-xs text-zinc-500">
                    Henüz paylaşım yok.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {profileFeedPosts.map((post) => (
                      <article
                        key={post.id}
                        onClick={() => setLikesModalPost(post)}
                        className="group relative aspect-square cursor-pointer overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900"
                      >
                        {post.mediaUrl ? (
                          <img
                            src={post.mediaUrl}
                            alt={post.caption}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#1d1b38] via-[#141928] to-[#0f131f] p-3.5">
                            <span className="w-fit rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-purple-200">
                              {GAME_LABELS[post.gameSlug]}
                            </span>
                            <p className="line-clamp-4 text-xs font-medium leading-snug text-white">
                              {post.caption}
                            </p>
                          </div>
                        )}

                        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2.5 opacity-0 transition group-hover:opacity-100">
                          <span className="w-fit rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200">
                            {GAME_LABELS[post.gameSlug]}
                          </span>
                          <div className="flex items-center justify-between text-[11px] font-semibold text-white">
                            <span>♥ {post.likesCount}</span>
                            <span>💬 {post.commentsCount}</span>
                            <span>{post.dwellSeconds}sn</span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {isViewingOwnProfile && (
                <section className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                      Moderasyon &amp; Şikayet Kayıtları ({reports.length})
                    </h3>
                    <span className="text-[11px] text-zinc-500">
                      Uyar / Kaldır / Reddet
                    </span>
                  </div>

                  {reports.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      Henüz şikayet kaydı bulunmuyor.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {reports.map((rep) => {
                        const targetUser = store.users[rep.targetUserId];
                        const reportRoomId = (rep as { roomId?: string }).roomId;
                        return (
                          <div
                            key={rep.id}
                            className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-white">
                                {targetUser?.displayName ?? rep.targetUserId} •{" "}
                                <span className="font-normal text-amber-300">
                                  {REPORT_REASON_LABEL[rep.reason]}
                                </span>
                              </span>
                              <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-200">
                                {REPORT_STATUS_LABEL[rep.status]}
                              </span>
                            </div>
                            {rep.note && (
                              <p className="text-[11px] text-zinc-400">{rep.note}</p>
                            )}
                            {rep.status === "pending" && onResolveReport && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onResolveReport({
                                      reportId: rep.id,
                                      resolution: "warned",
                                      roomId: reportRoomId,
                                    })
                                  }
                                  className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25"
                                >
                                  Uyar
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onResolveReport({
                                      reportId: rep.id,
                                      resolution: "removed",
                                      roomId: reportRoomId,
                                    })
                                  }
                                  className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25"
                                >
                                  İçeriği Kaldır
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onResolveReport({
                                      reportId: rep.id,
                                      resolution: "dismissed",
                                      roomId: reportRoomId,
                                    })
                                  }
                                  className="rounded-lg border border-zinc-700 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
                                >
                                  Reddet
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      )}

      {followModalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setFollowModalMode(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121826] p-4 text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
              <h3 className="text-sm font-bold text-white">
                {followModalMode === "followers"
                  ? `Takipçiler (${modalFollowUserIds.length})`
                  : `Takip Edilenler (${modalFollowUserIds.length})`}
              </h3>
              <button
                type="button"
                onClick={() => setFollowModalMode(null)}
                className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/5 hover:text-white"
              >
                ✕
              </button>
            </div>

            {modalFollowUserIds.length === 0 ? (
              <p className="py-5 text-center text-xs text-slate-400">
                {followModalMode === "followers"
                  ? "Henüz takip eden kullanıcı görünmüyor."
                  : "Henüz takip edilen kullanıcı yok."}
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {modalFollowUserIds.map((userId) => {
                  const user = store.users[userId];
                  const isSelf = userId === store.currentUserId;
                  const following = isFollowingUser(store, userId);

                  return (
                    <div
                      key={userId}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-white/[0.06] bg-[#0e1320] px-3 py-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFollowModalMode(null);
                          onOpenUserProfile?.(userId);
                        }}
                        className="flex min-w-0 items-center gap-2.5 text-left"
                      >
                        <img
                          src={user?.avatarUrl || DEFAULT_AVATAR}
                          alt={user?.displayName ?? userId}
                          className="h-9 w-9 shrink-0 rounded-full border border-white/10 object-cover"
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_AVATAR;
                          }}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white hover:underline">
                            {user?.displayName ?? "Oyuncu"}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">
                            @{user?.handle ?? userId.slice(0, 8)}
                          </p>
                        </div>
                      </button>

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => onToggleFollow(userId)}
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                            following
                              ? "border border-sky-500/40 bg-sky-500/15 text-sky-300"
                              : "bg-[#6d4aff] text-white hover:bg-[#7b5cff]"
                          }`}
                        >
                          {following ? "Takip Ediliyor" : "Takip Et"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {likesModalPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setLikesModalPost(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121826] p-4 text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2">
              <h3 className="text-sm font-bold text-white">
                Beğenenler ({likesModalPost.likedByUserIds.length})
              </h3>
              <button
                type="button"
                onClick={() => setLikesModalPost(null)}
                className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/5 hover:text-white"
              >
                ✕
              </button>
            </div>
            {likesModalPost.likedByUserIds.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                Bu paylaşımı henüz beğenen yok.
              </p>
            ) : (
              <div className="max-h-60 space-y-1.5 overflow-y-auto">
                {likesModalPost.likedByUserIds.map((userId) => {
                  const user = store.users[userId];
                  return (
                    <div
                      key={userId}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e1320] px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-white">
                        {user?.displayName ?? "Oyuncu"}
                      </span>
                      <span className="text-slate-400">@{user?.handle ?? userId}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {isCreatePostOpen && me && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setIsCreatePostOpen(false)}
        >
          <form
            onSubmit={handleCreatePostSubmit}
            className="w-full max-w-md space-y-3 rounded-2xl border border-white/10 bg-[#121826] p-5 text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-base font-bold text-white">+ Paylaşım Yap</h3>
                <p className="text-[11px] text-slate-400">
                  Etkileşim aldıkça Keşfet akışında öne çıkar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatePostOpen(false)}
                className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
              >
                ✕
              </button>
            </div>

            <select
              value={postGameSlug}
              onChange={(e) => setPostGameSlug(e.target.value as GameSlug)}
              className="w-full rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-xs text-white outline-none focus:border-[#6d4aff]"
            >
              {GAME_OPTIONS.map((slug) => (
                <option key={slug} value={slug}>
                  {GAME_LABELS[slug]}
                </option>
              ))}
            </select>

            <textarea
              rows={3}
              value={postCaption}
              onChange={(e) => setPostCaption(e.target.value)}
              placeholder="Klip notu, maç özeti veya paylaşmak istediğin şey..."
              className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#6d4aff] focus:outline-none"
            />

            <input
              type="text"
              value={postMediaUrl}
              onChange={(e) => setPostMediaUrl(e.target.value)}
              placeholder="Görsel URL (opsiyonel, ör: /avatars/avatar-1.png)"
              className="w-full rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
            />

            {postError && <p className="text-xs text-red-400">{postError}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsCreatePostOpen(false)}
                className="rounded-xl border border-white/10 px-3.5 py-1.5 text-xs text-slate-300 hover:bg-white/5"
              >
                İptal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#6d4aff] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#7b5cff]"
              >
                Paylaş
              </button>
            </div>
          </form>
        </div>
      )}

      {isEditModalOpen && me && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setIsEditModalOpen(false)}
        >
          <form
            onSubmit={handleBioSave}
            className="w-full max-w-md space-y-3 rounded-2xl border border-white/10 bg-[#121826] p-5 text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-base font-bold text-white">Profili Düzenle</h3>
                <p className="text-[11px] text-slate-400">@{me.handle}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Biyografi (Moderasyonlu)
              </label>
              <textarea
                rows={3}
                value={bioDraft}
                onChange={(e) => {
                  setBioDraft(e.target.value);
                  setBioSaved(false);
                }}
                placeholder="Kısa biyografi yaz..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-xs text-white placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
              />
              {bioError && <p className="text-xs text-red-400">{bioError}</p>}
              {bioSaved && (
                <p className="text-xs text-emerald-400">Profil güncellendi.</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="rounded-xl border border-white/10 px-3.5 py-1.5 text-xs text-zinc-300 hover:bg-white/5"
              >
                İptal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#6d4aff] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#7b5cff]"
              >
                Kaydet
              </button>
            </div>
          </form>
        </div>
      )}

      {reportTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setReportTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121826] p-4 text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-white">İçeriği Şikayet Et</h3>
            <p className="mt-1 truncate text-[11px] text-slate-400">
              Hedef: {reportTarget.label}
            </p>

            <select
              value={reportReason}
              onChange={(e) =>
                setReportReason(e.target.value as ModerationReportReason)
              }
              className="mt-3 w-full rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-xs text-white outline-none focus:border-[#6d4aff]"
            >
              <option value="harassment">Taciz / Hakaret</option>
              <option value="profanity">Küfür</option>
              <option value="spam_link">Spam / Link</option>
              <option value="personal_data">Kişisel Veri / T.C. / Tel</option>
              <option value="underage_risk">Yaş / Güvenlik Riski</option>
              <option value="other">Diğer</option>
            </select>

            <textarea
              rows={2}
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              placeholder="Kısa not (opsiyonel)..."
              className="mt-2.5 w-full resize-none rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
            />

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/5"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={() => {
                  onReportContent?.({
                    targetUserId: reportTarget.targetUserId,
                    targetType: reportTarget.targetType,
                    targetId: reportTarget.targetId,
                    roomId: reportTarget.roomId,
                    reason: reportReason,
                    note: reportNote.trim() || undefined,
                  });
                  setReportTarget(null);
                }}
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Gönder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}