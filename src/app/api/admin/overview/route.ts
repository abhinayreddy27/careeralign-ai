import { NextResponse } from "next/server";
import { requireAdminContext } from "@/lib/auth/guards";

export async function GET() {
  const auth = await requireAdminContext();
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    authorized: true,
    adminUserId: auth.ctx.userId,
    privacyPolicy: "Private user resume contents are excluded by RLS.",
  });
}
