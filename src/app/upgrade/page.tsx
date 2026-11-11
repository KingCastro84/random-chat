import { getSessionUser } from "@/lib/session";
import { planOf } from "@/lib/plans";
import { UpgradePanel } from "@/components/UpgradePanel";

export const dynamic = "force-dynamic";

export default async function UpgradePage() {
  const user = await getSessionUser();
  const plan = planOf(user);

  return (
    <UpgradePanel
      signedIn={!!user}
      plan={plan}
      proUntil={plan === "pro" && user?.proUntil ? new Date(user.proUntil).toISOString() : null}
    />
  );
}
