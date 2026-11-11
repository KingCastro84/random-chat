import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { grantPro, revokePro } from "@/lib/billing";

export const dynamic = "force-dynamic";

/**
 * Upgrade / cancel. There is NO payment processor connected yet, so "upgrade"
 * is refused unless you've deliberately enabled demo mode for local testing:
 *     PRO_DEMO_UPGRADE=true   (in .env.local)
 * In production, replace this with your processor's checkout + webhook that calls grantPro().
 */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "join first" }, { status: 401 });
  const { action } = await req.json().catch(() => ({ action: "" }));

  if (action === "upgrade") {
    if (process.env.PRO_DEMO_UPGRADE !== "true") {
      return NextResponse.json(
        { error: "payments aren't connected yet, so Pro can't be purchased here." },
        { status: 501 },
      );
    }
    const until = await grantPro(user.id, 30);
    return NextResponse.json({ plan: "pro", proUntil: until.toISOString() });
  }
  if (action === "cancel") {
    await revokePro(user.id);
    return NextResponse.json({ plan: "free" });
  }
  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
