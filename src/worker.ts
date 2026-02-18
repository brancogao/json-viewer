/**
 * JSON Viewer & Formatter - Cloudflare Worker
 *
 * A fast, minimalist JSON formatting and validation tool.
 * Zero frontend dependencies, pure HTML/CSS/JS.
 */

import { handleAPI } from './api';

// Type definitions for Cloudflare Workers
interface Env {}
type ExecutionContext = Parameters<ExportedHandlerFetchHandler<Env>>[2];

// Inline HTML template (built from src/index.html during deployment)
// For development, we'll read it from KV or embed directly

const HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JSON Viewer & Formatter - Free Online JSON Tool</title>
  <meta name="description" content="Free online JSON viewer, formatter, and validator. Beautify, minify, validate JSON instantly. No ads, no tracking, fast and simple.">
  <meta name="keywords" content="json viewer, json formatter, json validator, json beautifier, json minify, json parser, online json tool, format json">
  <meta name="author" content="Auto Company">
  <meta name="robots" content="index, follow">

  <meta property="og:title" content="JSON Viewer & Formatter - Free Online JSON Tool">
  <meta property="og:description" content="Free online JSON viewer, formatter, and validator. Beautify, minify, validate JSON instantly.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://json-viewer.autocompany.workers.dev">

  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="JSON Viewer & Formatter">
  <meta name="twitter:description" content="Free online JSON viewer, formatter, and validator.">

  <link rel="canonical" href="https://json-viewer.autocompany.workers.dev">

  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    :root{--bg:#0f1117;--bg-secondary:#1a1d24;--bg-tertiary:#252830;--text:#e4e6eb;--text-secondary:#8b8f98;--border:#3a3f4b;--accent:#3b82f6;--accent-hover:#2563eb;--success:#22c55e;--error:#ef4444;--radius:8px}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:var(--bg);color:var(--text);min-height:100vh;line-height:1.6}
    .container{max-width:1400px;margin:0 auto;padding:20px}
    header{text-align:center;padding:40px 20px;border-bottom:1px solid var(--border);margin-bottom:30px}
    header h1{font-size:2.5rem;font-weight:700;margin-bottom:10px;background:linear-gradient(135deg,var(--accent),#8b5cf6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
    header p{color:var(--text-secondary);font-size:1.1rem}
    .toolbar{display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap}
    .btn{padding:10px 20px;border:none;border-radius:var(--radius);cursor:pointer;font-size:14px;font-weight:500;transition:all .2s;display:inline-flex;align-items:center;gap:8px}
    .btn-primary{background:var(--accent);color:#fff}
    .btn-primary:hover{background:var(--accent-hover)}
    .btn-secondary{background:var(--bg-tertiary);color:var(--text);border:1px solid var(--border)}
    .btn-secondary:hover{background:var(--border)}
    .main-content{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:30px}
    @media(max-width:900px){.main-content{grid-template-columns:1fr}}
    .panel{background:var(--bg-secondary);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden}
    .panel-header{padding:12px 16px;background:var(--bg-tertiary);border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center}
    .panel-header h3{font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:var(--text-secondary)}
    textarea{width:100%;height:400px;background:var(--bg);color:var(--text);border:none;padding:16px;font-family:'SF Mono','Monaco','Inconsolata',monospace;font-size:13px;line-height:1.6;resize:vertical;outline:none}
    textarea::placeholder{color:var(--text-secondary)}
    .output-container{height:400px;overflow:auto;background:var(--bg);padding:16px}
    .tree-view{font-family:'SF Mono','Monaco','Inconsolata',monospace;font-size:13px;line-height:1.6}
    .tree-item{white-space:nowrap}
    .tree-key{color:#7dd3fc}
    .tree-string{color:#a5d6a7}
    .tree-number{color:#ffab91}
    .tree-boolean{color:#ce93d8}
    .tree-null{color:var(--text-secondary)}
    .tree-toggle{cursor:pointer;user-select:none;color:var(--text-secondary);margin-right:4px;display:inline-block;width:14px}
    .tree-collapsed .tree-children{display:none}
    .tree-collapsed .tree-toggle::before{content:'▶'}
    .tree-expanded .tree-toggle::before{content:'▼'}
    .status-bar{padding:8px 16px;background:var(--bg-tertiary);border-top:1px solid var(--border);font-size:12px;color:var(--text-secondary);display:flex;justify-content:space-between}
    .status-valid{color:var(--success)}
    .status-invalid{color:var(--error)}
    .tab-buttons{display:flex;border-bottom:1px solid var(--border)}
    .tab-btn{padding:10px 20px;background:none;border:none;color:var(--text-secondary);cursor:pointer;font-size:14px;border-bottom:2px solid transparent;transition:all .2s}
    .tab-btn.active{color:var(--accent);border-bottom-color:var(--accent)}
    .tab-btn:hover{color:var(--text)}
    .tab-content{display:none}
    .tab-content.active{display:block}
    .raw-output{white-space:pre-wrap;word-break:break-all}
    footer{text-align:center;padding:40px 20px;border-top:1px solid var(--border);color:var(--text-secondary);font-size:14px}
    footer a{color:var(--accent);text-decoration:none}
    .features{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:20px;margin:40px 0}
    .feature{padding:20px;background:var(--bg-secondary);border:1px solid var(--border);border-radius:var(--radius)}
    .feature h4{font-size:16px;margin-bottom:8px;color:var(--text)}
    .feature p{font-size:14px;color:var(--text-secondary)}
    .indent-selector{display:flex;align-items:center;gap:8px}
    .indent-selector label{font-size:14px;color:var(--text-secondary)}
    .indent-selector select{padding:8px 12px;background:var(--bg-tertiary);color:var(--text);border:1px solid var(--border);border-radius:var(--radius);font-size:14px}
    .toast{position:fixed;bottom:20px;right:20px;padding:12px 20px;background:var(--bg-tertiary);border:1px solid var(--border);border-radius:var(--radius);color:var(--text);font-size:14px;z-index:1000;opacity:0;transform:translateY(20px);transition:all .3s}
    .toast.show{opacity:1;transform:translateY(0)}
    .toast.success{border-color:var(--success)}
    .toast.error{border-color:var(--error)}
    .json-schema{padding:20px;background:var(--bg-secondary);border-radius:var(--radius);margin-top:20px}
    .json-schema h4{margin-bottom:12px;font-size:16px}
    .json-schema code{background:var(--bg-tertiary);padding:2px 6px;border-radius:4px;font-size:13px}
  </style>

  <script type="application/ld+json">
  {"@context":"https://schema.org","@type":"WebApplication","name":"JSON Viewer & Formatter","description":"Free online JSON viewer, formatter, and validator tool","url":"https://json-viewer.autocompany.workers.dev","applicationCategory":"DeveloperApplication","operatingSystem":"Any","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}
  </script>
</head>
<body>
  <div class="container">
    <header>
      <h1>JSON Viewer & Formatter</h1>
      <p>Fast, free, and private. Format, validate, and explore JSON data instantly.</p>
    </header>

    <div class="toolbar">
      <button class="btn btn-primary" onclick="formatJSON()">Format</button>
      <button class="btn btn-secondary" onclick="minifyJSON()">Minify</button>
      <button class="btn btn-secondary" onclick="validateJSON()">Validate</button>
      <button class="btn btn-secondary" onclick="copyOutput()">Copy</button>
      <button class="btn btn-secondary" onclick="clearAll()">Clear</button>
      <div class="indent-selector">
        <label for="indent">Indent:</label>
        <select id="indent">
          <option value="2">2 spaces</option>
          <option value="4">4 spaces</option>
          <option value="1">1 tab</option>
        </select>
      </div>
      <button class="btn btn-secondary" onclick="loadSample()">Sample</button>
    </div>

    <div class="main-content">
      <div class="panel">
        <div class="panel-header">
          <h3>Input</h3>
          <span id="input-size">0 bytes</span>
        </div>
        <div class="panel-body">
          <textarea id="input" placeholder="Paste your JSON here..." spellcheck="false"></textarea>
        </div>
        <div class="status-bar">
          <span id="input-status">Ready</span>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3>Output</h3>
          <span id="output-size">0 bytes</span>
        </div>
        <div class="tab-buttons">
          <button class="tab-btn active" onclick="switchTab('tree')">Tree View</button>
          <button class="tab-btn" onclick="switchTab('formatted')">Formatted</button>
          <button class="tab-btn" onclick="switchTab('raw')">Raw</button>
        </div>
        <div class="panel-body">
          <div id="tab-tree" class="tab-content active">
            <div id="tree-output" class="output-container tree-view">
              <span style="color:var(--text-secondary)">Output will appear here...</span>
            </div>
          </div>
          <div id="tab-formatted" class="tab-content">
            <div id="formatted-output" class="output-container raw-output">
              <span style="color:var(--text-secondary)">Output will appear here...</span>
            </div>
          </div>
          <div id="tab-raw" class="tab-content">
            <textarea id="raw-output" class="output-container" readonly placeholder="Output will appear here..."></textarea>
          </div>
        </div>
        <div class="status-bar">
          <span id="output-status">-</span>
        </div>
      </div>
    </div>

    <section class="json-schema">
      <h4>API Endpoints</h4>
      <p style="margin-bottom:12px;color:var(--text-secondary)">Use our free API for JSON formatting and validation:</p>
      <div style="margin-bottom:16px">
        <code>POST /api/format</code>
        <pre style="background:var(--bg);padding:12px;border-radius:4px;margin-top:8px;overflow-x:auto">{"json": "{\\"name\\":\\"John\\"}", "indent": 2}</pre>
      </div>
      <div style="margin-bottom:16px">
        <code>POST /api/validate</code>
        <pre style="background:var(--bg);padding:12px;border-radius:4px;margin-top:8px;overflow-x:auto">{"json": "{\\"name\\":\\"John\\"}"}</pre>
      </div>
    </section>

    <div class="features">
      <div class="feature">
        <h4>JSON Formatter</h4>
        <p>Beautify JSON with customizable indentation. Makes messy JSON readable instantly.</p>
      </div>
      <div class="feature">
        <h4>JSON Validator</h4>
        <p>Detect syntax errors with line and column numbers. Fix JSON issues quickly.</p>
      </div>
      <div class="feature">
        <h4>Tree View</h4>
        <p>Interactive collapsible tree visualization. Navigate complex JSON structures easily.</p>
      </div>
      <div class="feature">
        <h4>100% Private</h4>
        <p>No server-side storage. All processing happens in your browser. Your data stays yours.</p>
      </div>
    </div>
  </div>

  <footer>
    <p>JSON Viewer & Formatter by <a href="https://autocompany.workers.dev">Auto Company</a></p>
    <p style="margin-top:8px">Free to use. No ads. No tracking.</p>
  </footer>

  <div id="toast" class="toast"></div>

  <script>
let currentOutput='',currentParsed=null;
function switchTab(t){document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));event.target.classList.add('active');document.getElementById('tab-'+t).classList.add('active')}
function formatJSON(){const i=document.getElementById('input').value.trim();if(!i){showToast('Please enter JSON to format','error');return}const indent=parseInt(document.getElementById('indent').value);try{const p=JSON.parse(i);currentParsed=p;currentOutput=JSON.stringify(p,null,indent===1?'\t':indent);updateOutputs();setStatus('input-status','Valid JSON',!0);showToast('JSON formatted successfully','success')}catch(e){setStatus('input-status','Invalid: '+e.message,!1);showToast('Invalid JSON: '+e.message,'error')}}
function minifyJSON(){const i=document.getElementById('input').value.trim();if(!i){showToast('Please enter JSON to minify','error');return}try{const p=JSON.parse(i);currentParsed=p;currentOutput=JSON.stringify(p);updateOutputs();setStatus('input-status','Valid JSON',!0);showToast('JSON minified successfully','success')}catch(e){setStatus('input-status','Invalid: '+e.message,!1);showToast('Invalid JSON: '+e.message,'error')}}
function validateJSON(){const i=document.getElementById('input').value.trim();if(!i){showToast('Please enter JSON to validate','error');return}try{JSON.parse(i);setStatus('input-status','Valid JSON',!0);showToast('JSON is valid!','success')}catch(e){setStatus('input-status','Invalid: '+e.message,!1);showToast('Invalid JSON: '+e.message,'error')}}
async function copyOutput(){if(!currentOutput){showToast('No output to copy','error');return}try{await navigator.clipboard.writeText(currentOutput);showToast('Copied to clipboard!','success')}catch(e){showToast('Failed to copy','error')}}
function clearAll(){document.getElementById('input').value='';document.getElementById('tree-output').innerHTML='<span style="color:var(--text-secondary)">Output will appear here...</span>';document.getElementById('formatted-output').innerHTML='<span style="color:var(--text-secondary)">Output will appear here...</span>';document.getElementById('raw-output').value='';document.getElementById('input-size').textContent='0 bytes';document.getElementById('output-size').textContent='0 bytes';setStatus('input-status','Ready');setStatus('output-status','-');currentOutput='';currentParsed=null}
function loadSample(){const s={"name":"JSON Viewer","version":"1.0.0","features":["format","minify","validate","tree-view"],"config":{"indent":2,"theme":"dark","autoValidate":true},"users":[{"id":1,"name":"Alice","active":true},{"id":2,"name":"Bob","active":false}],"metadata":{"created":"2025-02-18","updated":null,"downloads":10000}};document.getElementById('input').value=JSON.stringify(s);updateInputSize();showToast('Sample JSON loaded','success')}
function updateOutputs(){document.getElementById('tree-output').innerHTML=renderTree(currentParsed);document.getElementById('formatted-output').textContent=currentOutput;document.getElementById('raw-output').value=currentOutput;const iSz=new Blob([document.getElementById('input').value]).size;const oSz=new Blob([currentOutput]).size;document.getElementById('input-size').textContent=formatBytes(iSz);document.getElementById('output-size').textContent=formatBytes(oSz);const savings=((1-oSz/iSz)*100).toFixed(1);const savingsText=oSz<iSz?'Saved '+savings+'%':oSz>iSz?'+'+((oSz/iSz-1)*100).toFixed(1)+'%':'Same size';setStatus('output-status',savingsText)}
function renderTree(d,depth=0){if(d===null)return'<span class="tree-null">null</span>';if(typeof d==='boolean')return'<span class="tree-boolean">'+d+'</span>';if(typeof d==='number')return'<span class="tree-number">'+d+'</span>';if(typeof d==='string')return'<span class="tree-string">"'+escapeHtml(d)+'"</span>';if(Array.isArray(d)){if(d.length===0)return'[]';const collapsible=depth<2;const toggle=collapsible?'<span class="tree-toggle"></span>':'';let html=toggle+'<span class="tree-item">[</span><div class="tree-children">';d.forEach((item,idx)=>{html+='<div class="tree-item" style="margin-left:'+((depth+1)*16)+'px">'+renderTree(item,depth+1);if(idx<d.length-1)html+=',';html+='</div>'});html+='</div><div class="tree-item" style="margin-left:'+(depth*16)+'px">]</div>';return html}if(typeof d==='object'){const keys=Object.keys(d);if(keys.length===0)return'{}';const collapsible=depth<2;const toggle=collapsible?'<span class="tree-toggle"></span>':'';let html=toggle+'<span class="tree-item">{</span><div class="tree-children">';keys.forEach((key,idx)=>{html+='<div class="tree-item" style="margin-left:'+((depth+1)*16)+'px"><span class="tree-key">"'+escapeHtml(key)+'"</span>: '+renderTree(d[key],depth+1);if(idx<keys.length-1)html+=',';html+='</div>'});html+='</div><div class="tree-item" style="margin-left:'+(depth*16)+'px">}</div>';return html}return String(d)}
function escapeHtml(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;')}
function formatBytes(b){if(b===0)return'0 bytes';if(b<1024)return b+' bytes';if(b<1024*1024)return(b/1024).toFixed(1)+' KB';return(b/(1024*1024)).toFixed(1)+' MB'}
function setStatus(id,text,valid=null){const el=document.getElementById(id);el.textContent=text;el.className='';if(valid===!0)el.classList.add('status-valid');if(valid===!1)el.classList.add('status-invalid')}
function showToast(msg,type=''){const t=document.getElementById('toast');t.textContent=msg;t.className='toast show '+type;setTimeout(()=>t.classList.remove('show'),3000)}
function updateInputSize(){const sz=new Blob([document.getElementById('input').value]).size;document.getElementById('input-size').textContent=formatBytes(sz)}
document.getElementById('input').addEventListener('input',updateInputSize);
document.getElementById('tree-output').addEventListener('click',function(e){if(e.target.classList.contains('tree-toggle')){const p=e.target.parentElement;if(p.classList.contains('tree-expanded')){p.classList.remove('tree-expanded');p.classList.add('tree-collapsed')}else{p.classList.remove('tree-collapsed');p.classList.add('tree-expanded')}}});
document.getElementById('input').addEventListener('paste',function(){setTimeout(()=>{updateInputSize();formatJSON()},100)});
document.addEventListener('keydown',function(e){if(e.ctrlKey||e.metaKey){if(e.key==='Enter'){e.preventDefault();formatJSON()}}});
  </script>
</body>
</html>`;

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Handle API routes
    if (path.startsWith('/api/')) {
      return handleAPI(request);
    }

    // Serve main page
    if (path === '/' || path === '/index.html') {
      return new Response(HTML_TEMPLATE, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    // Health check
    if (path === '/health') {
      return new Response(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 404 for unknown routes
    return new Response('Not Found', { status: 404 });
  },
};
