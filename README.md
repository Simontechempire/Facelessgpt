# Faceless GPT

A ChatGPT-inspired assistant powered by Groq, with streaming chat, browser-side chat history, image generation, image understanding, voice input/output, web lookup, and a safe calculator-style code tool.

## Render
Build: `npm install` · Start: `npm start` · Node 20+.

Set `GROQ_API_KEY` and optionally `GROQ_MODEL` and `GROQ_VISION_MODEL`. Never expose keys in frontend code.

## Optional account sync (Supabase)
Create a Supabase project, enable Email auth, and run the SQL in `supabase/schema.sql`. Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` on Render. The service-role key is server-only. Without these values, the app remains usable without accounts and stores chats in the current browser.

## Capabilities and limits
- Streaming uses Groq's OpenAI-compatible chat-completions endpoint.
- Image understanding requires a vision-capable Groq model enabled for your account. The default vision model can be overridden.
- Image generation uses a separate Pollinations endpoint, not Groq.
- Web search currently uses Wikipedia's public search API for reference discovery; it is not a full general-purpose search engine.
- The code tool evaluates mathematical expressions only. It does not execute arbitrary programs or access the server.
- Voice input and speech are browser capabilities and depend on device/browser support.

For a public multi-user deployment, configure Supabase and review rate limits, abuse controls, privacy policy, and provider terms before launch.