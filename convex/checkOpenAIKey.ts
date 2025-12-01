import { action } from "./_generated/server";

// Simple action to check whether the OpenAI API key is visible to the Convex runtime.
export const checkOpenAIKey = action({
  handler: async () => {
    return { present: !!process.env.OPENAI_API_KEY };
  },
});
