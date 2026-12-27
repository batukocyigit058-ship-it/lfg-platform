"use client";

import { useEffect, useState } from "react";
import { RoomChatPanel } from "@/components/RoomChatPanel";
import { GAME_LABELS } from "@/lib/mockSocial";
import {
  getFriendshipState,
  guardSocialText,
  isFollowingUser,
} from "@/lib/socialHelpers";
import type {
  GameSlug,
  MainTab,
  ModerationReportReason,
  ModerationReportStatus,
  SocialStoreSnapshot,
  UserProfile,
} from "@/types/social";

interface SocialHubSectionProps {
  store: SocialStoreSnapshot;
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  selectedGame: GameSlug | "all";
  onSendFriendRequest: (toUserId: string, note: string, gameSlug: GameSlug) => void;
  onRespondFriendRequest: (requestId: string, action: "accepted" | "declined") => void;
  onToggleFollow: (targetUserId: string) => void;
  onToggleBlock: (targetUserId: string) => void;
  onUpdateBio: (bio: string) => void;
  onSelectRoom: (roomId: string) => void;
  onSendRoomMessage: (roomId: string, body: string) => void;
  onToggleRoomReady: (roomId: string) => void;
  onLeaveRoom: (roomId: string) => void;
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

export function SocialHubSection({
  store,
  activeTab,
  onChangeTab,
  selectedGame,
  onSendFriendRequest,
  onRespondFriendRequest,
  onToggleFollow,
  onToggleBlock,
  onUpdateBio,
  onSelectRoom,
  onSendRoomMessage,
  onToggleRoomReady,
  onLeaveRoom,
  onReportContent,
  onResolveReport,
}: SocialHubSectionProps) {
  const me = store.currentUserId ? store.users[store.currentUserId] : undefined;
  const otherUsers = Object.values(store.users).filter(
    (u) => u.id !== store.currentUserId && !store.blockedUserIds.includes(u.id)
  );

  const [requestNotes, setRequestNotes] = useState<Record<string, string>>({});
  const [requestErrors, setRequestErrors] = useState<Record<string, string>>({});
  const [bioDraft, setBioDraft] = useState(me?.bio ?? "");
  const [bioError, setBioError] = useState<string | null>(null);
  const [bioSaved, setBioSaved] = useState(false);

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

  const activeRoom = store.activeRoomId
    ? store.rooms[store.activeRoomId] ?? null
    : null;

  const friendUsers = store.friendIds
    .map((id) => store.users[id])
    .filter((u): u is UserProfile => Boolean(u));

  const roomsList = Object.values(store.rooms);
  const reports = store.reports ?? [];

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
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      {/* Orta Alan: Sekme Görünümleri */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-2">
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

          <span className="px-2 text-[11px] text-zinc-400">
            Oyun filtresi:{" "}
            <strong className="text-zinc-200">
              {selectedGame === "all" ? "Tümü" : GAME_LABELS[selectedGame]}
            </strong>
          </span>
        </div>

        {activeTab === "kesfet" && (
          <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Aktif Oyuncular &amp; Hızlı Bağlantı
              </h2>
              <span className="text-xs text-zinc-400">
                Önce odaya gir, uyum tutarsa ekle
              </span>
            </div>

            {otherUsers.length === 0 ? (
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-6 text-center text-xs text-zinc-400">
                Şu an keşfedilecek başka oyuncu kaydı bulunmuyor.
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
                            {user.avatarUrl ? (
                              <img
                                src={user.avatarUrl}
                                alt={user.displayName}
                                className="h-10 w-10 rounded-xl border border-zinc-700 object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-xs font-bold text-zinc-200">
                                {user.displayName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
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

                        <div className="flex flex-wrap gap-1">
                          {user.favoriteGames.map((g) => (
                            <span
                              key={g}
                              className="rounded-full border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[10px] text-zinc-300"
                            >
                              {GAME_LABELS[g]}
                              {user.primaryRankByGame[g]
                                ? ` • ${user.primaryRankByGame[g]}`
                                : ""}
                            </span>
                          ))}
                        </div>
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
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "profil" && (
          <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            {!me ? (
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-6 text-center text-xs text-zinc-400">
                Profil bilgilerini görüntülemek ve düzenlemek için giriş yapmalısın.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                  <div className="flex items-center gap-3">
                    {me.avatarUrl ? (
                      <img
                        src={me.avatarUrl}
                        alt={me.displayName}
                        className="h-14 w-14 rounded-2xl border border-zinc-700 object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-800 text-sm font-bold text-zinc-200">
                        {me.displayName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h2 className="text-base font-semibold text-white">
                        {me.displayName}{" "}
                        <span className="text-xs font-normal text-zinc-400">
                          @{me.handle}
                        </span>
                      </h2>
                      <p className="text-xs text-zinc-400">
                        {me.city ?? "Türkiye"} • Güven Skoru %{me.trustScore}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3 text-center text-xs">
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2">
                      <p className="font-semibold text-white">
                        {store.friendIds.length}
                      </p>
                      <p className="text-[11px] text-zinc-400">Arkadaş</p>
                    </div>
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2">
                      <p className="font-semibold text-white">
                        {store.followerIds.length}
                      </p>
                      <p className="text-[11px] text-zinc-400">Takipçi</p>
                    </div>
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2">
                      <p className="font-semibold text-white">
                        {store.followingIds.length}
                      </p>
                      <p className="text-[11px] text-zinc-400">Takip</p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleBioSave} className="space-y-2">
                  <label className="block text-xs font-medium text-zinc-300">
                    Profil Biyografisi (Moderasyonlu)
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
                    <p className="text-xs text-emerald-400">Biyografi güncellendi.</p>
                  )}
                  <button
                    type="submit"
                    className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
                  >
                    Kaydet
                  </button>
                </form>

                {/* 5651 / KVKK Rapor & Uyar-Kaldır Kayıtları */}
                <div className="space-y-2.5 border-t border-zinc-800 pt-4">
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
                                      roomId: activeRoom?.id,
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
                                      roomId: activeRoom?.id,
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
                                      roomId: activeRoom?.id,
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
                </div>
              </>
            )}
          </section>
        )}
      </div>

      {/* Sağ Panel: Aktif Oda Sohbeti + Hızlı Arkadaş Durumu */}
      <aside className="space-y-4">
        <RoomChatPanel
          room={activeRoom}
          currentUserId={store.currentUserId}
          users={store.users}
          onSendMessage={onSendRoomMessage}
          onToggleReady={onToggleRoomReady}
          onLeaveRoom={onLeaveRoom}
        />

        <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Odalar
            </h3>
            <span className="text-[11px] text-zinc-500">
              {roomsList.length} aktif
            </span>
          </div>
          {roomsList.length === 0 ? (
            <p className="text-xs text-zinc-500">Şu an aktif oda yok.</p>
          ) : (
            <div className="space-y-1.5">
              {roomsList.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectRoom(r.id)}
                  className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition ${
                    r.id === store.activeRoomId
                      ? "border-zinc-600 bg-zinc-800 text-white"
                      : "border-zinc-800/80 bg-zinc-900/60 text-zinc-300 hover:bg-zinc-900"
                  }`}
                >
                  <p className="font-medium">{r.title}</p>
                  <p className="text-[10px] text-zinc-400">
                    {GAME_LABELS[r.gameSlug]} • {r.participants.length}/
                    {r.maxPlayers}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Arkadaşlar ({friendUsers.length})
            </h3>
            <button
              type="button"
              onClick={() => onChangeTab("sosyal")}
              className="text-[11px] text-sky-400 hover:underline"
            >
              Tümü
            </button>
          </div>
          {friendUsers.length === 0 ? (
            <p className="text-xs text-zinc-500">Henüz arkadaşın yok.</p>
          ) : (
            <div className="space-y-1.5">
              {friendUsers.slice(0, 4).map((friend) => (
                <div
                  key={friend.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-900 bg-zinc-900/60 px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 text-zinc-200">
                    <span
                      className={`h-2 w-2 rounded-full ${STATUS_DOT[friend.status]}`}
                    />
                    {friend.displayName}
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {STATUS_LABEL[friend.status]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Şikayet Et Modalı */}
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