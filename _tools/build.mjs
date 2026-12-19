// Builds www/ for a teacher tool app from src/ (see sync.mjs). Run from the tool's app folder: npm run build
//  - keeps site paths, so www/<dir>/index.html is the tool and www/index.html just opens it
//  - removes the website menu and header links, adds the app layer (_app/shim.js, _app/app.css)
//  - swaps Google Fonts and CDN libraries for bundled copies, so the app works offline
//  - applies the app-only text replacements listed in tools.json (share links point to the website)
import fs from 'node:fs'; import path from 'node:path';
const app=process.cwd(), tools=import.meta.dirname, nm=path.join(app,'node_modules');
const id=JSON.parse(fs.readFileSync(path.join(app,'package.json'),'utf8')).name;
const cfg=JSON.parse(fs.readFileSync(path.join(tools,'tools.json'),'utf8'))[id];
const src=path.join(app,'src'), www=path.join(app,'www'), dir=cfg.dir;
const fail=m=>{ throw new Error(id+': '+m); };
if(!fs.existsSync(path.join(src,dir,'index.html'))) fail('src/'+dir+'/index.html is missing. Run: node ../_tools/sync.mjs <site folder>');

fs.rmSync(www,{recursive:true,force:true});
fs.cpSync(src,www,{recursive:true,filter:f=>!/(manifest\.webmanifest|_redirects)$/.test(f)});
fs.mkdirSync(path.join(www,'_app','fonts'),{recursive:true});
fs.mkdirSync(path.join(www,'_app','vendor'),{recursive:true});
fs.copyFileSync(path.join(tools,'shim.js'),path.join(www,'_app','shim.js'));
fs.copyFileSync(path.join(tools,'app.css'),path.join(www,'_app','app.css'));

const toolFiles=[]; const walk=d=>{ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.isDirectory()) walk(p); else if(/\.(html?|js|css)$/.test(f.name)) toolFiles.push(p); } };
walk(path.join(www,dir));

// 1. app-only replacements (each must match, so a website change can't silently break them)
for(const [from,to] of cfg.replace||[]){
  let n=0; for(const f of toolFiles){ const t=fs.readFileSync(f,'utf8'); if(t.includes(from)){ n+=t.split(from).length-1; fs.writeFileSync(f,t.split(from).join(to)); } }
  if(!n) fail('replacement not found (the website code changed): '+from);
}
// 1b. page navigations (location.href = ...) go through the app layer, so website pages open outside the app
const allFiles=[]; const walkAll=d=>{ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.isDirectory()){ if(f.name!=='_app') walkAll(p); } else if(/\.(html?|js)$/.test(f.name)) allFiles.push(p); } };
walkAll(www);
for(const f of allFiles){
  let t=fs.readFileSync(f,'utf8'); const before=t;
  t=t.replace(/location\.href\s*=\s*('\/[^']*'|"\/[^"]*")/g,'AYHApp.go($1)');   // location.href='/page/'
  t=t.replace(/location\.href\s*=\s*url\b/g,'AYHApp.go(url)');                    // ayh-bridge.js
  if(t!==before) fs.writeFileSync(f,t);
}
// 2. CDN libraries -> bundled copies
for(const [url,mod] of Object.entries(cfg.vendor||{})){
  const name=path.basename(mod), local='/_app/vendor/'+name; let n=0;
  fs.copyFileSync(path.join(nm,mod),path.join(www,'_app','vendor',name));
  for(const f of toolFiles){ const t=fs.readFileSync(f,'utf8'); if(t.includes(url)){ n++; fs.writeFileSync(f,t.split(url).join(local)); } }
  if(!n) fail('CDN address not found: '+url);
}
// 3. the tool page
const page=path.join(www,dir,'index.html'); let html=fs.readFileSync(page,'utf8');
const fontURLs=[...html.matchAll(/https:\/\/fonts\.googleapis\.com\/css2\?[^"']+/g)].map(m=>m[0].replace(/&amp;/g,'&'));
html=html.replace(/<link rel="preconnect" href="https:\/\/fonts\.g[^>]*>\s*/g,'');
html=html.replace(/<link[^>]*href="https:\/\/fonts\.googleapis\.com[^>]*>/g,'');
html=html.replace(/<link rel="manifest"[^>]*>\s*/g,'');
html=html.replace(/<nav class="ayh-nav"[\s\S]*?<\/nav>\s*/,'');                       // website menu
html=html.replace(/<header class="ayh-top">[\s\S]*?<\/header>\s*/,'');               // website header (the tool has its own title bar)
html=html.replace(/<script src="\/courses\/assets\/ayh-mobile\.js[^"]*"><\/script>\s*/,'');
html=html.replace(/<meta name="viewport" content="([^"]*)"/, (m,c)=>`<meta name="viewport" content="${c.includes('viewport-fit')?c:c+',viewport-fit=cover'}"`);
const local=['/'+dir+'/','/_app/', ...['courses','hub'].filter(d=>fs.existsSync(path.join(src,d,'assets'))).map(d=>'/'+d+'/assets/'), ...(cfg.extra||[])];
const head=`<script>window.AYH_APP_LOCAL=${JSON.stringify(local)};</script>
<script src="/_app/shim.js"></script>
<link rel="stylesheet" href="/_app/fonts/fonts.css">
<link rel="stylesheet" href="/_app/app.css">
<script>document.documentElement.classList.add('ayh-noheader')</script>
`;
html=html.replace(/(<meta charset="utf-8">)/i, '$1\n'+head);
if(!html.includes('/_app/shim.js')) fail('could not add the app layer (no <meta charset="utf-8">)');
if(/class="ayh-nav"|class="ayh-top"|ayh-mobile\.js|fonts\.googleapis/.test(html)) fail('website menu or Google Fonts left in the page');
fs.writeFileSync(page,html);
for(const f of toolFiles){ const t=fs.readFileSync(f,'utf8'); if(/cdnjs\.cloudflare|fonts\.googleapis|www\.gstatic/.test(t)) fail('web-only reference left in '+path.relative(www,f)); }

// 4. fonts from the Google Fonts address -> bundled @fontsource files
let css='';
const subsets={latin:'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD','latin-ext':'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'};
for(const u of fontURLs) for(const fam of new URL(u).searchParams.getAll('family')){
  const [name,spec='']=fam.split(':'); const pkg=name.toLowerCase().replace(/ /g,'-');
  const weights=spec? spec.split('@')[1].split(';').map(t=>+t.split(',').pop().split('..').pop()) : [400];
  const files=path.join(nm,'@fontsource',pkg,'files'); if(!fs.existsSync(files)) fail('font package @fontsource/'+pkg+' is not installed');
  for(const w of weights) for(const [sub,range] of Object.entries(subsets)){
    const f=path.join(files,`${pkg}-${sub}-${w}-normal.woff2`); if(!fs.existsSync(f)) continue;
    const out=`${pkg}-${sub}-${w}.woff2`; fs.copyFileSync(f,path.join(www,'_app','fonts',out));
    css+=`@font-face{font-family:"${name}";font-style:normal;font-weight:${w};font-display:swap;src:url(${out}) format("woff2");unicode-range:${range}}\n`;
  }
}
fs.writeFileSync(path.join(www,'_app','fonts','fonts.css'),css);
// 5. the app's start page opens the tool
fs.writeFileSync(path.join(www,'index.html'),`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${cfg.name}</title></head><body style="background:#151F2C"><script>location.replace('/${dir}/index.html'+location.search+location.hash)</script></body></html>`);
console.log(id+': www ready ('+fontURLs.length+' font sets, '+Object.keys(cfg.vendor||{}).length+' bundled libraries)');
