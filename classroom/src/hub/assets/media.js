/* Video recorder and player for video explanations and video discussions */
(function(){
  const H = () => window.AYH_HUB||{};
  function pickType(){
    const types=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4;codecs=avc1,mp4a','video/mp4'];
    if(!window.MediaRecorder) return '';
    return types.find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
  }
  const fmt = s => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');

  /* Opens the recorder. Resolves {blob, seconds, caption} or null if closed. */
  function record({title='Record your video',prompt='',maxSeconds,caption=true,captionLabel='Add a note (optional)'}={}){
    maxSeconds = maxSeconds || H().videoMaxSeconds || 180;
    const maxMB = H().videoMaxMB || 150;
    return new Promise(resolve=>{
      let stream=null, rec=null, chunks=[], timer=null, t0=0, result=null, done=false;
      const stop=()=>{ if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;} clearInterval(timer); };
      const m = UI.modal(`
        <h2 style="margin-right:30px">${UI.esc(title)}</h2>
        ${prompt?`<div class="panel" style="background:var(--paper)"><span class="eyebrow" style="margin-bottom:4px">Prompt</span>${UI.esc(prompt)}</div>`:''}
        <div class="tabs"><button class="on" data-tab="cam">Record with camera</button><button data-tab="file">Upload a video</button></div>
        <div data-pane="cam">
          <div class="vid-box"><video playsinline muted autoplay></video><div class="rec-dot" hidden>REC 0:00</div></div>
          <p class="small muted" style="margin:8px 0 12px">Up to ${fmt(maxSeconds)}. Look at the camera and explain it like you're teaching a friend.</p>
          <div class="btn-row">
            <button class="btn gold" data-act="start">Turn on camera</button>
            <button class="btn danger" data-act="rec" hidden>● Start recording</button>
            <button class="btn" data-act="stop" hidden>■ Stop</button>
            <button class="btn line" data-act="redo" hidden>↺ Record again</button>
          </div>
        </div>
        <div data-pane="file" hidden>
          <div class="field"><input type="file" accept="video/*" capture="user"></div>
          <p class="help">On a phone this opens the camera. Files up to ${maxMB} MB.</p>
          <video controls playsinline style="width:100%;border-radius:12px;background:#000;display:none;margin-top:10px"></video>
        </div>
        ${caption?`<div class="field" style="margin-top:16px"><label class="f">${UI.esc(captionLabel)}</label><textarea data-cap style="min-height:70px"></textarea></div>`:''}
        <div class="btn-row" style="margin-top:14px;justify-content:flex-end"><button class="btn" data-act="use" disabled>Post video</button></div>
      `,{wide:false,onClose:()=>{stop(); if(!done) resolve(null);}});
      const v=m.querySelector('[data-pane=cam] video'), dot=m.querySelector('.rec-dot');
      const b=a=>m.querySelector(`[data-act=${a}]`);
      const show=(...names)=>['start','rec','stop','redo'].forEach(n=>b(n).hidden=!names.includes(n));
      const useBtn=b('use');
      m.querySelectorAll('[data-tab]').forEach(tb=>tb.onclick=()=>{
        m.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('on',x===tb));
        m.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==tb.dataset.tab);
        if(tb.dataset.tab==='file'){stop();}
      });
      async function startCam(){
        try{
          stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:'user'},audio:true});
          v.srcObject=stream;v.muted=true;v.controls=false;await v.play().catch(()=>{});
          show('rec');
        }catch(e){
          UI.toast('Camera blocked or not found. Use "Upload a video" instead.',4000);
          m.querySelector('[data-tab=file]').click();
        }
      }
      b('start').onclick=startCam;
      b('rec').onclick=()=>{
        if(!window.MediaRecorder){UI.toast('This browser cannot record. Use "Upload a video".');return;}
        chunks=[];const type=pickType();
        rec=new MediaRecorder(stream,type?{mimeType:type,videoBitsPerSecond:1500000}:undefined);
        rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
        rec.onstop=()=>{
          const blob=new Blob(chunks,{type:(rec.mimeType||type||'video/webm').split(';')[0]});
          const secs=(Date.now()-t0)/1000;
          result={blob,seconds:Math.round(secs)};
          stop();v.srcObject=null;v.src=URL.createObjectURL(blob);v.muted=false;v.controls=true;
          dot.hidden=true;show('redo');useBtn.disabled=false;
        };
        rec.start(1000);t0=Date.now();dot.hidden=false;dot.textContent='REC 0:00';show('stop');
        timer=setInterval(()=>{const s=(Date.now()-t0)/1000;dot.textContent='REC '+fmt(s)+' / '+fmt(maxSeconds);if(s>=maxSeconds)b('stop').click();},250);
      };
      b('stop').onclick=()=>{clearInterval(timer);if(rec&&rec.state!=='inactive')rec.stop();};
      b('redo').onclick=()=>{result=null;useBtn.disabled=true;v.removeAttribute('src');startCam();};
      const fi=m.querySelector('input[type=file]'), fv=m.querySelector('[data-pane=file] video');
      fi.onchange=()=>{
        const f=fi.files[0];if(!f)return;
        if(f.size>maxMB*1024*1024){UI.toast(`That file is over ${maxMB} MB. Try a shorter clip.`,4000);fi.value='';return;}
        fv.src=URL.createObjectURL(f);fv.style.display='block';
        fv.onloadedmetadata=()=>{result={blob:f,seconds:Math.round(fv.duration||0)};};
        result={blob:f,seconds:0};useBtn.disabled=false;
      };
      useBtn.onclick=()=>{
        if(!result)return;done=true;
        const cap=m.querySelector('[data-cap]');
        resolve({...result,caption:cap?cap.value.trim():''});m.close();
      };
    });
  }

  /* Upload a recorded blob. Returns the storage ref string. */
  async function upload(blob,{classId,uid}){
    const ext=(blob.type||'').includes('mp4')?'mp4':(blob.type||'').includes('quicktime')?'mov':'webm';
    const path=`hubVideos/${classId}/${uid}/${Date.now()}_${UI.uid(6)}.${ext}`;
    return DB.putBlob(path,blob);
  }

  /* Fill every <video data-ref="..."> inside root with its playable URL */
  async function hydrate(root){
    const vids=root.querySelectorAll('video[data-ref]');
    for(const vid of vids){
      if(vid.dataset.loaded)continue;vid.dataset.loaded='1';
      const url=await DB.blobURL(vid.dataset.ref);
      if(url) vid.src=url; else vid.outerHTML='<div class="empty small">This video is not available on this device.</div>';
    }
  }

  window.Media={record,upload,hydrate,fmt};
})();
