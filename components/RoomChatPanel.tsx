"use client";

import { useState } from "react";
import { GAME_LABELS } from "@/lib/mockSocial";
import { guardSocialText } from "@/lib/socialHelpers";
import type { LfgRoomSession, UserProfile } from "@/types/social";

interface RoomChatPanelProps {
  room: LfgRoomSession | null;
  currentUserId: string;
  users: Record<string, UserProfile>;
  onSendMessage: (roomId: string, body: string) => void;
  onToggleReady: (roomId: string) => void;
  onLeaveRoom: (roomId: string) => void;
}

const STATUS_DOT: Record<UserProfile["status"], string> = {
  online: "bg-emerald-400",
  "in-room": "bg-sky-400",
  away: "bg-amber-400",
  offline: "bg-zinc-500",
};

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

  if (!room) {
    return (
      <section className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4 text-sm text-zinc-400">
        Henüz aktif bir oda seçilmedi. Keşfet akışındaki bir ilandan odaya
        girerek takım arkadaşlarınla önce burada sohbet edebilirsin.
      </section>
    );
  }

  const myParticipant = room.participants.find(
    (p) => p.userId === currentUserId
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!room) return;

    const check = guardSocialText(draft, { maxLength: 280 });
    if (!check.ok) {
      setError(check.error ?? "Mesaj gönderilemedi.");
      return;
    }

    setError(null);
    onSendMessage(room.id, draft.trim());
    setDraft("");
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4 text-zinc-100">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
        <div>
          <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            {GAME_LABELS[room.gameSlug]} • {room.participants.length}/
            {room.maxPlayers} Kişi
          </span>
          <h3 className="text-sm font-semibold text-white">{room.title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {myParticipant && (
            <button
              type="button"
              onClick={() => onToggleReady(room.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                myParticipant.ready
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : "bg-zinc-800 text-zinc-200 border border-zinc-700 hover:bg-zinc-700"
              }`}
            >
              {myParticipant.ready ? "Hazırım ✓" : "Hazır Değil"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onLeaveRoom(room.id)}
            className="rounded-lg border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:border-red-500/40 hover:text-red-300"
          >
            Odadan Çık
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {room.participants.map((p) => {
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
        {room.messages.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Odada henüz mesaj yok. İlk selamı sen ver.
          </p>
        ) : (
          room.messages.map((msg) => {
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
            className="rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
          >
            Gönder
          </button>
        </div>
        {error && <p className="text-xs text-red-400">{error}</p>}
      </form>
    </section>
  );
}