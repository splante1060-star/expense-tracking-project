import { auth } from "@clerk/nextjs/server";
import { financialTools } from "@/lib/ai/tool-definitions";
import { db } from "@/lib/prisma";

import {
  getMonthlyCategorySpending,
  getUpcomingBills,
  getBudgetStatus,
  getRecentAccountActivity,
} from "@/lib/ai/financial-tools";
import { getWhileYouWereAwaySummary } from "@/lib/ai/summary-tools";
import { getLocalDateKey } from "@/lib/ai/date-utils";
import {
  PocketUserNotFoundError,
  resolvePocketUserId,
} from "@/lib/ai/user-context";
import {
  parseMonthlySpendingArguments,
  parseUpcomingBillsArguments,
  parseBudgetStatusArguments,
  parseRecentActivityArguments,
  parseWhileYouWereAwayArguments,
} from "@/lib/ai/tool-validation";
import { getPocketAIInstructions } from "@/lib/ai/instructions";

import OpenAI from "openai";

type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

const CHAT_RETENTION_DAYS = 7;

function getChatRetentionCutoff(): Date {
  const cutoff = new Date();

  cutoff.setDate(cutoff.getDate() - CHAT_RETENTION_DAYS);

  return cutoff;
}

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const pocketUserId = await resolvePocketUserId(
      userId,
      async (clerkUserId) => {
        const user = await db.user.findUnique({
          where: { clerkUserId },
          select: { id: true },
        });

        return user?.id ?? null;
      },
    );

    await db.aiMessage.deleteMany({
      where: {
        userId: pocketUserId,
        createdAt: {
          lt: getChatRetentionCutoff(),
        },
      },
    });

    const recentMessages = await db.aiMessage.findMany({
      where: { userId: pocketUserId },
      orderBy: { sequence: "desc" },
      take: 100,
      select: {
        id: true,
        role: true,
        content: true,
      },
    });

    return Response.json({
      messages: recentMessages.reverse().map((message) => ({
        id: message.id,
        role: message.role === "USER" ? "user" : "assistant",
        content: message.content,
      })),
    });
  } catch (error) {
    console.error("Failed to load Pocket AI history:", error);

    return Response.json(
      { error: "Unable to load conversation" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: "OpenAI API key is not configured" },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const messages = body?.messages;

    if (
      !Array.isArray(messages) ||
      messages.length === 0 ||
      messages.length > 10 ||
      !messages.every(
        (message) =>
          message !== null &&
          typeof message === "object" &&
          (message.role === "user" || message.role === "assistant") &&
          typeof message.content === "string" &&
          message.content.trim().length > 0 &&
          message.content.length <= (message.role === "user" ? 1000 : 8000),
      ) ||
      messages[messages.length - 1].role !== "user"
    ) {
      return Response.json(
        { error: "Invalid conversation history" },
        { status: 400 },
      );
    }

    const conversation: ConversationMessage[] = messages.map((message) => ({
      role: message.role,
      content: message.content.trim(),
    }));

    const pocketUserId = await resolvePocketUserId(
      userId,
      async (clerkUserId) => {
        const pocketUser = await db.user.findUnique({
          where: { clerkUserId },
          select: { id: true },
        });

        return pocketUser?.id ?? null;
      },
    );

    const client = new OpenAI();

    const serverTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const currentLocalDate = getLocalDateKey(new Date());

    const contextualInstructions = getPocketAIInstructions(
      currentLocalDate,
      serverTimezone,
    );

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      instructions: contextualInstructions,
      input: conversation,
      tools: financialTools,
      store: false,
      max_output_tokens: 300,
    });

    const functionCalls = response.output.filter(
      (item) => item.type === "function_call",
    );

    if (functionCalls.length > 3) {
      return Response.json(
        {
          error: "Too many function calls requested",
        },
        { status: 502 },
      );
    }

    let finalResponse = response;

    if (functionCalls.length > 0) {
      const supportedTools = [
        "get_monthly_category_spending",
        "get_upcoming_bills",
        "get_budget_status",
        "get_recent_account_activity",
        "get_while_you_were_away_summary",
      ];

      // check every requested function before executing any
      if (functionCalls.some((call) => !supportedTools.includes(call.name))) {
        return Response.json(
          { error: "Unsupported function call" },
          { status: 502 },
        );
      }

      const functionOutputs: {
        type: "function_call_output";
        call_id: string;
        output: string;
      }[] = [];

      try {
        for (const call of functionCalls) {
          let result: unknown;

          switch (call.name) {
            case "get_monthly_category_spending": {
              const args = parseMonthlySpendingArguments(call.arguments);

              result = await getMonthlyCategorySpending(args, pocketUserId);
              break;
            }

            case "get_upcoming_bills": {
              const args = parseUpcomingBillsArguments(call.arguments);

              result = await getUpcomingBills(args, pocketUserId);
              break;
            }

            case "get_budget_status": {
              const args = parseBudgetStatusArguments(call.arguments);

              result = await getBudgetStatus(args, pocketUserId);
              break;
            }

            case "get_recent_account_activity": {
              const args = parseRecentActivityArguments(call.arguments);

              result = await getRecentAccountActivity(args, pocketUserId);
              break;
            }

            case "get_while_you_were_away_summary": {
              parseWhileYouWereAwayArguments(call.arguments);

              result = await getWhileYouWereAwaySummary(pocketUserId);
              break;
            }

            default:
              throw new Error("Unsupported function call");
          }

          functionOutputs.push({
            type: "function_call_output",
            call_id: call.call_id,
            output: JSON.stringify(result),
          });
        }
      } catch (error) {
        console.error("Pocket AI financial tool failed:", error);

        return Response.json(
          { error: "Unable to complete financial request" },
          { status: 502 },
        );
      }

      // provide all requested calls and their corresponding verified Pocket results to OpenAI
      finalResponse = await client.responses.create({
        model: "gpt-4.1-mini",
        instructions: contextualInstructions,
        input: [...conversation, ...functionCalls, ...functionOutputs],
        tool_choice: "none",
        store: false,
        max_output_tokens: 450,
      });
    }

    const answer = finalResponse.output_text;

    if (!answer?.trim()) {
      return Response.json({ error: "No response generated" }, { status: 502 });
    }

    const latestUserMessage = conversation[conversation.length - 1].content;

    await db.$transaction(async (tx) => {
      await tx.aiMessage.create({
        data: {
          userId: pocketUserId,
          role: "USER",
          content: latestUserMessage,
        },
      });

      await tx.aiMessage.create({
        data: {
          userId: pocketUserId,
          role: "ASSISTANT",
          content: answer,
        },
      });
    });

    return Response.json({ message: answer });
  } catch (error) {
    console.error("Pocket AI request failed:", error);

    if (error instanceof PocketUserNotFoundError) {
      return Response.json({ error: "Pocket user not found" }, { status: 404 });
    }

    return Response.json(
      { error: "Failed to generate AI response" },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const { userId } = await auth();

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const pocketUserId = await resolvePocketUserId(
      userId,
      async (clerkUserId) => {
        const user = await db.user.findUnique({
          where: { clerkUserId },
          select: { id: true },
        });

        return user?.id ?? null;
      },
    );

    await db.aiMessage.deleteMany({
      where: {
        userId: pocketUserId,
      },
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Failed to clear Pocket AI conversation:", error);

    return Response.json(
      { error: "Unable to clear conversation" },
      { status: 500 },
    );
  }
}
