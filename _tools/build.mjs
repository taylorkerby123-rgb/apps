// Builds www/ for a teacher tool app from src/ (see sync.mjs). Run from the tool's app folder: npm run build
//  - keeps site paths, so www/<dir>/index.html is the tool and www/index.html opens it (or shows the
//    launcher, tools.json "launcher"); www/index.html also forwards folder addresses like /rollcall/
//    to their index.html, because the app serves its start page for any address without a file name
//  - "dirs": apps with several pages; "firebase": bundles Firebase with native Google/Apple sign-in;
//    "siteOrigin": links built from location.origin/host point to ateyourhomework.com
//  - removes the website menu and header links, adds the app layer (_app/shim.js, _app/app.css)
//  - swaps Google Fonts and CDN libraries for bundled copies, so the app works offline
//  - applies the app-only text replacements listed in tools.json (share links point to the website)
import fs from 'node:fs'; import path from 'node:path';
const app=process.cwd(), tools=import.meta.dirname, nm=path.join(app,'node_modules');
const id=JSON.parse(fs.readFileSync(path.join(app,'package.json'),'utf8')).name;
const cfg=JSON.parse(fs.readFileSync(path.join(tools,'tools.json'),'utf8'))[id];
const src=path.join(app,'src'), www=path.join(app,'www'), dirs=cfg.dirs||[cfg.dir], dir=dirs[0];
const fail=m=>{ throw new Error(id+': '+m); };
for(const d of dirs) if(!fs.existsSync(path.join(src,d))) fail('src/'+d+' is missing. Run: node ../_tools/sync.mjs <site folder>');

fs.rmSync(www,{recursive:true,force:true});
fs.cpSync(src,www,{recursive:true,filter:f=>!/(manifest\.webmanifest|_redirects)$/.test(f)});
fs.mkdirSync(path.join(www,'_app','fonts'),{recursive:true});
fs.mkdirSync(path.join(www,'_app','vendor'),{recursive:true});
fs.copyFileSync(path.join(tools,'shim.js'),path.join(www,'_app','shim.js'));
fs.copyFileSync(path.join(tools,'app.css'),path.join(www,'_app','app.css'));

