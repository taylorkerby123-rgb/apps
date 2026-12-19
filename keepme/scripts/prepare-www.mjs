// Builds www/ from src/ (a copy of ateyourhomework.com/keepme): swaps web-only pieces for app ones.
//  - Google Fonts -> bundled font files (works offline)
//  - /courses/assets/ayh-config.js -> a local copy (the site's shared Firebase settings)
//  - adds fb.js (bundled Firebase) before the data layer
import fs from 'node:fs'; import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'), src=path.join(root,'src'), www=path.join(root,'www'), nm=path.join(root,'node_modules');
fs.rmSync(www,{recursive:true,force:true});
fs.cpSync(src,www,{recursive:true,filter:f=>!/(readme\.txt|sw\.js|manifest\.webmanifest)$/.test(f)});
let html=fs.readFileSync(path.join(www,'index.html'),'utf8');
const swap=(a,b)=>{ if(!html.includes(a)) throw new Error('index.html changed, not found: '+a); html=html.replace(a,b); };
html=html.replace(/<link rel="preconnect"[^>]*>\s*<link rel="preconnect"[^>]*>\s*<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/,'<link rel="stylesheet" href="fonts/fonts.css">');
html=html.replace(/<link rel="manifest"[^>]*>\s*/,'');
swap('<script src="/courses/assets/ayh-config.js"></script>','<script src="ayh-config.js"></script>');
html=html.replace(/<script src="\/courses\/assets\/ayh-carry\.js"><\/script>\s*/,''); // website-only: hand-offs arriving from the apps
swap('<script src="native.js"></script>','<script src="native.js"></script>\n<script src="fb.js"></script>');
if(/fonts\.googleapis|gstatic|src="\//.test(html)) throw new Error('web-only reference left in index.html');
fs.writeFileSync(path.join(www,'index.html'),html);
// fonts: latin subsets only (plus latin-ext for Spanish accents)
const fonts=[['press-start-2p','Press Start 2P',[400]],['vt323','VT323',[400]],['titan-one','Titan One',[400]],['nunito','Nunito',[400,700,800]],['inter','Inter',[400,500,600,700,800]]];
fs.mkdirSync(path.join(www,'fonts'),{recursive:true});
let css='';
for(const [pkg,fam,ws] of fonts) for(const w of ws) for(const sub of ['latin','latin-ext']){
  const f=path.join(nm,'@fontsource',pkg,'files',`${pkg}-${sub}-${w}-normal.woff2`); if(!fs.existsSync(f)) continue;
  const out=`${pkg}-${sub}-${w}.woff2`; fs.copyFileSync(f,path.join(www,'fonts',out));
  const range=sub==='latin'?'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD':'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
  css+=`@font-face{font-family:"${fam}";font-style:normal;font-weight:${w};font-display:swap;src:url(${out}) format("woff2");unicode-range:${range}}\n`;
}
fs.writeFileSync(path.join(www,'fonts','fonts.css'),css);
console.log('www ready');
