import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { MatchRoom } from "@/components/MatchRoom";

export const dynamic = "force-dynamic";

export default async function MatchPage() {
  const me = await getSessionUser();
  if (!me) redirect("/join");
  return <MatchRoom user={me} />;
}
