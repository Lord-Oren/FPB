import test from 'node:test';
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {mkdtemp,mkdir,copyFile,writeFile,rm} from 'node:fs/promises';
import {generateKeyPair,SignJWT,createLocalJWKSet,exportJWK} from 'jose';
import {createHosted} from '../editor/hosted.mjs';
import {accessVerifier} from '../editor/backend/access.mjs';
import {deploymentConfig} from '../hosting/config.mjs';

test('verified sign-in expiry and isolated public Desk entry',async t=>{
 const root=await mkdtemp('/tmp/fpb-entry-');let app,saved;
 try{
  await mkdir(root+'/src/data',{recursive:true});
  for(const name of ['site-content.json','case-studies-public.json'])await copyFile(new URL('../src/data/'+name,import.meta.url),root+'/src/data/'+name);
  const issuer='https://fixture.cloudflareaccess.com',audience='fixture';
  const {privateKey,publicKey}=await generateKeyPair('RS256');
  const exp=Math.floor(Date.now()/1000)+604800;
  const sign=(expires=exp,claims={})=>new SignJWT({email:'owner@example.test',...claims}).setProtectedHeader({alg:'RS256',kid:'test'}).setIssuedAt().setIssuer(issuer).setAudience(audience).setSubject('owner').setExpirationTime(expires).sign(privateKey);
  const jwt=await sign();
  const verify=accessVerifier({issuer,audience,emails:['owner@example.test'],keySet:createLocalJWKSet({keys:[{...await exportJWK(publicKey),kid:'test'}]})});
  app=await createHosted({root,port:0,store:{load:async()=>saved,save:async value=>{saved=structuredClone(value)},close:async()=>{}},verify,testers:['owner@example.test'],sessionSeconds:604800,config:deploymentConfig({POND_PUBLIC_SITE:'true',POND_PUBLIC_B:'true'}),builder:async(_root,folder,id)=>{for(const v of ['a','b']){await mkdir(folder+'/releases/'+id+'/'+v,{recursive:true});await writeFile(folder+'/releases/'+id+'/'+v+'/index.html','<!doctype html><title>Fixture</title>');}}});
  const desk='desk.frogpondboys.com',publicHost='frogpondboys.com';
  const req=(host,url,headers={},method='GET')=>new Promise((resolve,reject)=>{
   const q=request({hostname:'127.0.0.1',port:app.server.address().port,path:url,method,headers:{Host:host,'X-Forwarded-Proto':'https',...headers}},res=>{const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode,headers:res.headers})));});q.on('error',reject);q.end();
  });
  await t.test('expiry comes from the verified JWT, never a client header',async()=>{
   const res=await req(desk,'/api/v2/session',{'Cf-Access-Jwt-Assertion':jwt,'X-Signed-In-Until':'2099-01-01T00:00:00Z'});assert.equal(res.status,200);const data=await res.json();assert.equal(data.signedInUntil,new Date(exp*1000).toISOString());assert(Number.isFinite(Date.parse(data.editorSessionUntil)));assert(Number.isFinite(Date.parse(data.serverTime)));assert(!JSON.stringify(data).includes(jwt));
  });
  await t.test('expired, forged and service tokens never receive a session',async()=>{
   for(const token of [await sign(1),jwt.slice(0,-8)+'forgedxx',await sign(exp,{type:'service'})])assert.equal((await req(desk,'/api/v2/session',{'Cf-Access-Jwt-Assertion':token})).status,403);
  });
  await t.test('only the exact public entry redirects to the fixed private Desk',async()=>{
   for(const path of ['/desk','/desk/','/desk?next=https://untrusted.example']){const res=await req(publicHost,path);assert.equal(res.status,302);assert.equal(res.headers.get('location'),'https://desk.frogpondboys.com/v2/');}
   assert.equal((await req(publicHost,'/desk',{},'POST')).status,404);
   assert.equal((await req('preview.frogpondboys.com','/desk')).status,404);
  });
  await t.test('the public logo is a real image, without authentication or data',async()=>{
   const res=await req(publicHost,'/desk-logo.webp');assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/webp');assert.equal(Buffer.from(await res.arrayBuffer()).subarray(8,12).toString(),'WEBP');assert.equal((await req(publicHost,'/desk-logo.webp',{},'HEAD')).status,200);
  });
  await t.test('public entry does not open editor assets, APIs, forms or origin',async()=>{
   for(const route of ['/api/v2/session','/v2/','/desk/api/v2/session','/desk/../api/v2/session','/desk-logo.webp/../api/v2/session'])assert.equal((await req(publicHost,route)).status,404,route);
   for(const route of ['/api/v2/forms/contact','/api/v2/forms/join'])assert.equal((await req(publicHost,route,{},'POST')).status,404);
   assert.equal((await req(desk,'/v2/')).status,403);assert.equal((await req('untrusted.example','/desk')).status,403);
  });
 }finally{await app?.close();await rm(root,{recursive:true,force:true});}
});
