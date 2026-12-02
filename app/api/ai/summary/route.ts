import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { checkUser } from "@/lib/checkUser";
import { getWhileYouWereAwaySummary } from "@/lib/ai/summary-tools";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const pocketUser = await checkUser();

    if (!pocketUser?.id) {
      return NextResponse.json(
        { error: "Pocket user not found" },
        { status: 404 },
      );
    }

    const summary = await getWhileYouWereAwaySummary(pocketUser.id);

    return NextResponse.json(summary, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Failed to retrieve Pocket AI summary:", error);

    return NextResponse.json(
      { error: "Unable to retrieve financial summary" },
      { status: 500 },
    );
  }
}
