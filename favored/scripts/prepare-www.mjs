// Builds www/ from src/index.html: injects the Firebase config and swaps CDN assets for bundled local copies so the app works offline.
import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),www=path.join(root,'www'),nm=path.join(root,'node_modules');
fs.mkdirSync(path.join(www,'fonts'),{recursive:true});
const cfg=JSON.parse(fs.readFileSync(path.join(root,'firebase.config.json'),'utf8'));
let html=fs.readFileSync(path.join(root,'src/index.html'),'utf8');
html=html.replace('window.FAVORED_FIREBASE=null; /* FIREBASE_CONFIG */','window.FAVORED_FIREBASE='+JSON.stringify(cfg)+';');
html=html.replace(/<link rel="preconnect"[^>]*>\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/,'<link rel="stylesheet" href="fonts/fonts.css">');
html=html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.2/Sortable.min.js"></script>','<script src="Sortable.min.js"></script>');
if(html.includes('fonts.googleapis')||html.includes('cdnjs'))throw new Error('CDN reference left in index.html');
fs.writeFileSync(path.join(www,'index.html'),html);
fs.copyFileSync(path.join(nm,'sortablejs/Sortable.min.js'),path.join(www,'Sortable.min.js'));
// fonts: latin subsets only
const fonts=[['permanent-marker','Permanent Marker',400,'latin-400-normal'],['caveat','Caveat',500,'latin-500-normal'],['caveat','Caveat',700,'latin-700-normal'],['inter','Inter',400,'latin-400-normal'],['inter','Inter',500,'latin-500-normal'],['inter','Inter',600,'latin-600-normal'],['inter-tight','Inter Tight',700,'latin-700-normal']];
let css='';
for(const [pkg,fam,w,file] of fonts){const src=path.join(nm,'@fontsource',pkg,'files',`${pkg}-${file}.woff2`);const out=`${pkg}-${w}.woff2`;fs.copyFileSync(src,path.join(www,'fonts',out));css+=`@font-face{font-family:"${fam}";font-style:normal;font-weight:${w};font-display:swap;src:url(${out}) format("woff2")}\n`}
fs.writeFileSync(path.join(www,'fonts','fonts.css'),css);
console.log('www ready');
