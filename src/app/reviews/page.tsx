import { connection } from "next/server";

import { ReviewsDashboard } from "@/components/reviews-dashboard";
import { getReviewDashboardData, type ReviewStatusFilter } from "@/lib/repository";

export const dynamic = "force-dynamic";

const allowedFilters = new Set<ReviewStatusFilter>([
  "all",
  "received",
  "slack_notified",
  "skipped",
]);

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  await connection();

  const params = await searchParams;
  const status = Array.isArray(params.status) ? params.status[0] : params.status;
  const filter = parseStatusFilter(status);
  const data = await getReviewDashboardData({
    filter,
    limit: 30,
  });

  return <ReviewsDashboard data={data} />;
}

function parseStatusFilter(value: string | undefined): ReviewStatusFilter {
  if (!value) {
    return "all";
  }

  return allowedFilters.has(value as ReviewStatusFilter) ? (value as ReviewStatusFilter) : "all";
}
