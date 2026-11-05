import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { Monetize } from "@/components/Monetize";

export const dynamic = "force-dynamic";

export default async function MonetizePage() {
  const me = await getSessionUser();
  if (!me) redirect("/join");
  return <Monetize />;
}
