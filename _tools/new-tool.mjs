// Creates the app folder for a teacher tool listed in tools.json:  node _tools/new-tool.mjs <id>   (run from the repo root)
// Then:  cd <id> && npm install && node ../_tools/sync.mjs <site folder> && npm run build && npx capacitor-assets generate --ios && npx cap sync ios
import fs from 'node:fs'; import path from 'node:path';
const id=process.argv[2], root=path.resolve(import.meta.dirname,'..'), tools=import.meta.dirname;
const cfg=JSON.parse(fs.readFileSync(path.join(tools,'tools.json'),'utf8'))[id];
if(!cfg) throw new Error('Add '+id+' to _tools/tools.json first');
const app=path.join(root,id), bundle='com.ateyourhomework.'+id;
fs.mkdirSync(app,{recursive:true});
const pkg=JSON.parse(fs.readFileSync(path.join(tools,'package.template.json'),'utf8')); pkg.name=id;
if(cfg.firebase){ // accounts: Firebase bundled with native Google and Apple sign-in (fb-entry.js)
  Object.assign(pkg.dependencies,{'firebase':'^12.19.0','@capacitor-firebase/authentication':'^8.2.0'});
  Object.assign(pkg.devDependencies,{'esbuild':'^0.28.2'});
}
fs.writeFileSync(path.join(app,'package.json'),JSON.stringify(pkg,null,2)+'\n');
fs.writeFileSync(path.join(app,'capacitor.config.json'),JSON.stringify({
  appId:bundle, appName:cfg.name, webDir:'www',
  ios:{contentInset:'never', backgroundColor:'#151F2C', scheme:cfg.name.replace(/\W/g,'')},
  plugins:{SplashScreen:{launchShowDuration:600, backgroundColor:'#151F2C', showSpinner:false},
    ...(cfg.firebase?{FirebaseAuthentication:{skipNativeAuth:true, providers:['google.com','apple.com']}}:{})},
  ...(cfg.firebase?{experimental:{ios:{spm:{swiftToolsVersion:'6.1', packageTraits:{'@capacitor-firebase/authentication':['Google']},
    packageOptions:{'@capacitor-firebase/authentication':{symlink:true}}}}}}:{})
},null,2)+'\n');
fs.writeFileSync(path.join(app,'.gitignore'),'node_modules\nwww\nios/App/CapApp-SPM/symlinks\n');
fs.cpSync(path.join(tools,cfg.firebase?'ios-template-firebase':'ios-template'),path.join(app,'ios'),{recursive:true});
for(const f of ['ios/App/App.xcodeproj/project.pbxproj', ...(cfg.firebase?['ios/App/App/GoogleService-Info.plist']:[])]){
  const p=path.join(app,f); fs.writeFileSync(p,fs.readFileSync(p,'utf8').split('__BUNDLE_ID__').join(bundle)); }
const plist=path.join(app,'ios/App/App/Info.plist');
const usage=Object.entries(cfg.plist||{}).map(([k,v])=>`<key>${k}</key>\n\t<string>${v}</string>`).join('\n\t');
fs.writeFileSync(plist,fs.readFileSync(plist,'utf8').replace('__DISPLAY_NAME__',cfg.name).replace('<!-- __USAGE_STRINGS__ -->',usage||''));
console.log('created '+id+'/ ('+bundle+')');
