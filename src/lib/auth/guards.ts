import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface AuthContext {
  userId: string;
  email: string;
  role: "user" | "admin";
  isGuestDev: boolean;
}

export async function getAuthContext(): Promise<
  | { ok: true; ctx: AuthContext }
  | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured()) {
    if (
      process.env.NODE_ENV === "production" &&
      process.env.ALLOW_GUEST_MODE !== "true"
    ) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Authentication is not configured in production." },
          { status: 503 }
        ),
      };
    }
    return {
      ok: true,
      ctx: {
        userId: "guest-local",
        email: "",
        role: "user",
        isGuestDev: true,
      },
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Auth client unavailable." }, { status: 503 }),
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = profile?.role === "admin" ? "admin" : "user";
  return {
    ok: true,
    ctx: {
      userId: user.id,
      email: user.email || "",
      role,
      isGuestDev: false,
    },
  };
}

export async function requireAdminContext(): Promise<
  | { ok: true; ctx: AuthContext }
  | { ok: false; response: NextResponse }
> {
  const auth = await getAuthContext();
  if (!auth.ok) return auth;
  if (auth.ctx.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Administrator privileges required." },
        { status: 403 }
      ),
    };
  }
  return auth;
}
