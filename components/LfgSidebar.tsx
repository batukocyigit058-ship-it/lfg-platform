"use client";

import React, { useState } from "react";

export type SidebarGameItem = {
  id: string;
  name: string;
  activeCount: number;
  favorite?: boolean;
  logo?: string;
  badge: string;
  accent: string;
  isChat?: boolean;
};

type LfgSidebarProps = {
  games: SidebarGameItem[];
  selectedGame: string;
  onSelectGame: (id: string) => void;
  favoriteGameIds: string[];
  onToggleFavorite: (id: string) => void;
  allGamesOpen: boolean;
  onToggleAllGames: () => void;
  ledEnabled: boolean;
  ledColor: string;
  onToggleLed: () => void;
  onOpenSettings?: () => void;
};

function SidebarGameIcon({ game }: { game: SidebarGameItem }) {
  const [failed, setFailed] = useState(false);

  if (game.isChat) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#1a2232] text-slate-300">
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path
            d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.8A8 8 0 1 1 21 12z"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 text-xs font-black text-white shadow-inner"
      style={{ backgroundColor: `${game.accent}2e` }}
    >
      {game.logo && !failed ? (
        <img
          src={game.logo}
          alt={`${game.name} logosu`}
          onError={() => setFailed(true)}
          className="h-full w-full object-contain p-0.5"
        />
      ) : (
        game.badge
      )}
    </div>
  );
}

export function LfgSidebar({
  games,
  selectedGame,
  onSelectGame,
  favoriteGameIds,
  onToggleFavorite,
  allGamesOpen,
  onToggleAllGames,
  ledEnabled,
  ledColor,
  onToggleLed,
  onOpenSettings,
}: LfgSidebarProps) {
  const favoriteSet = new Set(favoriteGameIds);
  const favorites = games.filter((g) => !g.isChat && favoriteSet.has(g.id));
  const allGames = games.filter((g) => !g.isChat);
  const chatRooms = games.filter((g) => g.isChat);

  const renderRow = (game: SidebarGameItem, section: "fav" | "all" | "chat") => {
    const isActive = selectedGame === game.id;
    const isFav = favoriteSet.has(game.id);

    return (
      <div
        key={`${section}-${game.id}`}
        className={`group flex w-full items-center gap-2 rounded-2xl px-2 py-1.5 transition ${
          isActive
            ? "border border-white/15 bg-[#1d2738] text-white shadow-[0_6px_20px_rgba(0,0,0,0.35)]"
            : "border border-transparent text-slate-200 hover:bg-white/[0.04]"
        }`}
        style={
          isActive && ledEnabled
            ? { boxShadow: `inset 3px 0 0 ${ledColor}` }
            : undefined
        }
      >
        <button
          type="button"
          onClick={() => onSelectGame(game.id)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <SidebarGameIcon game={game} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold leading-snug text-white">
              {game.name}
            </span>
            {!game.isChat && (
              <span className="block text-xs text-slate-400">
                {game.activeCount} Aktif İlan
              </span>
            )}
          </span>
        </button>

        {!game.isChat && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(game.id);
            }}
            title={isFav ? "Favorilerden çıkar" : "Favorilere ekle"}
            aria-label={isFav ? `${game.name} favorilerden çıkar` : `${game.name} favorilere ekle`}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm transition ${
              isFav
                ? "text-amber-400 hover:bg-amber-400/10"
                : "text-slate-500 opacity-70 hover:bg-white/5 hover:text-amber-300 group-hover:opacity-100"
            }`}
          >
            {isFav ? "★" : "☆"}
          </button>
        )}
      </div>
    );
  };

  return (
    <aside className="flex h-screen w-[290px] shrink-0 flex-col border-r border-white/[0.06] bg-[#0d131d] select-none">
      <div className="flex h-[68px] items-center gap-3 border-b border-white/[0.06] px-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#6366f1]/45 bg-[#121A33] shadow-[0_0_16px_rgba(99,102,241,0.3)]">
          <img
            src="/rnd-logo.png"
            alt="RND RealNightDuo logosu"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex flex-col leading-none">
          <span className="bg-gradient-to-r from-[#58b4ff] via-[#8b7bff] to-[#6366f1] bg-clip-text text-[22px] font-extrabold tracking-tight text-transparent">
            RND
          </span>
          <span className="mt-0.5 text-[10px] font-medium tracking-[0.08em] text-slate-400">
            RealNightDuo
          </span>
        </div>
      </div>

      <div className="border-b border-white/[0.06] px-5 py-3.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          OYUNLAR &amp; ODALAR
        </h2>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <div>
          <div className="mb-2 flex items-center justify-between px-2 text-[12px] font-semibold uppercase tracking-wider text-slate-300">
            <span className="flex items-center gap-2">
              <span className="text-amber-400">★</span>
              <span>FAVORİLER</span>
            </span>
            <span className="text-[11px] text-slate-500">{favorites.length}</span>
          </div>

          {favorites.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-3 py-2.5 text-xs text-slate-400">
              Henüz favori yok. Oyunların yanındaki ☆ simgesine basarak ekleyebilirsin.
            </div>
          ) : (
            <div className="space-y-1.5">{favorites.map((g) => renderRow(g, "fav"))}</div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={onToggleAllGames}
            aria-expanded={allGamesOpen}
            className="mb-2 flex w-full items-center justify-between rounded-lg px-2 py-1 text-[12px] font-semibold uppercase tracking-wider text-slate-300 transition hover:bg-white/[0.04] hover:text-white"
          >
            <span className="flex items-center gap-2">
              <svg className="h-3.5 w-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="6" width="20" height="12" rx="4" />
                <path d="M6 12h4M8 10v4" strokeLinecap="round" />
              </svg>
              <span>TÜM OYUNLAR</span>
            </span>

            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span>{allGames.length}</span>
              <span
                className={`inline-block transition-transform duration-200 ${
                  allGamesOpen ? "rotate-180" : "rotate-0"
                }`}
              >
                ▾
              </span>
            </span>
          </button>

          {allGamesOpen && (
            <div className="space-y-1.5">{allGames.map((g) => renderRow(g, "all"))}</div>
          )}
        </div>

        {chatRooms.length > 0 && (
          <div className="border-t border-white/[0.06] pt-3">
            {chatRooms.map((g) => renderRow(g, "chat"))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#0b1019] px-5 py-4">
        <button
          type="button"
          onClick={onOpenSettings ?? onToggleLed}
          className="flex items-center gap-2.5 text-sm font-medium text-slate-200 hover:text-white"
        >
          <svg className="h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>Arayüz Ayarları</span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={ledEnabled}
          aria-label="Arayüz Ayarları LED toggle"
          onClick={onToggleLed}
          className={`relative h-6 w-11 rounded-full transition ${
            ledEnabled ? "bg-[#1ad1c5]" : "bg-slate-600"
          }`}
        >
          <span
            className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition ${
              ledEnabled ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>
    </aside>
  );
}