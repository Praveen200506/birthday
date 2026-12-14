import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import GardenLockScreen from "@/components/GardenLockScreen";
import { SITE_SESSION_COOKIE, verifySiteSession } from "@/lib/siteAuth";

export default async function UnlockPage() {
  const jar = await cookies();
  if (verifySiteSession(jar.get(SITE_SESSION_COOKIE)?.value)) redirect("/");
  return <GardenLockScreen />;
}
