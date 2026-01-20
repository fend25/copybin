const http = require('http')
const crypto = require('crypto')

const store = new Map()
const TTL = 5 * 60 * 1000

const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ephemeral Paste</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: system-ui, sans-serif;
      background: #1a1a2e;
      color: #eee;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }
    h1 { color: #0f0; font-size: 1.5rem; }
    textarea {
      width: 100%;
      height: 300px;
      background: #16213e;
      color: #eee;
      border: 1px solid #0f3460;
      border-radius: 8px;
      padding: 15px;
      font-family: monospace;
      font-size: 14px;
      resize: vertical;
    }
    textarea:focus { outline: 1px solid #0f0; }
    input[type="text"] {
      background: #16213e;
      color: #eee;
      border: 1px solid #0f3460;
      border-radius: 5px;
      padding: 8px 12px;
      width: 120px;
      font-family: monospace;
      letter-spacing: 3px;
      text-align: center;
    }
    input[type="text"]:focus { outline: 1px solid #0f0; }
    .controls { margin: 15px 0; display: flex; gap: 15px; align-items: center; flex-wrap: wrap; }
    button {
      background: #0f0;
      color: #000;
      border: none;
      padding: 10px 25px;
      border-radius: 5px;
      cursor: pointer;
      font-weight: bold;
    }
    button:hover { background: #0c0; }
    label { font-size: 14px; display: flex; align-items: center; gap: 8px; }
    .result {
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 8px;
      padding: 15px;
      margin-top: 15px;
      display: none;
    }
    .result a { color: #0f0; word-break: break-all; }
    .result.show { display: block; }
    .info { color: #888; font-size: 12px; margin-top: 10px; }
    .copied { color: #0f0; margin-left: 10px; }
    .pin-display { 
      color: #0f0; 
      font-family: monospace; 
      font-size: 1.5rem; 
      letter-spacing: 5px;
      margin: 10px 0;
    }
  </style>
</head>
<body>
  <h1>🔥 Ephemeral Paste</h1>
  <p class="info">RAM only. No logs. Auto-expires in 5 minutes.</p>
  
  <textarea id="content" placeholder="Paste your secret here..."></textarea>
  
  <div class="controls">
    <button onclick="submit()">Create Paste</button>
    <label><input type="checkbox" id="burn"> Burn after reading</label>
    <label>PIN: <input type="text" id="pin" maxlength="6" placeholder="auto"></label>
  </div>
  
  <div class="result" id="result">
    <strong>Link:</strong> <a id="link" href="#" target="_blank"></a>
    <span class="copied" id="copied"></span>
    <div class="pin-display">PIN: <span id="pinDisplay"></span></div>
    <p class="info">Share link publicly, PIN privately. Expires in 5 minutes.</p>
  </div>

  <script>
    async function submit() {
      const content = document.getElementById('content').value
      if (!content.trim()) return
      
      const burn = document.getElementById('burn').checked
      let pin = document.getElementById('pin').value.replace(/\\D/g, '')
      if (!pin) pin = String(Math.floor(1000 + Math.random() * 9000))
      
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, burn, pin })
      })
      const { url } = await res.json()
      
      document.getElementById('link').href = url
      document.getElementById('link').textContent = url
      document.getElementById('pinDisplay').textContent = pin
      document.getElementById('result').classList.add('show')
      
      navigator.clipboard.writeText(url)
      document.getElementById('copied').textContent = '✓ Copied!'
      setTimeout(() => document.getElementById('copied').textContent = '', 2000)
    }
  </script>
</body>
</html>`

const pinHtml = (id) => `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Enter PIN</title>
  <style>
    body {
      font-family: system-ui, sans-serif;
      background: #1a1a2e;
      color: #eee;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
    }
    .box {
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 12px;
      padding: 40px;
      text-align: center;
    }
    h2 { margin-top: 0; }
    input {
      background: #1a1a2e;
      color: #0f0;
      border: 2px solid #0f3460;
      border-radius: 8px;
      padding: 15px;
      font-size: 2rem;
      width: 180px;
      text-align: center;
      letter-spacing: 10px;
      font-family: monospace;
    }
    input:focus { outline: none; border-color: #0f0; }
    button {
      background: #0f0;
      color: #000;
      border: none;
      padding: 12px 30px;
      border-radius: 5px;
      cursor: pointer;
      font-weight: bold;
      font-size: 1rem;
      margin-top: 20px;
      display: block;
      width: 100%;
    }
    button:hover { background: #0c0; }
    .error { color: #e94560; margin-top: 15px; display: none; }
    .error.show { display: block; }
  </style>
</head>
<body>
  <div class="box">
    <h2>🔒 Enter PIN</h2>
    <input type="text" id="pin" maxlength="6" autofocus>
    <button onclick="unlock()">Unlock</button>
    <p class="error" id="error">Wrong PIN</p>
  </div>
  <script>
    document.getElementById('pin').addEventListener('keypress', e => {
      if (e.key === 'Enter') unlock()
    })
    async function unlock() {
      const pin = document.getElementById('pin').value
      const res = await fetch('/${id}', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      })
      if (res.ok) {
        document.body.innerHTML = await res.text()
      } else {
        document.getElementById('error').classList.add('show')
        document.getElementById('pin').value = ''
        document.getElementById('pin').focus()
      }
    }
  </script>
</body>
</html>`

const viewHtml = (content) => `
  <style>
    body {
      font-family: system-ui, sans-serif;
      background: #1a1a2e;
      color: #eee;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }
    pre {
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 8px;
      padding: 15px;
      overflow-x: auto;
      white-space: pre-wrap;
      word-wrap: break-word;
    }
    a { color: #0f0; }
    .actions { margin-bottom: 15px; }
    button {
      background: #0f3460;
      color: #eee;
      border: none;
      padding: 8px 15px;
      border-radius: 5px;
      cursor: pointer;
      margin-right: 10px;
    }
    button:hover { background: #0f4470; }
  </style>
  <div class="actions">
    <a href="/"><button>New Paste</button></a>
    <button onclick="navigator.clipboard.writeText(document.getElementById('content').textContent)">Copy</button>
  </div>
  <pre id="content">${content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
`

const server = http.createServer((req, res) => {
  const id = req.url.slice(1)

  if (req.method === 'GET' && !id) {
    res.setHeader('Content-Type', 'text/html')
    res.end(html)
  } else if (req.method === 'POST' && !id) {
    let body = ''
    req.on('data', chunk => body += chunk)
    req.on('end', () => {
      try {
        const { content, burn, pin } = JSON.parse(body)
        const key = crypto.randomBytes(12).toString('base64url')
        const pinHash = crypto.createHash('sha256').update(pin).digest('hex')
        store.set(key, { content, burn, pinHash })
        setTimeout(() => store.delete(key), TTL)

        const host = req.headers.host || 'localhost:3000'
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ url: `http://${host}/${key}` }))
      } catch {
        res.statusCode = 400
        res.end('Bad request')
      }
    })
  } else if (req.method === 'GET' && id && store.has(id)) {
    res.setHeader('Content-Type', 'text/html')
    res.end(pinHtml(id))
  } else if (req.method === 'POST' && id && store.has(id)) {
    let body = ''
    req.on('data', chunk => body += chunk)
    req.on('end', () => {
      try {
        const { pin } = JSON.parse(body)
        const entry = store.get(id)
        const pinHash = crypto.createHash('sha256').update(pin).digest('hex')

        if (pinHash === entry.pinHash) {
          if (entry.burn) store.delete(id)
          res.setHeader('Content-Type', 'text/html')
          res.end(viewHtml(entry.content))
        } else {
          res.statusCode = 403
          res.end('Wrong PIN')
        }
      } catch {
        res.statusCode = 400
        res.end('Bad request')
      }
    })
  } else {
    res.statusCode = 404
    res.setHeader('Content-Type', 'text/html')
    res.end('<body style="background:#1a1a2ecolor:#e94560font-family:system-uipadding:50pxtext-align:center"><h1>404</h1><p>Paste not found or expired</p><a href="/" style="color:#0f0">Create new</a></body>')
  }
})

const PORT = process.env.PORT || 3000
server.listen(PORT, () => console.log(`Running on http://localhost:${PORT}`))
