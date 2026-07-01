# LuminaTale Deployment

## GitHub

1. Create a new empty GitHub repository named `luminatale`.
2. From this project root, add the remote:

   ```bash
   git remote add origin https://github.com/<your-user-or-org>/luminatale.git
   ```

3. Push the main branch:

   ```bash
   git push -u origin main
   ```

Do not commit `.env`. Use `.env.example` as the variable template.

## Vercel

Recommended settings:

- Framework Preset: `Vite`
- Install Command: `npm install`
- Build Command: `npm run build`
- Output Directory: `dist`

Set these environment variables in Vercel Project Settings:

- `OPENAI_API_KEY`
- `TTS_MODEL` optional, default `gpt-4o-mini-tts`
- `TTS_VOICE` optional, default `verse`

This repo includes Vercel Functions at:

- `/api/health`
- `/api/tts`

The frontend calls `/api/tts` by relative path, so no public API key is exposed in the browser.
