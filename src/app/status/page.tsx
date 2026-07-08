import { connection } from "next/server";

import { StatusDashboard } from "@/components/status-dashboard";

export const dynamic = "force-dynamic";

export default async function StatusPage() {
  await connection();

  return <StatusDashboard />;
}
