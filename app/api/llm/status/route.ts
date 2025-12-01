import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const providerName = (process.env.LLM_PROVIDER || 'google').toLowerCase();
    const chatModel = process.env.LLM_CHAT_MODEL || process.env.GOOGLE_GEMINI_MODEL || 'gemini-pro';
    const embedModel = process.env.LLM_EMBED_MODEL || 'text-embedding-3-small';

    const map: Record<string, string> = {
      // Treat any 'openai' requests as 'google' (Gemini) to avoid OpenAI usage
      openai: '@ai-sdk/google',
      google: '@ai-sdk/google',
      gemini: '@ai-sdk/google',
    };

    const pkg = map[providerName] || `@ai-sdk/${providerName}`;

    let mod: any = null;
    try {
      mod = await import(pkg);
    } catch (e: any) {
      return NextResponse.json({ ok: false, error: `Failed to import provider package '${pkg}': ${e && e.message}` }, { status: 500 });
    }

    const hasChat = typeof mod.chat === 'function';
    const hasEmbedding = typeof mod.embedding === 'function';

    // detect common credential env vars (do not return secrets themselves)
    const creds: Record<string, boolean> = {
      OPENAI_API_KEY: !!process.env.OPENAI_API_KEY,
      GOOGLE_API_KEY: !!process.env.GOOGLE_API_KEY,
      GCP_PROJECT: !!process.env.GCP_PROJECT,
    };

    return NextResponse.json({
      ok: true,
      providerName,
      package: pkg,
      chatModel,
      embedModel,
      hasChat,
      hasEmbedding,
      creds,
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
