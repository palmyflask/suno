// Suno Studio song generation Worker (Gemini/Cloudflare plan).
// Suno Studio by Jayden Imel, Palmy Flask Business. Contact: palmyflask@outlook.com
// Secrets belong in Cloudflare secret storage only, never in this repo:
//   npx wrangler secret put MUSIC_API_URL
//   npx wrangler secret put MUSIC_API_KEY
// If both secrets are set, POST /generate forwards the JSON prompt to
// MUSIC_API_URL with a Bearer key and streams the audio response back.
// If they are not set, it returns an honest generated-preview job JSON.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Expose-Headers': 'Content-Type, X-Suno-Real-Ai-Singing'
};

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json' }, CORS)
  });
}
function musicApiConfigured(env) {
  return Boolean(env && env.MUSIC_API_URL && env.MUSIC_API_KEY);
}
function hashString(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
const STYLES = {
  'Texas country': { bpm: 96, key: 'G major', chords: ['G', 'C', 'Em', 'D'] },
  'Red dirt': { bpm: 92, key: 'D major', chords: ['D', 'G', 'Bm', 'A'] },
  '808 trap': { bpm: 140, key: 'A minor', chords: ['Am', 'F', 'C', 'G'] },
  'Pop': { bpm: 112, key: 'C major', chords: ['C', 'G', 'Am', 'F'] },
  'Rock': { bpm: 124, key: 'E minor', chords: ['Em', 'C', 'G', 'D'] },
  'Worship': { bpm: 76, key: 'A major', chords: ['A', 'E', 'F#m', 'D'] }
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    if (request.method === 'GET' && url.pathname === '/health') {
      const configured = musicApiConfigured(env);
      return json({ ok: true, service: 'suno-studio',
        musicApiConfigured: configured, realAiSinging: configured,
        message: configured
          ? 'Music API is configured in Cloudflare secrets.'
          : 'Generated instrumental preview only. Real AI singing needs MUSIC_API_URL and MUSIC_API_KEY set in Cloudflare.' });
    }

    if (request.method === 'POST' && url.pathname === '/generate') {
      let input;
      try { input = await request.json(); }
      catch (e) { return json({ error: 'Expected a JSON body.' }, 400); }
      const song = {
        title: String(input.title || 'Untitled song').slice(0, 120),
        prompt: String(input.prompt || '').slice(0, 1000),
        lyrics: String(input.lyrics || '').slice(0, 4000),
        style: STYLES[input.style] ? input.style : 'Texas country'
      };
      if (!song.prompt && !song.lyrics) {
        return json({ error: 'Provide a prompt or lyrics.' }, 400);
      }

      if (musicApiConfigured(env)) {
        let upstream;
        try {
          upstream = await fetch(env.MUSIC_API_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'audio/*',
              'Authorization': 'Bearer ' + env.MUSIC_API_KEY
            },
            body: JSON.stringify(song)
          });
        } catch (e) {
          return json({ error: 'Music API request failed.', realAiSinging: false }, 502);
        }
        if (!upstream.ok || !upstream.body) {
          return json({ error: 'Music API returned an error.',
            upstreamStatus: upstream.status, realAiSinging: false }, 502);
        }
        const headers = new Headers(CORS);
        headers.set('Content-Type', upstream.headers.get('Content-Type') || 'audio/wav');
        headers.set('X-Suno-Real-Ai-Singing', 'true');
        const disposition = upstream.headers.get('Content-Disposition');
        if (disposition) headers.set('Content-Disposition', disposition);
        return new Response(upstream.body, { status: 200, headers: headers });
      }

      const seed = hashString(song.title + '|' + song.prompt + '|' + song.lyrics + '|' + song.style);
      const plan = STYLES[song.style];
      return json({
        jobId: 'preview-' + seed.toString(16),
        status: 'preview-ready',
        musicApiConfigured: false,
        realAiSinging: false,
        title: song.title, style: song.style, seed: seed,
        durationSeconds: 12, bpm: plan.bpm, key: plan.key, chords: plan.chords,
        message: 'Generated instrumental preview. Real AI singing needs a music API via Cloudflare.'
      }, 201);
    }

    return json({ error: 'Not found. Use GET /health or POST /generate.' }, 404);
  }
};
