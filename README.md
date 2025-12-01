# Code Review AI Agent — Project Workflow

A Code Review AI Agent built with Next.js, Convex server actions, and an LLM provider via the `ai` SDK. The UI lets you connect a GitHub account , browse a repository's files, and run a review on a selected file using a server-side agent.

Below you'll find a concise, step-by-step workflow for building, running, and debugging the project, along with screenshots showing the UI in action.

---

## Table of Contents

- Project Goals
- Workflow (how a code review is generated)
- Architecture & key files
- Quick start (dev)
- Debugging & LLM provider verification
- How the GitHub “connect” flow works in the UI
- Troubleshooting & tips

---


## Project Goals

- Provide an interactive UI to browse project files and request AI-powered code reviews.
- Run LLM workloads server-side via Convex agent actions (avoid doing LLM calls from the browser directly).
- Keep provider usage pluggable — the app uses the `ai` sdk and supports OpenAI by default and has helpers/diagnostics to detect the configured provider.

---

## Runtime workflow (how a review is generated)

1. A user selects a file from the Project Files panel or connects a GitHub account.
<img width="1913" height="860" alt="Screenshot 2025-12-01 150124" src="https://github.com/user-attachments/assets/8fbcb00c-3065-4ff7-9115-07443475925b" />


2. The client calls the server-side GitHub proxy endpoints to fetch file contents (so the browser never includes a token).
<img width="1912" height="923" alt="Screenshot 2025-12-01 150139" src="https://github.com/user-attachments/assets/e1cc440f-5eda-4570-a340-31e398fecbaf" />


3. When the user clicks "Review File", the frontend calls a Convex server action which runs an Agent function (in `convex/agents.ts`).
<img width="1912" height="993" alt="Screenshot 2025-12-01 150224" src="https://github.com/user-attachments/assets/29a08f57-4f66-43e9-b069-f9165196e602" />


4. The agent uses the `ai` SDK to call the selected chat/completion model (OpenAI by default) to generate a full review. The agent is resilient — it validates model availability and returns helpful error messages if provider credentials are missing or a model is unsupported. The review output is parsed on the server and returned to the front-end for rendering in the Code Review panel

<img width="1920" height="1200" alt="Screenshot 2025-12-01 144641" src="https://github.com/user-attachments/assets/f0e65585-9eb0-48a4-a409-90708bdd39ea" />
<img width="1919" height="998" alt="Screenshot 2025-12-01 150259" src="https://github.com/user-attachments/assets/12719a1d-67e9-40cb-9d0d-5336b6acf4ae" />


Architecture tip: Server-side generation prevents exposing model keys to the user and centralizes billing, quota, and provider diagnostics.

---

## Architecture & key files

- Frontend (Next.js, App Router)
  - `app/page.tsx` — top-level screen and layout
  - `components/review-client.tsx` — Project Files panel + GitHub connect flow, file list, select file and fetch content
  - `components/file-content.tsx` — shows file contents and highlights
  - `components/code-review.tsx` — displays review output

- Server / Edge API
  - `app/api/llm/status` — LLM provider diagnostics (checks env and installed ai SDK providers)
  - `app/api/github/*` — server proxies for GitHub (list repos, tree, file) — this avoids exposing tokens in the browser and simplifies CORS/rate limitations

- Convex & Agent
  - `convex/agents.ts` — the agent and server-side actions that call the `ai` SDK models to generate code review results. The agent now uses ai@5-compatible APIs (languageModel + name param) and guards against missing credentials or unsupported models.

- Tooling
  - `scripts/cleanup-md.js` — removes problematic markdown files in node_modules that break Turbopack/Next dev
  - `package.json` — updated to `ai@^5`, `@convex-dev/agent@^0.3.x` and a postinstall script that does cleanup

---

## Quick start (dev)

1. Install dependencies

```powershell
npm install
```

2. Start the dev server

```powershell
npm run dev
```

3. Open http://localhost:3000

4. (Optional) If you plan to test LLM provider integration, set env vars for your chosen provider.

Examples (PowerShell):

```powershell
$env:LLM_PROVIDER = 'google'
$env:GOOGLE_API_KEY = '<YOUR_GOOGLE_KEY>'
$env:LLM_CHAT_MODEL = 'gemini-pro'
npm run dev
```

---

## Debugging & verifying provider usage

If you encounter quota problems (OpenAI errors) or unsupported model errors, follow these steps:

1. Stop any running dev instances (one common issue is leftover Next dev locks): close running `npm run dev` terminals.
2. Clear caches: remove `.next/` and TypeScript build info.
3. Run the cleanup scripts (if needed):

4. Restart the dev server.
5. Call the diagnostic endpoint: `GET /api/llm/status`. It will return which provider the app is configured to use, whether credentials are present, and sdk model compatibility hints.

If a provider or model is unsupported the agent now returns a friendly message — for example, recommending an SDK upgrade or a different model name.

---

## GitHub connect flow (UX / how it works)

- The connect button is a UI-only placeholder that asks the user for a GitHub username and then fetches public repos via server proxy endpoints.
- The connect state is persisted to `localStorage` so the UI remains connected after a page refresh (see `components/review-client.tsx`).
- Clicking `Disconnect` clears the persisted values and resets the file list.

---

## Troubleshooting & next steps

- If you see any lingering traces of OpenAI usage in the dev logs, make sure you've run `node ./scripts/remove-openai.js` (or remove `node_modules/@ai-sdk/openai`) and reinstalled packages.
- Make sure `ai@5` and `@convex-dev/agent@>0.3` are installed for the new agent `languageModel` configuration and the updated API.
- You can configure the app to persist GitHub connection only after successful repo fetches — let me know if you'd prefer that behavior.

---

If you'd like, I can:

- embed the actual attached image files into the repository for you,
- or change the connect UX to persist only after repo fetch success (rather than immediately after the username prompt).

Happy to continue and refine the README, add the images, or change the persistence behavior — say the word! 🎯

## LLM Provider (OpenAI)

You can switch the LLM provider used by the Convex agent by installing a compatible `@ai-sdk/*` package and setting `LLM_PROVIDER` (the project defaults to `google`).

Example (use openai):

1. Install the provider package:

```powershell
npm install @ai-sdk/openai
```

2. Set env vars (PowerShell example) and start dev server:

```powershell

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
