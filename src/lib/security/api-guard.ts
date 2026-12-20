import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { UserProfile, UserRole } from "@/types/collabconnect";

export async function requireUser(allowedRoles?: UserRole[]): Promise<
  | { ok: true; user: UserProfile }
  | { ok: false; response: NextResponse }
> {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: insufficient role permissions" },
        { status: 403 }
      ),
    };
  }
  return { ok: true, user };
}

export async function withApiErrorBoundary(
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    return await handler();
  } catch (err) {
    const message =
      err instanceof Error && process.env.NODE_ENV !== "production"
        ? err.message
        : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
