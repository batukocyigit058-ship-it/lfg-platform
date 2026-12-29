"use client";

import { useEffect, useState } from "react";
import { GAME_LABELS } from "@/lib/mockSocial";
import { guardSocialText } from "@/lib/socialHelpers";
import { supabase } from "@/lib/supabaseClient";
import {
  requestPasswordReset,
  signInAndSyncProfile,
  signUpWithProfile,
  validateGmailAddress,
  validateStrongPassword,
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
  onSignOut?: () => void | Promise<void>;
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

const MOCK_USER_IDS = new Set([
  "u_me",
  "u_deniz",
  "u_ece",
  "u_mert",
  "u_arda",
]);

export function AuthModal({
  isOpen,
  onClose,
  users,
  onRegister,
  onSwitchUser,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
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
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode("login");
      setError(null);
      setInfoMessage(null);
    }
  }, [isOpen]);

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
    setInfoMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    const emailErr = validateGmailAddress(cleanEmail);
    if (emailErr) {
      setError(emailErr);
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

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    const emailErr = validateGmailAddress(cleanEmail);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    setSubmitting(true);
    const { error: resetError } = await requestPasswordReset(cleanEmail);
    setSubmitting(false);

    if (resetError) {
      setError(resetError.message || "Şifre sıfırlama bağlantısı gönderilemedi.");
      return;
    }

    setInfoMessage(
      `${cleanEmail} adresine şifre sıfırlama bağlantısı gönderildi. Gelen kutunu (ve Spam klasörünü) kontrol et.`
    );
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();
    const cleanHandle = handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");

    const emailErr = validateGmailAddress(cleanEmail);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    const passwordErr = validateStrongPassword(password);
    if (passwordErr) {
      setError(passwordErr);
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

    const isHandleTaken = Object.entries(users).some(
      ([id, u]) => !MOCK_USER_IDS.has(id) && u.handle.toLowerCase() === cleanHandle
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

    if (authError) {
      setSubmitting(false);
      setError(authError.message || "Supabase kayıt işlemi başarısız oldu.");
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    setSubmitting(false);

    onRegister({
      displayName: cleanName,
      handle: cleanHandle,
      city: city.trim() || undefined,
      bio: bio.trim() || undefined,
      favoriteGames,
    });

    if (sessionData.session?.user?.id) {
      onSwitchUser(sessionData.session.user.id);
    }

    setEmail("");
    setPassword("");
    setDisplayName("");
    setHandle("");
    setCity("");
    setBio("");
    onClose();
  }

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
                setInfoMessage(null);
                setMode("login");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === "login" || mode === "forgot"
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
                setInfoMessage(null);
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
              @gmail.com hesabınla giriş yap; profil bilgilerin otomatik senkronize edilir.
            </p>

            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="E-posta (ör: oyuncu@gmail.com)"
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

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfoMessage(null);
                  setMode("forgot");
                }}
                className="text-xs font-medium text-[#a78bfa] hover:text-white hover:underline"
              >
                Şifremi Unuttum
              </button>
            </div>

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
        ) : mode === "forgot" ? (
          <form onSubmit={handleForgotSubmit} className="space-y-3">
            <p className="text-[11px] text-slate-400">
              Kayıtlı @gmail.com adresini yaz; şifre sıfırlama bağlantısı gönderelim.
            </p>

            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
                if (infoMessage) setInfoMessage(null);
              }}
              placeholder="E-posta (ör: oyuncu@gmail.com)"
              className="w-full rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
            />

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {infoMessage}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfoMessage(null);
                  setMode("login");
                }}
                className="rounded-lg border border-white/10 px-3.5 py-2 text-xs text-slate-300 hover:bg-white/5"
              >
                ← Girişe Dön
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#6d4aff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7b5cff] disabled:opacity-50"
              >
                {submitting ? "Gönderiliyor..." : "Sıfırlama Bağlantısı Gönder"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3">
            <p className="text-[11px] text-slate-400">
              Para/ödeme yoktur. Yalnızca @gmail.com kabul edilir; şifre en az 8 karakter, büyük/küçük harf ve rakam içermelidir.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="E-posta (ör: oyuncu@gmail.com)"
                className="rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Şifre (min 8, Aa1)"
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
                placeholder="Görünen ad"
                className="rounded-lg border border-white/10 bg-[#0c101a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-[#6d4aff]"
              />
              <input
                type="text"
                value={handle}
                onChange={(e) => {
                  setHandle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Kullanıcı adı (ör: oyuncu_tr)"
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
        )}
      </div>
    </div>
  );
}