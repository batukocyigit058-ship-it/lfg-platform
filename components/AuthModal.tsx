"use client";

import { useState } from "react";
import { GAME_LABELS } from "@/lib/mockSocial";
import { guardSocialText } from "@/lib/socialHelpers";
import {
  signInAndSyncProfile,
  signOutUser,
  signUpWithProfile,
} from "@/lib/authService";
import type { GameSlug, UserProfile } from "@/types/social";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string;
  users: Record<string, UserProfile>;
  onRegister: (payload: {
    displayName: string;
    handle: string;
    city?: string;
    bio?: string;
    favoriteGames: GameSlug[];
  }) => void;
  onSwitchUser: (userId: string) => void;
}

const ALL_GAMES: GameSlug[] = [
  "valorant",
  "cs2",
  "lol",
  "pubg",
  "fifa",
  "metin2",
  "minecraft",
  "roblox",
];

export function AuthModal({
  isOpen,
  onClose,
  currentUserId,
  users,
  onRegister,
  onSwitchUser,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register" | "switch">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [favoriteGames, setFavoriteGames] = useState<GameSlug[]>(["valorant"]);
  const [acceptedRules, setAcceptedRules] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  function toggleGame(slug: GameSlug) {
    setFavoriteGames((prev) =>
      prev.includes(slug)
        ? prev.length > 1
          ? prev.filter((g) => g !== slug)
          : prev
        : [...prev, slug]
    );
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Geçerli bir e-posta adresi gir.");
      return;
    }
    if (!password) {
      setError("Şifre boş olamaz.");
      return;
    }

    setSubmitting(true);
    const { data, error: authError } = await signInAndSyncProfile(
      cleanEmail,
      password
    );
    setSubmitting(false);

    if (authError) {
      setError(authError.message || "Giriş başarısız oldu.");
      return;
    }

    const authUser = data?.user;
    if (authUser) {
      const metaHandle =
        typeof authUser.user_metadata?.handle === "string"
          ? authUser.user_metadata.handle
          : authUser.email?.split("@")[0] ?? "oyuncu";
      const metaDisplay =
        typeof authUser.user_metadata?.display_name === "string"
          ? authUser.user_metadata.display_name
          : metaHandle;

      if (!users[authUser.id]) {
        onRegister({
          displayName: metaDisplay,
          handle: metaHandle.toLowerCase(),
          favoriteGames: ["valorant"],
        });
      }
      onSwitchUser(authUser.id);
    }

    setEmail("");
    setPassword("");
    onClose();
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();
    const cleanHandle = handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Geçerli bir e-posta adresi gir.");
      return;
    }
    if (password.length < 6) {
      setError("Şifre en az 6 karakter olmalı.");
      return;
    }
    if (cleanName.length < 2) {
      setError("Görünen ad en az 2 karakter olmalı.");
      return;
    }
    if (cleanHandle.length < 2) {
      setError("Kullanıcı adı en az 2 karakter olmalı (sadece harf, rakam ve _).");
      return;
    }

    const isHandleTaken = Object.values(users).some(
      (u) => u.handle.toLowerCase() === cleanHandle
    );
    if (isHandleTaken) {
      setError(`@${cleanHandle} kullanıcı adı zaten kullanımda.`);
      return;
    }

    if (!acceptedRules) {
      setError("Kayıt olmak için topluluk kurallarını onaylamalısın.");
      return;
    }

    const nameGuard = guardSocialText(cleanName, { maxLength: 40 });
    if (!nameGuard.ok) {
      setError(nameGuard.error ?? "Görünen ad kurallara uymuyor.");
      return;
    }

    const handleGuard = guardSocialText(cleanHandle, { maxLength: 24 });
    if (!handleGuard.ok) {
      setError(handleGuard.error ?? "Kullanıcı adı kurallara uymuyor.");
      return;
    }

    const bioGuard = guardSocialText(bio, { maxLength: 240, allowEmpty: true });
    if (!bioGuard.ok) {
      setError(bioGuard.error ?? "Biyografi kurallara uymuyor.");
      return;
    }

    setSubmitting(true);
    const { error: authError } = await signUpWithProfile({
      email: cleanEmail,
      password,
      handle: cleanHandle,
      displayName: cleanName,
    });
    setSubmitting(false);

    if (authError) {
      setError(authError.message || "Supabase kayıt işlemi başarısız oldu.");
      return;
    }

    onRegister({
      displayName: cleanName,
      handle: cleanHandle,
      city: city.trim() || undefined,
      bio: bio.trim() || undefined,
      favoriteGames,
    });

    setEmail("");
    setPassword("");
    setDisplayName("");
    setHandle("");
    setCity("");
    setBio("");
    onClose();
  }

  const defaultUser = users["u_me"];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#121826] p-5 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("login");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === "login"
                  ? "bg-[#6d4aff] text-white"
                  : "bg-white/[0.04] text-slate-300 hover:text-white"
              }`}
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("register");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === "register"
                  ? "bg-[#6d4aff] text-white"
                  : "bg-white/[0.04] text-slate-300 hover:text-white"
              }`}
            >
              Kayıt Ol
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("switch");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === "switch"
                  ? "bg-[#6d4aff] text-white"
                  : "bg-white/[0.04] text-slate-300 hover:text-white"
              }`}
            >
              Hesap Değiştir
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
          >
            ✕
          </button>
        </div>

        {mode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-3">
            <p className="text-[11px] text-slate-400">
              Supabase hesabınla giriş yap; profil bilgilerin otomatik senkronize edilir.
            </p>

            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="E-posta (ör: oyuncu@mail.com)"
              className="w-full rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Şifre"
              className="w-full rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
            />

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#6d4aff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7b5cff] disabled:opacity-50"
              >
                {submitting ? "Giriş yapılıyor..." : "Giriş Yap"}
              </button>
            </div>
          </form>
        ) : mode === "register" ? (
          <form onSubmit={handleRegisterSubmit} className="space-y-3">
            <p className="text-[11px] text-slate-400">
              Para/ödeme yoktur. Hesabın Supabase Auth ile açılır ve profilin moderasyon kontrolünden geçer.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="E-posta (ör: oyuncu@mail.com)"
                className="rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Şifre (en az 6 karakter)"
                className="rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Görünen ad (ör: Kerem)"
                className="rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
              />
              <input
                type="text"
                value={handle}
                onChange={(e) => {
                  setHandle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Kullanıcı adı (ör: kerem_tr)"
                className="rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
              />
            </div>

            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Şehir (opsiyonel, ör: Tekirdağ)"
              className="w-full rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
            />

            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                Favori Oyunlar
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_GAMES.map((slug) => {
                  const active = favoriteGames.includes(slug);
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => toggleGame(slug)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? "bg-[#6d4aff] text-white"
                          : "border border-white/10 bg-[#0c101a] text-slate-300 hover:border-white/25"
                      }`}
                    >
                      {GAME_LABELS[slug]}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Kısa biyografi (link, telefon ve T.C. engelli)..."
              className="w-full resize-none rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
            />

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={acceptedRules}
                onChange={(e) => setAcceptedRules(e.target.checked)}
                className="accent-[#6d4aff]"
              />
              Topluluk kurallarını kabul ediyorum.
            </label>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#6d4aff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7b5cff] disabled:opacity-50"
              >
                {submitting ? "Kaydediliyor..." : "Hesap Oluştur"}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-2">
            {Object.values(users).map((u) => {
              const isCurrent = u.id === currentUserId;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    onSwitchUser(u.id);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    isCurrent
                      ? "border-[#6d4aff] bg-[#6d4aff]/15 text-white"
                      : "border-white/10 bg-[#0c101a] text-slate-200 hover:border-white/25"
                  }`}
                >
                  <div>
                    <p className="font-semibold">{u.displayName}</p>
                    <p className="text-[11px] text-slate-400">@{u.handle}</p>
                  </div>
                  <span className="text-[11px] font-medium">
                    {isCurrent ? "Aktif" : "Geçiş Yap"}
                  </span>
                </button>
              );
            })}

            {currentUserId !== "u_me" && defaultUser && (
              <button
                type="button"
                onClick={async () => {
                  await signOutUser();
                  onSwitchUser("u_me");
                  onClose();
                }}
                className="mt-2 w-full rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                Oturumu Kapat (@{defaultUser.handle} hesabına dön)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}