# Faceless GPT
ChatGPT-inspired assistant powered by Groq. Includes a responsive chat interface, local conversation history, markdown/code display and image generation through a separate Pollinations provider.

## Deploy
Set `GROQ_API_KEY` in Render Environment (never in frontend code), optionally set `GROQ_MODEL`, then deploy with `npm install` and `npm start`.

Image generation is separate from Groq and uses Pollinations. Provider availability and terms may change. For a production multi-user service, add authentication and durable server-side user storage.