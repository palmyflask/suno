# Suno Studio Music API

From scratch. No external music service.

## npm
```bash
cd api
npm test
npm start
```
Publish to npm needs Ji's npm account: `npm login` then `npm publish --access public`.

## DNS
Current API: https://suno-studio.areturns13.workers.dev
Custom domain needs a domain Ji owns in Cloudflare: Workers > suno-studio > Settings > Domains & Routes > Add custom domain, e.g. api.yourdomain.com. Cloudflare creates the DNS record.

## Use
```bash
curl https://suno-studio.areturns13.workers.dev/health
curl -X POST https://suno-studio.areturns13.workers.dev/generate -H "Content-Type: application/json" -d '{"title":"My song","prompt":"Texas country","style":"Texas country"}' --output song.wav
```
