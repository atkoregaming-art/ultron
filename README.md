# ULTRON

ULTRON is a mobile-first installable PWA with a private instruction library stored in each browser's local storage. Chat requests are sent to a same-origin Vercel Function, which calls Google Gemini. GitHub Pages serves only static files and does not run this function, so Gemini chat will not work on the current GitHub Pages deployment. Instructions are included in a request only when enabled; they are not stored by ULTRON's server or shared with other users. Google receives the submitted message and enabled instructions to generate the answer. Avoid secrets and sensitive data.

## Configure and deploy on Vercel

1. Import this repository as a Vercel project. The current GitHub Pages site does not provide the `/api/chat` function and therefore cannot serve Gemini chat. It is a static site plus a serverless function; no build command or dependency install is needed.
2. Create a Gemini API key in Google AI Studio. Review Google's current Gemini API pricing, quotas, and terms before use; model availability and costs can change.
3. In Vercel, open **Project Settings → Environment Variables** and add `GEMINI_API_KEY` with the key as a server-side environment variable. Do not use a `NEXT_PUBLIC_` name, paste the key into HTML, or commit it. Redeploy after adding/changing it.
4. Use the Vercel deployment URL over HTTPS. The owner must connect/import the repo and add `GEMINI_API_KEY` as a Vercel Secret before Android users can use Gemini. Without that configuration, chat is unavailable.

`.env.example` is a placeholder only. For local development, use a private `.env.local` (keep it out of git) and run with Vercel CLI (`vercel dev`); never put a real key in browser code.

## Android installation

After Vercel is configured and deployed, open its HTTPS URL in Chrome on Android, tap the three-dot menu, then **Add to Home screen** (or **Install app** if offered). Confirm the name. ULTRON then opens in its own app-like window. The service worker caches the app shell for offline loading; Gemini chat still needs an internet connection.

## Privacy and abuse controls

Instructions and chat history are not account-synced. Chat history is only shown in the current page and is not persisted by ULTRON. Each chat request includes the message plus enabled instructions and passes through the server function to Google Gemini. The endpoint rejects oversized/invalid input, checks same-host origins when supplied, has a 25-second upstream timeout, returns generic upstream errors, and applies an in-memory limit of 10 requests per IP per minute per warm function instance.

That in-memory limit is a basic deterrent, not a distributed quota: it can reset when functions restart and does not prevent abuse across instances. Before inviting broad public traffic, put a durable shared rate limiter or authenticated access in front of the endpoint, and set/monitor Google and hosting usage limits. Do not treat the endpoint as an unlimited public proxy.

## Current scope

Connected: Gemini text chat via `gemini-2.5-flash`, PWA shell, and local instructions. Not connected: voice, collaboration call handling, meeting notes, financial briefs, YouTube analytics, calendar sync, accounts, or cloud memory. Review AI output before relying on it.


## GitHub Pages status

The existing GitHub Pages setup can publish the static PWA files, but GitHub Pages does not execute `api/chat.js`. Do not present Gemini as live on the Pages URL. For AI chat, deploy through Vercel with the server-side secret configured; no Gemini key is needed for static Pages hosting.
