import { supabase } from "./supabaseClient";

const GMAIL_REGEX = /^[a-z0-9._%+-]+@gmail\.com$/i;

export interface PublicProfileRow {
  id: string;
  handle: string;
  display_name: string;
  avatar_url?: string | null;
  bio?: string | null;
}

export function validateGmailAddress(email: string): string | null {
  const clean = email.trim().toLowerCase();
  if (!GMAIL_REGEX.test(clean)) {
    return "Kayıt ve giriş için geçerli bir @gmail.com adresi gir.";
  }
  return null;
}

export function validateStrongPassword(password: string): string | null {
  if (password.length < 8) {
    return "Şifre en az 8 karakter olmalıdır.";
  }
  if (!/[a-z]/.test(password)) {
    return "Şifre en az 1 küçük harf içermelidir.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Şifre en az 1 büyük harf içermelidir.";
  }
  if (!/[0-9]/.test(password)) {
    return "Şifre en az 1 rakam içermelidir.";
  }
  return null;
}

export async function signUpWithProfile(params: {
  email: string;
  password: string;
  handle: string;
  displayName: string;
}) {
  const normalizedEmail = params.email.trim().toLowerCase();
  const cleanHandle = params.handle.trim().toLowerCase();
  const cleanDisplayName = params.displayName.trim();

  const emailError = validateGmailAddress(normalizedEmail);
  if (emailError) {
    return { data: null, error: new Error(emailError) };
  }

  const passwordError = validateStrongPassword(params.password);
  if (passwordError) {
    return { data: null, error: new Error(passwordError) };
  }

  if (cleanHandle.length < 2 || cleanDisplayName.length < 2) {
    return {
      data: null,
      error: new Error("Kullanıcı adı ve görünen ad en az 2 karakter olmalıdır."),
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password: params.password,
    options: {
      data: {
        handle: cleanHandle,
        display_name: cleanDisplayName,
      },
    },
  });

  if (error) return { data: null, error };

  const user = data.user;
  if (user && data.session) {
    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        handle: cleanHandle,
        display_name: cleanDisplayName,
      },
      { onConflict: "id" }
    );

    if (profileError) {
      return { data, error: profileError };
    }
  }

  return { data, error: null };
}

export async function signInAndSyncProfile(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const emailError = validateGmailAddress(normalizedEmail);
  if (emailError) {
    return { data: null, error: new Error(emailError) };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) return { data: null, error };

  const user = data.user;
  if (user) {
    const metaHandle =
      typeof user.user_metadata?.handle === "string"
        ? user.user_metadata.handle.trim().toLowerCase()
        : user.email?.split("@")[0]?.toLowerCase() ?? "oyuncu";
    const metaDisplay =
      typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name.trim()
        : metaHandle;
    const metaAvatar =
      typeof user.user_metadata?.avatar_url === "string"
        ? user.user_metadata.avatar_url.trim()
        : undefined;

    const payload: Record<string, string> = {
      id: user.id,
      handle: metaHandle,
      display_name: metaDisplay,
    };
    if (metaAvatar) payload.avatar_url = metaAvatar;

    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(payload, { onConflict: "id" });

    if (profileError) {
      return { data, error: profileError };
    }
  }

  return { data, error: null };
}

export async function fetchProfilesDirectory(limit = 50): Promise<PublicProfileRow[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, handle, display_name")
    .limit(limit);

  if (error || !Array.isArray(data)) return [];
  return data as PublicProfileRow[];
}

export async function requestPasswordReset(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const emailError = validateGmailAddress(normalizedEmail);
  if (emailError) {
    return { data: null, error: new Error(emailError) };
  }

  const redirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/sifre-yenile`
      : "https://realnightduo.com/sifre-yenile";

  const { data, error } = await supabase.auth.resetPasswordForEmail(
    normalizedEmail,
    { redirectTo }
  );

  if (error) return { data: null, error };
  return { data, error: null };
}

export async function updateUserPassword(newPassword: string) {
  const passwordError = validateStrongPassword(newPassword);
  if (passwordError) {
    return { data: null, error: new Error(passwordError) };
  }

  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) return { data: null, error };
  return { data, error: null };
}

export async function signOutUser() {
  return supabase.auth.signOut();
}