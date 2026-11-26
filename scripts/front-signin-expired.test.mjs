// Pond Desk: an expired sign-in (Cloudflare Access, or Pond Desk's own session) during an edit.
// Every request says it comes from the page (X-Requested-With), so Access answers 401 instead of redirecting to
// its login page (a redirect a script cannot follow, which ended as "connection lost" or "result unknown").
// Such a refusal never reached the server: it is a known "not saved", never "result unknown", and nothing is resent.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const app = readFileSync(new URL('../editor/v2/app.js', import.meta.url), 'utf8');
const api = app.slice(app.indexOf('// api:start'), app.indexOf('// api:end'));
const ACCESS = 'Cloudflare-Access resource_metadata="https://desk.example/.well-known/x"';
function client(script) {
  const sent = [], marks = { uncertain: 0 };
  const next = () => { const answer = script.shift(); if (!answer) throw new Error('unexpected request'); return answer; };
  const fetch = async (url, options = {}) => {
    sent.push({ url, method: options.method || 'GET', headers: options.headers || {} });
    const [status, body, auth] = next();
    return { status, ok: status >= 200 && status < 300, headers: { get: name => name.toLowerCase() === 'www-authenticate' ? auth ?? null : null }, text: async () => typeof body === 'string' ? body : JSON.stringify(body) };
  };
  class XMLHttpRequest {
    constructor() { this.upload = {}; this.headers = {}; }
    open(method, url) { this.method = method; this.url = url; }
    setRequestHeader(name, value) { this.headers[name] = value; }
    getResponseHeader(name) { return name.toLowerCase() === 'www-authenticate' ? this.auth ?? null : null; }
    send() { sent.push({ url: this.url, method: this.method, headers: this.headers }); const [status, body, auth] = next(); this.status = status; this.auth = auth; this.responseText = typeof body === 'string' ? body : JSON.stringify(body); queueMicrotask(() => this.onload()); }
  }
  const context = { fetch, XMLHttpRequest, queueMicrotask, state: { token: 't' }, API: '/api/v2', setTimeout: fn => { fn(); return 0; }, progressCard: { uncertain: () => { marks.uncertain++; } }, Symbol, JSON, Object, Number, Array, Promise, Error, TypeError, String, RegExp };
  vm.createContext(context); vm.runInContext(api + '\nglobalThis.api={call,track,upload,trackUpload};', context);
  return { ...context.api, sent, marks, steps: { server() {}, measure() {}, step() {} } };
}
const isSignIn = kind => error => error.signin === kind && error.code === 'signin' && !error.unknown && /not saved/.test(error.message);

test('every request says it comes from the page, so Access answers 401 rather than a redirect', async () => {
  const c = client([[200, { revision: 3 }], [200, { mediaId: 'm', src: '/m.jpg' }], [200, {}]]);
  await c.call('PUT', '/pages/about', { revision: 2, fields: {} });
  await c.upload('/media', { name: 'a.jpg', base64: 'x' });
  await c.call('GET', '/items');
  for (const request of c.sent) assert.equal(request.headers['X-Requested-With'], 'XMLHttpRequest', request.url);
});
test('a save stopped by Access is a known "not saved", sent once, never "result unknown"', async () => {
  const c = client([[401, '<html>Forbidden</html>', ACCESS]]);
  await assert.rejects(c.call('PUT', '/pages/about', { revision: 2, fields: {} }), isSignIn('access'));
  assert.equal(c.sent.length, 1); assert.equal(c.marks.uncertain, 0);
});
test('a team photo upload stopped by Access is a known "not saved"', async () => {
  const c = client([[401, '', ACCESS]]);
  await assert.rejects(c.trackUpload('/media', { name: 'a.jpg', base64: 'x' }, c.steps), isSignIn('access'));
  assert.equal(c.sent.length, 1); assert.equal(c.marks.uncertain, 0);
});
test("Pond Desk's own expired session is recognised too", async () => {
  const c = client([[403, { message: 'Your editor session has expired. Reload the page.' }]]);
  await assert.rejects(c.call('PUT', '/pages/about', {}), isSignIn('desk'));
});
test('other refusals keep the server message and are not taken for a sign-in problem', async () => {
  const c = client([[403, { message: 'The sender does not match this conversation.' }]]);
  await assert.rejects(c.call('POST', '/items', {}), error => !error.signin && error.status === 403 && /sender does not match/.test(error.message));
});


test('an accepted publication followed by an expired sign-in remains unknown',async()=>{
 const c=client([[202,{job:{id:'operation-123'}}],[401,'',ACCESS]]);
 await assert.rejects(c.track('/pages/about/publish',{},c.steps),error=>error.unknown===true&&error.signin==='access');
 assert.equal(c.sent.filter(r=>r.method==='POST').length,1);
});


function recoveryPanel({email='owner@example.test',unknown=false}={}){
 const nodes=[],toasts=[],state={token:'expired-token',me:'owner@example.test',dirty:true};
 const context={state,API:'/api/v2',FROM_PAGE:{'X-Requested-With':'XMLHttpRequest'},readJson:JSON.parse,$:()=>null,document:{body:{append(){}}},location:{origin:'https://desk.example'},window:{open(){}},showExpiry(){},toast:(...args)=>toasts.push(args),fetch:async()=>({ok:true,text:async()=>JSON.stringify({token:'fresh-token',user:{email}})}),h:(tag,attrs={},...children)=>{const node={tag,attrs,children,focus(){},replaceChildren(){}};nodes.push(node);return node;}};
 vm.createContext(context);vm.runInContext(app.slice(app.indexOf('// expiry:start'),app.indexOf('// expiry:end')),context);vm.runInContext(app.slice(app.indexOf('function signInPanel('),app.indexOf('// Reloading or closing')),context);
 context.signInPanel('access',unknown);return{state,toasts,continue:()=>nodes.find(n=>n.tag==='button'&&n.children[0]==='I’m signed in — continue').attrs.onclick(),nodes};
}
test('reconnecting after Access and Desk expire renews the old tab without resending its edit',async()=>{
 const c=recoveryPanel();await c.continue();assert.equal(c.state.token,'fresh-token');assert.equal(c.state.dirty,true);assert.match(c.toasts[0][0],/changes are still here/);
});
test('reconnecting with another identity cannot submit the old tab draft as that user',async()=>{
 const c=recoveryPanel({email:'other@example.test'});await c.continue();assert.equal(c.state.token,'expired-token');assert.equal(c.toasts.length,0);assert(c.nodes.some(n=>/same email/.test(n.textContent??'')));
});
test('reconnecting after a lost job result still requires checking history before retrying',async()=>{
 const c=recoveryPanel({unknown:true});await c.continue();assert.match(c.toasts[0][0],/result is still unknown/);assert.equal(c.toasts[0][1].stay,true);
});
test('About publishing propagates an expired session to the shared recovery panel',async()=>{
 let publish;
 const lost=Object.assign(Error('expired'),{signin:'desk'});
 const context={state:{publicB:true},PAGES:{about:{fields:[]}},call:async method=>{if(method==='GET')return{fields:{},revision:3};throw lost;},h:()=>({}),main(){},topBar(){},viewOnSite(){},writer:fn=>{publish=fn;},PLAN:{publish:{}},readForm:()=>({}),check:()=>[],showProblems(){},screenMark:()=>()=>true,serverProblems:()=>[],toast(){},track(){}};
 vm.createContext(context);vm.runInContext(app.slice(app.indexOf('async function openPage('),app.indexOf('// ---------- Site wording:')),context);await context.openPage('about');await assert.rejects(publish(),e=>e===lost);
});
