# OutboundIQ — Instantly Analytics Dashboard

## Files
```
outbound-simple/
├── index.html              ← full dashboard
├── netlify.toml            ← build config (publish=".") + function routing
├── netlify/
│   └── functions/
│       └── api.js          ← serverless proxy (adds Bearer auth header)
├── server.js               ← local dev server (Node.js)
├── server.py               ← local dev server (Python)
└── config.json             ← local API key config
```

## Deploy to Netlify (correct steps)

### Step 1 — Push to GitHub
```bash
git init
git add .
git commit -m "OutboundIQ dashboard"
git remote add origin https://github.com/YOUR_USERNAME/outbound-iq.git
git push -u origin main
```

### Step 2 — Connect to Netlify
1. Go to **app.netlify.com → Add new site → Import from Git**
2. Select your repo
3. **Build settings:**
   - Build command: *(leave blank)*
   - Publish directory: `.`
4. Click **Deploy site**

### Step 3 — Add your API key
1. Go to **Site settings → Environment variables**
2. Click **Add variable**
3. Key: `INSTANTLY_API_KEY`
4. Value: your Instantly v2 API key
5. Click **Save** then **Trigger deploy**

### Alternative — Deploy via drag & drop
1. Go to **app.netlify.com → Add new site → Deploy manually**
2. Drag the entire `outbound-simple` folder
3. After deploy, go to **Site settings → Environment variables**
4. Add `INSTANTLY_API_KEY` = your key
5. Go to **Deploys → Trigger deploy**

---

## Run Locally
```bash
# Edit config.json with your API key first
node server.js
# Open http://localhost:3000
```

## How the proxy works
- `netlify/functions/api.js` is a Netlify Edge Function
- It intercepts all `/api/*` requests
- Adds `Authorization: Bearer YOUR_KEY` header
- Forwards to `https://api.instantly.ai/api/v2/*`
- Your API key is stored securely as a Netlify environment variable
- Never exposed in the browser
