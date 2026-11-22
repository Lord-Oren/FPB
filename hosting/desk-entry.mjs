// Public, data-free entry points. Never serve editor assets or APIs from these routes.
import {readFile} from 'node:fs/promises';
const logo=await readFile(new URL('../src/assets/logos/badge-green.webp',import.meta.url));
export function deskEntry(req,res,pathname,deskHost){
 if(!['GET','HEAD'].includes(req.method))return false;
 if(pathname==='/desk'||pathname==='/desk/'){
  // The welcome screen will replace only this redirect in the next UI release.
  res.writeHead(302,{'Location':'https://'+deskHost+'/v2/','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"});res.end();return true;
 }
 if(pathname==='/desk-logo.webp'){
  res.writeHead(200,{'Content-Type':'image/webp','Content-Length':logo.length,'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"});res.end(req.method==='HEAD'?undefined:logo);return true;
 }
 return false;
}
