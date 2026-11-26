// Public, data-free entry points. Never serve editor assets or APIs from these routes.
// /desk is a welcome page: it explains how signing in works and links to the private Desk. It reads nothing,
// stores nothing, runs no script and sends no form. The link is fixed by the server's own Desk host, never by the query.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const asset=path=>readFile(new URL(path,import.meta.url));
const logo=await asset('../src/assets/logos/badge-green.webp');
const fonts={
 '/desk-fonts/boohong.otf':{type:'font/otf',body:await asset('../editor/v2/fonts/Boohong.otf')},
 '/desk-fonts/nunito-300.woff2':{type:'font/woff2',body:await asset('../editor/v2/fonts/NunitoSans-latin-300.woff2')},
 '/desk-fonts/nunito-700.woff2':{type:'font/woff2',body:await asset('../editor/v2/fonts/NunitoSans-latin-700.woff2')},
};
// Same palette and type as Pond Desk (editor/v2/style.css): warm dark grays, dandelion title, aero accents, ink borders.
const style=`@font-face{font-family:Boohong;src:url(/desk-fonts/boohong.otf) format('opentype');font-display:swap}
@font-face{font-family:'Nunito Sans';font-weight:300;src:url(/desk-fonts/nunito-300.woff2) format('woff2');font-display:swap}
@font-face{font-family:'Nunito Sans';font-weight:700;src:url(/desk-fonts/nunito-700.woff2) format('woff2');font-display:swap}
:root{color-scheme:dark;--bg0:#1f1e1d;--bg1:#30302e;--ink:#121211;--aero:#abd8d5;--dandelion:#ffdb76;--midnight:#191833;--cream:#eee8d7;--muted:#c1bcaf}
*{box-sizing:border-box}
html,body{min-height:100%}
body{margin:0;background:var(--bg0);color:var(--cream);font:16px/1.55 'Nunito Sans',system-ui,sans-serif;font-weight:300;display:grid;place-items:center;padding:32px 16px}
b,strong,h1,h2,a.btn{font-weight:700}
:focus-visible{outline:3px solid var(--dandelion);outline-offset:3px}
main{width:100%;max-width:560px;background:var(--bg1);border:5px solid var(--ink);box-shadow:10px 10px 0 var(--ink);padding:32px 28px 28px}
.head{display:flex;align-items:center;gap:18px;margin-bottom:22px}
.head img{width:84px;height:84px;flex:none}
h1{font-family:Boohong,sans-serif;font-weight:400;color:var(--dandelion);font-size:2.6rem;line-height:1;margin:0;-webkit-text-stroke:3px var(--ink);paint-order:stroke fill;text-shadow:5px 5px 0 var(--ink)}
.head p{margin:6px 0 0;color:var(--muted)}
h2{font-size:.78rem;letter-spacing:.12em;text-transform:uppercase;color:var(--aero);margin:0 0 12px}
ol{list-style:none;margin:0 0 26px;padding:0;display:grid;gap:12px}
li{display:grid;grid-template-columns:40px minmax(0,1fr);gap:14px;align-items:start;background:var(--bg0);border:3px solid var(--ink);padding:12px 14px}
li span{width:40px;height:40px;display:grid;place-items:center;background:var(--aero);color:var(--midnight);font-weight:700;border:3px solid var(--ink)}
li b{display:block;color:var(--cream)}
li p{margin:2px 0 0;color:var(--muted)}
.btn{display:block;text-align:center;text-decoration:none;background:var(--dandelion);color:var(--midnight);border:4px solid var(--ink);box-shadow:5px 5px 0 #000;padding:14px 18px;font-size:1.1rem}
.btn:hover{background:#ffe594}
.note{margin:22px 0 0;color:var(--muted);font-size:.92rem}
.back{display:inline-block;margin-top:14px;color:var(--aero)}
@media (max-width:420px){main{padding:24px 18px 20px;box-shadow:6px 6px 0 var(--ink)}.head{gap:14px}.head img{width:64px;height:64px}h1{font-size:2.1rem}}`;
const styleHash=createHash('sha256').update(style).digest('base64');
export const welcomePolicy=`default-src 'none'; style-src 'sha256-${styleHash}'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
const closedPolicy="default-src 'none'; frame-ancestors 'none'";
export function welcomePage(deskHost){
 if(!/^[a-z0-9.-]+$/.test(deskHost||''))throw new Error('Invalid Desk host.');
 return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Sign in to Pond Desk</title>
<style>${style}</style>
</head>
<body>
<main>
<div class="head"><img src="/desk-logo.webp" width="84" height="84" alt="Frog Pond Boys"><div><h1>Pond Desk</h1><p>Where the Frog Pond Boys team updates the website.</p></div></div>
<h2>How signing in works</h2>
<ol>
<li><span aria-hidden="true">1</span><div><b>Enter your email</b><p>Use the address the studio added to the team list.</p></div></li>
<li><span aria-hidden="true">2</span><div><b>Type the one-time code</b><p>A code arrives in your inbox. It works only for a few minutes, so use the newest one.</p></div></li>
<li><span aria-hidden="true">3</span><div><b>Stay signed in for 7 days</b><p>On this browser. Pond Desk shows when your sign-in ends and reminds you the day before.</p></div></li>
</ol>
<a class="btn" href="https://${deskHost}/v2/">Sign in</a>
<p class="note">Only team members can sign in. If your sign-in ends while you are editing, keep that tab open: what you typed stays there.</p>
<a class="back" href="/">Back to the website</a>
</main>
</body>
</html>
`;
}
export function deskEntry(req,res,pathname,deskHost){
 if(!['GET','HEAD'].includes(req.method))return false;
 if(pathname==='/desk'||pathname==='/desk/'){
  const body=Buffer.from(welcomePage(deskHost));
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':body.length,'Content-Security-Policy':welcomePolicy});res.end(req.method==='HEAD'?undefined:body);return true;
 }
 if(pathname==='/desk-logo.webp'){
  res.writeHead(200,{'Content-Type':'image/webp','Content-Length':logo.length,'Content-Security-Policy':closedPolicy});res.end(req.method==='HEAD'?undefined:logo);return true;
 }
 const font=fonts[pathname];
 if(font){
  res.writeHead(200,{'Content-Type':font.type,'Content-Length':font.body.length,'Cache-Control':'public, max-age=86400','Content-Security-Policy':closedPolicy});res.end(req.method==='HEAD'?undefined:font.body);return true;
 }
 return false;
}
