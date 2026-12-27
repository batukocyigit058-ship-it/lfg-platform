import { supabase } from "./supabaseClient";

export async function signUpWithProfile(params: {
  email: string;
  password: string;
  handle: string;
  displayName: string;
}) {
  const { email, password, handle, displayName } = params;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        handle,
        display_name: displayName,
      },
    },
  });

  if (error) return { data: null, error };

  const user = data.user;
  if (user) {
    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        handle: handle.trim().toLowerCase(),
        display_name: displayName.trim(),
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
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) return { data: null, error };

  const user = data.user;
  if (user) {
    const metaHandle =
      typeof user.user_metadata?.handle === "string"
        ? user.user_metadata.handle
        : user.email?.split("@")[0] ?? "oyuncu";
    const metaDisplay =
      typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : metaHandle;

    await supabase.from("profiles").upsert(
      {
        id: user.id,
        handle: metaHandle.toLowerCase(),
        display_name: metaDisplay,
      },
      { onConflict: "id" }
    );
  }

  return { data, error: null };
}

export async function signOutUser() {
  return supabase.auth.signOut();
}