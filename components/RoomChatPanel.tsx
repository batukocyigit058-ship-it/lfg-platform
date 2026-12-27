"use client";

import { useEffect, useState } from "react";
import { GAME_LABELS } from "@/lib/mockSocial";
import { guardSocialText } from "@/lib/socialHelpers";
import { supabase } from "@/lib/supabaseClient";
import type { LfgRoomSession, UserProfile } from "@/types/social";

interface RoomChatPanelProps {
  room: LfgRoomSession | null;
  currentUserId: string;
  users: Record<string, UserProfile>;
  onSendMessage: (roomId: string, body: string) => void;
  onToggleReady: (roomId: string) => void;
  onLeaveRoom: (roomId: string) => void;
}

interface RoomMessage {
  id: string;
  roomId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

interface DbRoomMessageRow {
  id: string;
  room_id: string;
  game_slug: string | null;
  sender_id: string;
  body: string;
  is_removed: boolean | null;
  created_at: string;
}

const STATUS_DOT: Record<UserProfile["status"], string> = {
  online: "bg-emerald-400",
  "in-room": "bg-sky-400",
  away: "bg-amber-400",
  offline: "bg-zinc-500",
};

function mapRowToMessage(row: DbRoomMessageRow): RoomMessage {
  return {
    id: row.id,
    roomId: row.room_id,
    senderId: row.sender_id,
    body: row.body,
    createdAt: row.created_at,
  };
}

export function RoomChatPanel({
  room,
  currentUserId,
  users,
  onSendMessage,
  onToggleReady,
  onLeaveRoom,
}: RoomChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [liveMessages, setLiveMessages] = useState<RoomMessage[]>([]);
  const [sending, setSending] = useState(false);

  const roomId = room?.id ?? null;
  const roomMessages = (room?.messages ?? []) as RoomMessage[];

  useEffect(() => {
    if (!roomId) {
      setLiveMessages([]);
      return;
    }

    let cancelled = false;
    setLiveMessages(roomMessages);

    async function loadMessages(activeRoomId: string) {
      const { data, error: fetchError } = await supabase
        .from("room_messages")
        .select("id, room_id, game_slug, sender_id, body, is_removed, created_at")
        .eq("room_id", activeRoomId)
        .eq("is_removed", false)
        .order("created_at", { ascending: true })
        .limit(100);

      if (cancelled || fetchError || !Array.isArray(data)) return;

      setLiveMessages(
        data.map((row) => mapRowToMessage(row as DbRoomMessageRow))
      );
    }

    void loadMessages(roomId);

    const channel = supabase
      .channel(`room_messages:${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "room_messages",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const row = payload.new as DbRoomMessageRow | undefined;
          if (!row || row.is_removed) return;
          const mapped = mapRowToMessage(row);
          setLiveMessages((prev) =>
            prev.some((m) => m.id === mapped.id) ? prev : [...prev, mapped]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "room_messages",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const oldRow = payload.old as { id?: string } | undefined;
          if (!oldRow?.id) return;
          setLiveMessages((prev) => prev.filter((m) => m.id !== oldRow.id));
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [roomId, roomMessages]);

  if (!room) {
    return (
      <section className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4 text-sm text-zinc-400">
        Henüz aktif bir oda seçilmedi. Keşfet akışındaki bir ilandan odaya
        girerek takım arkadaşlarınla önce burada sohbet edebilirsin.
      </section>
    );
  }

  const activeRoom = room;
  const myParticipant = activeRoom.participants.find(
    (p) => p.userId === currentUserId
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;

    const check = guardSocialText(draft, { maxLength: 280 });
    if (!check.ok) {
      setError(check.error ?? "Mesaj gönderilemedi.");
      return;
    }

    const cleanBody = draft.trim();
    setError(null);
    setSending(true);

    const { data: sessionData } = await supabase.auth.getSession();
    const authUserId = sessionData.session?.user?.id;

    if (!authUserId) {
      onSendMessage(activeRoom.id, cleanBody);
      setDraft("");
      setSending(false);
      return;
    }

    const { data, error: insertError } = await supabase
      .from("room_messages")
      .insert({
        room_id: activeRoom.id,
        game_slug: activeRoom.gameSlug,
        sender_id: authUserId,
        body: cleanBody,
        is_removed: false,
      })
      .select("id, room_id, game_slug, sender_id, body, is_removed, created_at")
      .single();

    setSending(false);

    if (insertError) {
      setError(insertError.message || "Mesaj veritabanına kaydedilemedi.");
      return;
    }

    if (data) {
      const mapped = mapRowToMessage(data as DbRoomMessageRow);
      setLiveMessages((prev) =>
        prev.some((m) => m.id === mapped.id) ? prev : [...prev, mapped]
      );
    }

    setDraft("");
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4 text-zinc-100">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
        <div>
          <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            {GAME_LABELS[activeRoom.gameSlug]} • {activeRoom.participants.length}/
            {activeRoom.maxPlayers} Kişi
          </span>
          <h3 className="text-sm font-semibold text-white">{activeRoom.title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {myParticipant && (
            <button
              type="button"
              onClick={() => onToggleReady(activeRoom.id)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                myParticipant.ready
                  ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                  : "border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
              }`}
            >
              {myParticipant.ready ? "Hazırım ✓" : "Hazır Değil"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onLeaveRoom(activeRoom.id)}
            className="rounded-lg border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:border-red-500/40 hover:text-red-300"
          >
            Odadan Çık
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {activeRoom.participants.map((p) => {
          const user = users[p.userId];
          if (!user) return null;
          return (
            <span
              key={p.userId}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs"
            >
              <span
                className={`h-2 w-2 rounded-full ${STATUS_DOT[user.status]}`}
              />
              <span>{user.displayName}</span>
              {p.role === "host" && (
                <span className="text-[10px] text-amber-400">Kurucu</span>
              )}
              {p.ready && (
                <span className="text-[10px] text-emerald-400">Hazır</span>
              )}
            </span>
          );
        })}
      </div>

      <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-zinc-900 bg-black/40 p-3">
        {liveMessages.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Odada henüz mesaj yok. İlk selamı sen ver.
          </p>
        ) : (
          liveMessages.map((msg) => {
            const sender = users[msg.senderId];
            const isMine = msg.senderId === currentUserId;
            return (
              <div
                key={msg.id}
                className={`rounded-xl px-3 py-2 text-xs ${
                  isMine
                    ? "ml-6 bg-zinc-800 text-zinc-100"
                    : "mr-6 border border-zinc-800/80 bg-zinc-900/90 text-zinc-200"
                }`}
              >
                <div className="mb-0.5 flex items-center justify-between gap-2 text-[10px] text-zinc-400">
                  <span className="font-medium text-zinc-300">
                    {sender?.displayName ?? msg.senderId}
                  </span>
                  <span>
                    {new Date(msg.createdAt).toLocaleTimeString("tr-TR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="leading-relaxed">{msg.body}</p>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-1.5">
        <div className="flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Odaya mesaj yaz (link, telefon ve T.C. engelli)..."
            className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
          >
            {sending ? "Gönderiliyor..." : "Gönder"}
          </button>
        </div>
        {error && <p className="text-xs text-red-400">{error}</p>}
      </form>
    </section>
  );
}