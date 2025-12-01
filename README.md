This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## LLM Provider (Google/Gemini)

You can switch the LLM provider used by the Convex agent by installing a compatible `@ai-sdk/*` package and setting `LLM_PROVIDER` (the project defaults to `google`).

Example (use Google/Gemini):

1. Install the provider package:

```powershell
npm install @ai-sdk/google
```

2. Set env vars (PowerShell example) and start dev server:

```powershell
#$env:LLM_PROVIDER = 'google'        # optional, default is 'google'
#$env:LLM_CHAT_MODEL = 'gemini-pro'  # set to the provider-supported model name
#$env:LLM_EMBED_MODEL = 'text-embedding-3-small'
# Ensure any provider-specific credentials (e.g. GOOGLE_API_KEY) are present
npm run dev
```

If the provider package isn't installed or doesn't expose `chat`/`embedding` factories, the agent will throw an error explaining which package to install.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
