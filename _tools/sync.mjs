// Copies a teacher tool from the website repo into this app's src/ folder, keeping site paths:
//   src/<dir>/...            the tool itself (site/<dir>)
//   src/courses/assets/..., src/hub/assets/...   only the shared site files the tool actually uses (found by scanning)
// Run from the tool's app folder:  node ../_tools/sync.mjs /path/to/ateyourhomework/site
import fs from 'node:fs'; import path from 'node:path';
const app=process.cwd(), id=JSON.parse(fs.readFileSync(path.join(app,'package.json'),'utf8')).name;
const cfg=JSON.parse(fs.readFileSync(path.join(import.meta.dirname,'tools.json'),'utf8'))[id];
if(!cfg) throw new Error('No entry for '+id+' in _tools/tools.json');
const site=path.resolve(process.argv[2]||'../../ateyourhomework/site');
const src=path.join(app,'src');
fs.rmSync(src,{recursive:true,force:true});
for(const d of cfg.dirs||[cfg.dir]) fs.cpSync(path.join(site,d), path.join(src,d), {recursive:true});

// follow /courses/assets/... and /hub/assets/... references (in html, js, css) until nothing new turns up
const seen=new Set(), queue=[];
const scan=file=>{
  const t=fs.readFileSync(file,'utf8');
  for(const m of t.matchAll(/\/(?:courses|hub)\/assets\/[A-Za-z0-9_./-]+/g)){
    const rel=m[0].replace(/[.,]+$/,''); if(seen.has(rel)) continue; seen.add(rel); queue.push(rel);
  }
  // relative url(...) inside a shared css file
  if(file.endsWith('.css') && /[\\/](courses|hub)[\\/]/.test(file)){
    for(const m of t.matchAll(/url\(\s*['"]?(?!data:|https?:|\/)([^'")?#]+)/g)){
      const abs='/'+path.relative(src, path.resolve(path.dirname(file), m[1])).split(path.sep).join('/');
      if(!seen.has(abs)){ seen.add(abs); queue.push(abs); }
    }
  }
};
const walk=d=>{ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.isDirectory()) walk(p); else if(/\.(html?|js|css|json)$/.test(f.name)) scan(p); } };
walk(src);
for(const rel of cfg.extra||[]){ seen.add(rel); queue.push(rel); } // other site files the tool loads (tools.json 'extra')
while(queue.length){
  const rel=queue.shift(), from=path.join(site,rel), to=path.join(src,rel);
  if(fs.existsSync(from) && fs.statSync(from).isDirectory() && (cfg.extra||[]).includes(rel)){ fs.cpSync(from,to,{recursive:true}); continue; } // a whole folder listed in 'extra'
  if(!fs.existsSync(from) || fs.statSync(from).isDirectory()){ console.warn('  (not a file on the site, skipped) '+rel); continue; }
  fs.mkdirSync(path.dirname(to),{recursive:true}); fs.copyFileSync(from,to);
  if(/\.(css|js)$/.test(rel)) scan(to);
}
console.log(id+': copied site/'+(cfg.dirs||[cfg.dir]).join(', site/')+' and '+[...seen].filter(r=>fs.existsSync(path.join(src,r))).length+' shared files into src/');
