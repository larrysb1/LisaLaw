# LISA — Legal Information Service Assistant

LISA is an AI chat agent that helps site visitors understand their legal
options in plain language and points them toward official forms and next
steps. **LISA is not a law firm and does not give legal advice** — it gives
general legal information and, when a situation calls for real advice, helps
connect the person with a licensed attorney or legal aid.

This repo contains:

- `public/index.html` — the LISA landing page, with a working chat widget
  wired up to the agent backend.
- `server/` — an Express server that exposes `POST /api/chat`, which calls
  the Claude API (via `@anthropic-ai/sdk`) with a system prompt that defines
  LISA's scope, tone, safety rules, and bilingual (EN/ES) behavior.
- `lisa-law-mock.html` — the original static design mock (kept as-is for
  reference; it has no working chat backend).

## Running locally

```bash
npm install
cp .env.example .env
# edit .env: set ANTHROPIC_API_KEY and ANTHROPIC_MODEL
npm start
```

Then open http://localhost:3000.

If `ANTHROPIC_API_KEY` or `ANTHROPIC_MODEL` are not set, the server still
starts and serves the site, but `/api/chat` responds with `503` until it's
configured — the UI shows a friendly error instead of crashing.

## How the agent works

1. The chat modal (`public/index.html`) collects the user's first question,
   preferred language, and optional ZIP code, then opens a chat thread.
2. Each message is sent to `POST /api/chat` along with the running
   conversation history.
3. `server/index.js` validates and rate-limits the request, then calls the
   Anthropic Messages API with a system prompt built by
   `server/systemPrompt.js`.
4. The system prompt instructs LISA to:
   - Stay in scope: legal *information*, not legal *advice*; never predict
     case outcomes or tell someone what to do in their specific situation.
   - Reply in the user's selected language (English or Spanish).
   - Prioritize safety — surface 911 / crisis-line guidance first for
     emergencies (e.g. active domestic violence, self-harm risk).
   - Avoid collecting sensitive identifiers (SSNs, account numbers) in chat.
   - Ask for jurisdiction (state/ZIP) when it matters, since law varies by
     state and locality.
   - Nudge (without being pushy) toward the site's next steps: the intake
     form, legal aid, or a free attorney consultation.

## Limitations / what's intentionally out of scope here

This is a working prototype of the *agent*, not a full production system:

- No database or persistent chat history — conversations live in the
  browser tab only.
- No real SMS ("text me a link") or attorney-matching integration; those
  buttons remain mocked, as in the original design.
- Rate limiting is a simple in-memory per-IP counter, fine for a demo but
  not for multi-instance production deployment.
- No authentication — anyone who can load the page can chat with the agent.

## Environment variables

See `.env.example`:

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key. |
| `ANTHROPIC_MODEL` | Yes | The Claude model to use (see [Anthropic's model docs](https://docs.anthropic.com/en/docs/about-claude/models)). |
| `PORT` | No | Server port, defaults to `3000`. |
