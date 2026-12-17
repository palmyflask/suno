// Suno Studio song generation preview Worker.
// Suno Studio by Jayden Imel, Palmy Flask Business. Contact: palmyflask@outlook.com
// Secrets (for a future real music API) belong in Cloudflare secret storage only:
//   npx wrangler secret put MUSIC_API_KEY
// Never commit API keys or passwords to this repository.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json' }, CORS)
  });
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
      return json({ ok: true, service: 'suno-studio', realAiSinging: false,
        message: 'Generated instrumental preview only. Real AI singing needs a music API connected through Cloudflare.' });
    }

    if (request.method === 'POST' && url.pathname === '/generate') {
      let input;
      try { input = await request.json(); }
      catch (e) { return json({ error: 'Expected a JSON body.' }, 400); }
      const title = String(input.title || 'Untitled song').slice(0, 120);
      const prompt = String(input.prompt || '').slice(0, 1000);
      const lyrics = String(input.lyrics || '').slice(0, 4000);
      const style = STYLES[input.style] ? input.style : 'Texas country';
      if (!prompt && !lyrics) return json({ error: 'Provide a prompt or lyrics.' }, 400);
      const seed = hashString(title + '|' + prompt + '|' + lyrics + '|' + style);
      const plan = STYLES[style];
      // env.MUSIC_API_KEY is read from Cloudflare secrets when a real music
      // API is connected. Until then this returns a real preview job plan
      // that the website renders locally as a 12-second instrumental WAV.
      return json({
        jobId: 'preview-' + seed.toString(16),
        status: 'preview-ready',
        realAiSinging: false,
        title: title, style: style, seed: seed,
        durationSeconds: 12, bpm: plan.bpm, key: plan.key, chords: plan.chords,
        message: 'Generated instrumental preview. Real AI singing needs a music API via Cloudflare.'
      }, 201);
    }

    return json({ error: 'Not found. Use GET /health or POST /generate.' }, 404);
  }
};