const toolFiles=[]; const walk=d=>{ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.isDirectory()) walk(p); else if(/\.(html?|js|css)$/.test(f.name)) toolFiles.push(p); } };
for(const d of dirs) walk(path.join(www,d));
const pages=toolFiles.filter(f=>path.basename(f)==='index.html');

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
  if(cfg.siteOrigin){ // share links, QR codes and "go to ..." text point to the website, not the app
    t=t.replace(/\blocation\.origin\b/g,"'https://ateyourhomework.com'").replace(/\blocation\.host\b/g,"'ateyourhomework.com'");
  }
  if(t!==before) fs.writeFileSync(f,t);
}
// 1c. Firebase with native sign-in (fb-entry.js) for tools with accounts
if(cfg.firebase){
  const esbuild=await import(path.join(nm,'esbuild','lib','main.js'));
  await (esbuild.default||esbuild).build({entryPoints:[path.join(tools,'fb-entry.js')], bundle:true, format:'iife', minify:true,
    nodePaths:[nm], outfile:path.join(www,'_app','fb.js'), logLevel:'warning'});
}
// 2. CDN libraries -> bundled copies
for(const [url,mod] of Object.entries(cfg.vendor||{})){
  const name=path.basename(mod), local='/_app/vendor/'+name; let n=0;
  fs.copyFileSync(path.join(nm,mod),path.join(www,'_app','vendor',name));
  for(const f of allFiles){ const t=fs.readFileSync(f,'utf8'); if(t.includes(url)){ n++; fs.writeFileSync(f,t.split(url).join(local)); } }
  if(!n) fail('CDN address not found: '+url);
}
// 3. the pages
const local=[...dirs.map(d=>'/'+d+'/'),'/_app/', ...['courses','hub'].filter(d=>fs.existsSync(path.join(src,d,'assets'))).map(d=>'/'+d+'/assets/'), ...(cfg.extra||[])];
const fontURLs=[];
// Google Fonts @import inside any stylesheet (e.g. hub.css): bundle those fonts too
const cssFiles=[]; const walkCss=d=>{ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.isDirectory()){ if(f.name!=='_app') walkCss(p); } else if(f.name.endsWith('.css')) cssFiles.push(p); } };
walkCss(www);
for(const f of cssFiles) {
  const t=fs.readFileSync(f,'utf8'); const re=/@import\s+url\(\s*['"]?(https:\/\/fonts\.googleapis\.com\/css2\?[^'")]+)['"]?\s*\)\s*;?/g;
  if(re.test(t)){ fontURLs.push(...[...t.matchAll(re)].map(m=>m[1].replace(/&amp;/g,'&'))); fs.writeFileSync(f,t.replace(re,'')); }
}
for(const page of pages){
  let html=fs.readFileSync(page,'utf8');
  fontURLs.push(...[...html.matchAll(/https:\/\/fonts\.googleapis\.com\/css2\?[^"']+/g)].map(m=>m[0].replace(/&amp;/g,'&')));
  html=html.replace(/<link rel="preconnect" href="https:\/\/fonts\.g[^>]*>\s*/g,'');
  html=html.replace(/<link[^>]*href="https:\/\/fonts\.googleapis\.com[^>]*>/g,'');
  html=html.replace(/<link rel="manifest"[^>]*>\s*/g,'');
  html=html.replace(/<link rel="(?:icon|apple-touch-icon|shortcut icon)"[^>]*>\s*/g,'');   // the app has its own icon
  html=html.replace(/<nav class="ayh-nav"[\s\S]*?<\/nav>\s*/,'');                       // website menu
  html=html.replace(/<header class="ayh-top">[\s\S]*?<\/header>\s*/,'');               // website header (the tool has its own title bar)
  html=html.replace(/<script src="\/courses\/assets\/ayh-mobile\.js[^"]*"><\/script>\s*/,'');
  html=html.replace(/<meta name="viewport" content="([^"]*)"/, (m,c)=>`<meta name="viewport" content="${c.includes('viewport-fit')?c:c+',viewport-fit=cover'}"`);
  const head=`<script>window.AYH_APP_LOCAL=${JSON.stringify(local)};</script>
<script src="/_app/shim.js"></script>
${cfg.firebase?'<script src="/_app/fb.js"></script>\n':''}<link rel="stylesheet" href="/_app/fonts/fonts.css">
<link rel="stylesheet" href="/_app/app.css">
<script>document.documentElement.classList.add('ayh-noheader')</script>
`;
  html=html.replace(/(<meta charset="utf-8">)/i, '$1\n'+head);
  const rel=path.relative(www,page);
  if(!html.includes('/_app/shim.js')) fail('could not add the app layer to '+rel+' (no <meta charset="utf-8">)');
  if(/class="ayh-nav"|class="ayh-top"|ayh-mobile\.js|fonts\.googleapis/.test(html.replace(/<script[\s\S]*?<\/script>/g,''))) fail('website menu or Google Fonts left in '+rel); // (a header drawn by script is hidden by app.css)
  fs.writeFileSync(page,html);
}
const everyFile=[]; const walkEvery=d=>{ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.isDirectory()){ if(f.name!=='_app') walkEvery(p); } else if(/\.(html?|js|css)$/.test(f.name)) everyFile.push(p); } };
walkEvery(www);
for(const f of everyFile){ const t=fs.readFileSync(f,'utf8'); if(/cdnjs\.cloudflare|fonts\.googleapis/.test(t)) fail('web-only reference left in '+path.relative(www,f));
  if(!cfg.firebase && /www\.gstatic/.test(t)) fail('Firebase is loaded from the web in '+path.relative(www,f)+'; set "firebase": true'); }

// 4. fonts from the Google Fonts address -> bundled @fontsource files
let css='';
const subsets={latin:'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD','latin-ext':'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'};
const fontDone=new Set();
for(const u of new Set(fontURLs)) for(const fam of new URL(u).searchParams.getAll('family')){
  const [name,spec='']=fam.split(':'); const pkg=name.toLowerCase().replace(/ /g,'-');
  // "ital,wght@0,500;1,500" -> [style, weight] pairs; "opsz,wght@12..96,600" -> the last number is the weight
  const axes=spec? spec.split('@')[0].split(',') : [];
  const styles=spec? spec.split('@')[1].split(';').map(t=>{ const v=t.split(','); return [axes[0]==='ital'&&v[0]==='1'?'italic':'normal', +v.pop().split('..').pop()]; }) : [['normal',400]];
  const files=path.join(nm,'@fontsource',pkg,'files'); if(!fs.existsSync(files)) fail('font package @fontsource/'+pkg+' is not installed');
  for(const [st,w] of styles) for(const [sub,range] of Object.entries(subsets)){
    const f=path.join(files,`${pkg}-${sub}-${w}-${st}.woff2`); if(!fs.existsSync(f)) continue;
    const out=`${pkg}-${sub}-${w}${st==='italic'?'-italic':''}.woff2`; if(fontDone.has(out)) continue; fontDone.add(out); fs.copyFileSync(f,path.join(www,'_app','fonts',out));
    css+=`@font-face{font-family:"${name}";font-style:${st};font-weight:${w};font-display:swap;src:url(${out}) format("woff2");unicode-range:${range}}\n`;
  }
}
fs.writeFileSync(path.join(www,'_app','fonts','fonts.css'),css);
// 5. the app's start page: forward folder addresses to their index.html, then open the tool or show the launcher
const pageDirs=pages.map(p=>'/'+path.relative(www,path.dirname(p)).split(path.sep).join('/')+'/');
const router=`<script>(function(){var p=location.pathname,d=p.charAt(p.length-1)==='/'?p:p+'/',known=${JSON.stringify(pageDirs)};
if(p!=='/'&&p!=='/index.html'&&known.indexOf(d)>=0){location.replace(d+'index.html'+location.search+location.hash);return;}
${cfg.launcher?'':`location.replace('/${dir}/index.html'+location.search+location.hash);`}})();</script>`;
const L=cfg.launcher;
const launcher=!L?'':`<main class="l"><img class="logo" src="/_app/launcher-icon.png" alt=""><h1>${L.title}</h1><p class="sub">${L.subtitle}</p>
${L.items.map(it=>`<a class="card" href="/${it.dir}/index.html"><span class="ic">${it.emoji}</span><span><b>${it.label}</b><small>${it.hint}</small></span></a>`).join('\n')}
</main>`;
fs.writeFileSync(path.join(www,'index.html'),`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${cfg.name}</title>
${router}
<link rel="stylesheet" href="/_app/fonts/fonts.css">
<style>html,body{margin:0;min-height:100%;background:#151F2C;color:#F4EEDF;font-family:"IBM Plex Sans",system-ui,sans-serif}
.l{max-width:520px;margin:0 auto;padding:calc(env(safe-area-inset-top) + 36px) 22px calc(env(safe-area-inset-bottom) + 28px);text-align:center}
.logo{width:96px;height:96px;border-radius:22px}h1{font-family:"Bricolage Grotesque",system-ui,sans-serif;font-size:30px;margin:16px 0 6px}
.sub{margin:0 auto 26px;max-width:22em;opacity:.8;line-height:1.45}
.card{display:flex;align-items:center;gap:16px;text-align:left;text-decoration:none;color:inherit;background:#1F2B3B;border:1px solid #2E3D52;border-radius:18px;padding:18px 18px;margin:0 0 14px}
.card:active{background:#26364B}.ic{font-size:30px;width:44px;text-align:center}.card b{display:block;font-size:19px;font-family:"Bricolage Grotesque",system-ui,sans-serif}
.card small{display:block;opacity:.75;margin-top:3px;font-size:14.5px;line-height:1.35}
.sub,.card small,h1{text-wrap:balance}</style></head>
<body>${launcher}</body></html>`);
if(L) fs.copyFileSync(path.join(app,'assets','icon-only.png'),path.join(www,'_app','launcher-icon.png'));
console.log(id+': www ready ('+pages.length+' pages, '+new Set(fontURLs).size+' font sets, '+Object.keys(cfg.vendor||{}).length+' bundled libraries)');
