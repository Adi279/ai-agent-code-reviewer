import { openai } from "@ai-sdk/openai";
import { Agent } from "@convex-dev/agent";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { action } from "./_generated/server";
import { z } from "zod";

const createThreadSchema = z.object({
  prompt: z.string(),
  code: z.string().min(50),
});

// The generated `components.agent` shape doesn't include some newer fields
// expected by the Agent constructor types in recent @convex-dev/agent versions.
// Cast to `any` here to avoid TypeScript mismatches while keeping runtime
// behavior unchanged.
const supportAgent = new Agent(components.agent as any, {
  name: "code-review-agent",
  languageModel: openai.chat("gpt-4o-mini"),
  instructions:
    "You are a code review assistant that is a Senior Software Engineer. Your goal is to help developers review their code by providing constructive feedback, identifying potential issues, and suggesting improvements. Focus on code quality, best practices, and potential bugs but avoid being too basic.",
  tools: {},
});

// `asTextAction` / step helpers can differ between agent versions and aren't
// required for our server action flow below — omit the exported step helper to
// avoid compile-time type mismatches.

export const createCodeReviewThread = action({
  args: {
    prompt: v.string(),
    code: v.string(),
  },
  handler: async (ctx, args) => {
    //validate with zod
    const { prompt, code } = createThreadSchema.parse(args);

    const { threadId, thread } = await supportAgent.createThread(ctx);

    const result = await thread.generateText({
      prompt: `${prompt}\n\nHere's the code to review:\n\`\`\`\n${code}\n\`\`\``,
    });

    console.log(result.text);

    return { threadId, text: result.text };
  },
});