import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAuthContext } from "@/lib/auth/guards";
import { getServerEnv } from "@/lib/env";

export async function DELETE() {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  if (auth.ctx.isGuestDev) {
    return NextResponse.json({
      deleted: true,
      mode: "local_guest",
    });
  }

  const env = getServerEnv();
  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required on server to delete user accounts." },
      { status: 503 }
    );
  }

  const adminClient = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY
  );

  const { error } = await adminClient.auth.admin.deleteUser(auth.ctx.userId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, userId: auth.ctx.userId });
}
