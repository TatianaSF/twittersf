"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { markPostManuallyReplied } from "@/lib/repository";
import { verifyReviewsBasicAuthHeader } from "@/lib/reviews-auth";

export async function markPostRepliedAction(formData: FormData) {
  const access = verifyReviewsBasicAuthHeader((await headers()).get("authorization"));

  if (!access.ok) {
    throw new Error("Unauthorized reviews action.");
  }

  const postId = Number(formData.get("postId"));
  const xPostId = String(formData.get("xPostId") ?? "");

  if (!Number.isInteger(postId) || postId <= 0) {
    throw new Error("A valid post id is required.");
  }

  await markPostManuallyReplied({
    metadata: {
      xPostId,
    },
    postId,
    source: "reviews-dashboard",
  });

  revalidatePath("/reviews");
  redirect("/reviews?status=replied");
}
