/* LMS compatibility: Canvas, Moodle, Blackboard, Google Classroom.
   - Student links that work as a link or URL item in any LMS
   - Question exports: Canvas QTI 1.2 (.zip), Moodle XML, Moodle GIFT, Blackboard upload file
   - Grade files: Canvas, Blackboard, Moodle, Google Classroom, plain CSV
   - Common Cartridge 1.1 class export (imports into Canvas, Moodle, Blackboard, Schoology, D2L)
   - Google Classroom: share button (no setup), plus optional API posting and grade sync */
(function(){
  const H=window.AYH_HUB||{};
  const xml=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const slug=s=>String(s||'export').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,60)||'export';

  /* ---------- links ---------- */
  const portal=()=>location.origin+'/students/hub/';
  const studentLink=(c,a)=>`${portal()}?code=${encodeURIComponent(c.code)}#/a?cid=${c.id}&aid=${a.id}`;
  const classLink=c=>`${portal()}?code=${encodeURIComponent(c.code)}`;

  /* ---------- questions in one shape ---------- */
  function plain(html){
    return String(html||'').replace(/<span class="frac"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g,' $1/$2 ')
      .replace(/<sup>(.*?)<\/sup>/g,'^$1').replace(/<span class="blank"><\/span>/g,'____').replace(/<br\s*\/?>/g,'; ')
      .replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/−/g,'-').replace(/\s+/g,' ').trim();
  }
  function variants(a,t){
    if(t==='words') return a.split('|');
    const v=new Set([a]);
    if(t==='frac'){const m=a.match(/^(-?\d+)\/(\d+)$/);if(m){const n=+m[1],d=+m[2];if(Math.abs(n)>d){const w=Math.trunc(n/d),r=Math.abs(n%d);v.add(`${w} ${r}/${d}`);}v.add(String(+(n/d).toFixed(4)));}}
    if(t==='rem'){v.add(a.replace(/\s+/g,''));v.add(a.replace(/\s*R\s*/,' r '));v.add(a.replace(/\s*R\s*/,'r'));}
    if(t==='pair'){v.add(a.replace(/\s/g,''));v.add(a.replace(/[()]/g,''));v.add(a.replace(/[()\s]/g,''));}
    if(t==='roots'){v.add(a.replace(/\s/g,''));v.add(a.split(',').map(s=>s.trim()).reverse().join(', '));}
    if(t==='num'&&/\./.test(a)){v.add(String(parseFloat(a)));}
    if(t==='text'&&/prime|composite/.test(a)){v.add(a[0].toUpperCase()+a.slice(1));}
    return [...v];
  }
  function questionsFor(a){
    const d=a.data||{};
    if(a.type==='worksheet') return d.ws.problems.map((p,i)=>p.t==='open'?{id:'w'+i,kind:'open',text:plain(p.q),points:1}:{id:'w'+i,kind:'short',text:plain(p.q),accept:variants(p.a,p.t).join('|'),points:1,manual:['expr','factor','exact'].includes(p.t)});
    if(a.type==='flashcards') return Assign.flashQuiz(d.cards||[],a.createdAt%1000).map(q=>({...q,text:'Which definition matches "'+q.text+'"?'}));
    return (d.questions||[]).filter(q=>q.text);
  }
  const hasQuestions=a=>['quiz','exit','reading','worksheet','flashcards'].includes(a.type);

  /* ---------- GIFT (Moodle) ---------- */
  const g=s=>String(s).replace(/([~=#{}:\\])/g,'\\$1');
  function gift(title,qs){
    return `// ${title}\n// Moodle: Question bank > Import > GIFT format\n\n`+qs.map((q,i)=>{
      const head=`::${g(title)} ${i+1}:: ${g(q.text)}`;
      if(q.kind==='mc') return `${head} {\n${q.options.map((o,j)=>(j===Number(q.correct)?'=':'~')+g(o)).join('\n')}\n}`;
      if(q.kind==='tf') return `${head} {${String(q.correct)==='false'?'F':'T'}}`;
      if(q.kind==='short') return `${head} {${String(q.accept||'').split('|').filter(Boolean).map(x=>'='+g(x.trim())).join(' ')}}`;
      return `${head} {}`;
    }).join('\n\n')+'\n';
  }
  /* ---------- Moodle XML ---------- */
  function moodleXML(title,qs){
    const t=s=>`<text><![CDATA[${String(s).replace(/]]>/g,']]]]><![CDATA[>')}]]></text>`;
    const body=qs.map((q,i)=>{
      const name=`<name>${t(title+' '+(i+1))}</name><questiontext format="html">${t(xml(q.text))}</questiontext><defaultgrade>${Number(q.points)||1}</defaultgrade>`;
      if(q.kind==='mc') return `<question type="multichoice">${name}<single>true</single><shuffleanswers>true</shuffleanswers><answernumbering>abc</answernumbering>${q.options.map((o,j)=>`<answer fraction="${j===Number(q.correct)?100:0}" format="html">${t(xml(o))}</answer>`).join('')}</question>`;
      if(q.kind==='tf'){const T=String(q.correct)!=='false';return `<question type="truefalse">${name}<answer fraction="${T?100:0}">${t('true')}</answer><answer fraction="${T?0:100}">${t('false')}</answer></question>`;}
      if(q.kind==='short') return `<question type="shortanswer">${name}<usecase>0</usecase>${String(q.accept||'').split('|').filter(Boolean).map(x=>`<answer fraction="100">${t(x.trim())}</answer>`).join('')}</question>`;
      return `<question type="essay">${name}<responseformat>editor</responseformat><responsefieldlines>10</responsefieldlines></question>`;
    }).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<quiz>\n<question type="category"><category>${t('$course$/Ate Your Homework/'+title)}</category></question>\n${body}\n</quiz>\n`;
  }
  /* ---------- Blackboard upload (tab-delimited) ---------- */
  function blackboard(qs){
    const c=s=>String(s).replace(/[\t\r\n]+/g,' ');
    return qs.map(q=>{
      if(q.kind==='mc') return ['MC',c(q.text),...q.options.flatMap((o,j)=>[c(o),j===Number(q.correct)?'correct':'incorrect'])].join('\t');
      if(q.kind==='tf') return ['TF',c(q.text),String(q.correct)==='false'?'false':'true'].join('\t');
      if(q.kind==='short') return ['FIB',c(q.text),...String(q.accept||'').split('|').filter(Boolean).map(x=>c(x.trim()))].join('\t');
      return ['ESS',c(q.text),''].join('\t');
    }).join('\r\n')+'\r\n';
  }
  /* ---------- Canvas QTI 1.2 package ---------- */
  function qtiZip(title,qs){
    const aid='ayh_'+UI.uid(10);
    const meta=(type,pts)=>`<itemmetadata><qtimetadata><qtimetadatafield><fieldlabel>question_type</fieldlabel><fieldentry>${type}</fieldentry></qtimetadatafield><qtimetadatafield><fieldlabel>points_possible</fieldlabel><fieldentry>${pts}</fieldentry></qtimetadatafield></qtimetadata></itemmetadata>`;
    const mat=s=>`<material><mattext texttype="text/plain">${xml(s)}</mattext></material>`;
    const items=qs.map((q,i)=>{
      const id=`${aid}_q${i+1}`, pts=Number(q.points)||1;
      const out=`<resprocessing><outcomes><decvar maxvalue="100" minvalue="0" varname="SCORE" vartype="Decimal"/></outcomes>`;
      if(q.kind==='mc'||q.kind==='tf'){
        const opts=q.kind==='tf'?['True','False']:q.options; const right=q.kind==='tf'?(String(q.correct)==='false'?1:0):Number(q.correct);
        return `<item ident="${id}" title="Question ${i+1}">${meta(q.kind==='tf'?'true_false_question':'multiple_choice_question',pts)}<presentation>${mat(q.text)}<response_lid ident="response1" rcardinality="Single"><render_choice>${opts.map((o,j)=>`<response_label ident="${id}_a${j}">${mat(o)}</response_label>`).join('')}</render_choice></response_lid></presentation>${out}<respcondition continue="No"><conditionvar><varequal respident="response1">${id}_a${right}</varequal></conditionvar><setvar action="Set" varname="SCORE">100</setvar></respcondition></resprocessing></item>`;
      }
      if(q.kind==='short'){
        return `<item ident="${id}" title="Question ${i+1}">${meta('short_answer_question',pts)}<presentation>${mat(q.text)}<response_str ident="response1" rcardinality="Single"><render_fib><response_label ident="answer1" rshuffle="No"/></render_fib></response_str></presentation>${out}<respcondition continue="No"><conditionvar>${String(q.accept||'').split('|').filter(Boolean).map(x=>`<varequal respident="response1">${xml(x.trim())}</varequal>`).join('')}</conditionvar><setvar action="Set" varname="SCORE">100</setvar></respcondition></resprocessing></item>`;
      }
      return `<item ident="${id}" title="Question ${i+1}">${meta('essay_question',pts)}<presentation>${mat(q.text)}<response_str ident="response1" rcardinality="Single"><render_fib><response_label ident="answer1" rshuffle="No"/></render_fib></response_str></presentation>${out}<respcondition continue="No"><conditionvar><other/></conditionvar></respcondition></resprocessing></item>`;
    }).join('\n');
    const quiz=`<?xml version="1.0" encoding="UTF-8"?>\n<questestinterop xmlns="http://www.imsglobal.org/xsd/ims_qtiasiv1p2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsglobal.org/xsd/ims_qtiasiv1p2 http://www.imsglobal.org/xsd/ims_qtiasiv1p2p1.xsd">\n<assessment ident="${aid}" title="${xml(title)}"><qtimetadata><qtimetadatafield><fieldlabel>cc_maxattempts</fieldlabel><fieldentry>1</fieldentry></qtimetadatafield></qtimetadata><section ident="root_section">\n${items}\n</section></assessment>\n</questestinterop>\n`;
    const manifest=`<?xml version="1.0" encoding="UTF-8"?>\n<manifest identifier="${aid}_manifest" xmlns="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">\n<metadata><schema>IMS Content</schema><schemaversion>1.1.3</schemaversion></metadata>\n<organizations/>\n<resources><resource identifier="${aid}" type="imsqti_xmlv1p2"><file href="${aid}/${aid}.xml"/></resource></resources>\n</manifest>\n`;
    return Zip.zip([{name:'imsmanifest.xml',data:manifest},{name:`${aid}/${aid}.xml`,data:quiz}]);
  }

  /* ---------- Common Cartridge 1.1: one link per assignment ---------- */
  function cartridge(c,assignments){
    const files=[]; const items=[]; const res=[];
    const add=(title,url)=>{const id='r'+(res.length+1);files.push({name:`${id}.xml`,data:`<?xml version="1.0" encoding="UTF-8"?>\n<webLink xmlns="http://www.imsglobal.org/xsd/imsccv1p1/imswl_v1p1"><title>${xml(title)}</title><url href="${xml(url)}" target="_blank" windowFeatures="width=1200,height=900"/></webLink>\n`});
      items.push(`<item identifier="i_${id}" identifierref="${id}"><title>${xml(title)}</title></item>`);res.push(`<resource identifier="${id}" type="imswl_xmlv1p1"><file href="${id}.xml"/></resource>`);};
    add(`Join ${c.name} on Ate Your Homework (code ${c.code})`,classLink(c));
    [...assignments].sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)).forEach(a=>add(a.title,studentLink(c,a)));
    (c.courseIds||[]).forEach(id=>{const x=UI.allCourses().find(k=>k.id===id);if(x){add(`${x.name}: course and readings`,location.origin+'/courses/'+id+'/');add(`${x.name}: study guide (PDF)`,location.origin+'/courses/'+id+'/materials/study-guide.pdf');}});
    const manifest=`<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="ayh_${c.id}" xmlns="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1" xmlns:lomimscc="http://ltsc.ieee.org/xsd/imsccv1p1/LOM/manifest" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1 http://www.imsglobal.org/profile/cc/ccv1p1/ccv1p1_imscp_v1p2_v1p0.xsd">
<metadata><schema>IMS Common Cartridge</schema><schemaversion>1.1.0</schemaversion><lomimscc:lom><lomimscc:general><lomimscc:title><lomimscc:string>${xml(c.name)}</lomimscc:string></lomimscc:title></lomimscc:general></lomimscc:lom></metadata>
<organizations><organization identifier="org_1" structure="rooted-hierarchy"><item identifier="LearningModules"><item identifier="module_1"><title>${xml(c.name)}: Ate Your Homework</title>
${items.join('\n')}
</item></item></organization></organizations>
<resources>
${res.join('\n')}
</resources>
</manifest>
`;
    return Zip.zip([{name:'imsmanifest.xml',data:manifest},...files]);
  }

  /* ---------- grade files ---------- */
  function nameParts(m){const parts=(m.name||'').replace(/\s*\(sample\)$/,'').trim().split(/\s+/);return {first:parts.length>1?parts.slice(0,-1).join(' '):parts[0]||'',last:parts.length>1?parts[parts.length-1]:''};}
  const login=m=>m.studentId||(m.email||'').split('@')[0];
  function gradeFile(kind,{c,members,asg,cell,avg}){
    const num=v=>typeof v==='number'?v:'';
    const s=slug(c.name);
    if(kind==='canvas') return [s+'-canvas.csv',UI.csv([['Student','ID','SIS User ID','SIS Login ID','Section',...asg.map(a=>a.title)],['    Points Possible','','','','',...asg.map(a=>a.points)],
      ...members.map(m=>{const n=nameParts(m);return [n.last?`${n.last}, ${n.first}`:n.first,'',m.studentId||'',login(m),c.name,...asg.map(a=>num(cell(m,a)))];})])];
    if(kind==='blackboard') return [s+'-blackboard.csv',UI.csv([['Last Name','First Name','Username','Student ID',...asg.map(a=>`${a.title} [Total Pts: ${a.points} Score]`)],
      ...members.map(m=>{const n=nameParts(m);return [n.last,n.first,login(m),m.studentId||'',...asg.map(a=>num(cell(m,a)))];})])];
    if(kind==='moodle') return [s+'-moodle.csv',UI.csv([['First name','Last name','Email address','ID number',...asg.map(a=>a.title)],
      ...members.map(m=>{const n=nameParts(m);return [n.first,n.last,m.email||'',m.studentId||'',...asg.map(a=>num(cell(m,a)))];})])];
    if(kind==='classroom') return [s+'-google-classroom.csv',UI.csv([['Last Name','First Name','Email Address',...asg.map(a=>`${a.title} (${a.points})`)],
      ...members.map(m=>{const n=nameParts(m);return [n.last,n.first,m.email||'',...asg.map(a=>num(cell(m,a)))];})])];
    return [s+'-gradebook.csv',UI.csv([['Student','Email','Student ID','Average',...asg.map(a=>`${a.title} (${a.points})`)],...members.map(m=>[m.name,m.email||'',m.studentId||'',avg(m),...asg.map(a=>cell(m,a))])])];
  }

  /* ---------- Google Classroom ---------- */
  const shareURL=(url,title,body,itemtype='assignment')=>`https://classroom.google.com/share?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title||'')}&body=${encodeURIComponent(body||'')}&itemtype=${itemtype}`;
  const GC={
    get enabled(){return !!H.googleClientId;},
    token:null, exp:0,
    async auth(){
      if(this.token&&Date.now()<this.exp) return this.token;
      if(!window.google||!google.accounts){await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=res;s.onerror=()=>rej(new Error('Could not load Google sign-in'));document.head.appendChild(s);});}
      return new Promise((res,rej)=>{
        const client=google.accounts.oauth2.initTokenClient({client_id:H.googleClientId,
          scope:'https://www.googleapis.com/auth/classroom.courses.readonly https://www.googleapis.com/auth/classroom.coursework.students https://www.googleapis.com/auth/classroom.rosters.readonly https://www.googleapis.com/auth/classroom.profile.emails',
          callback:r=>{if(r.error)return rej(new Error(r.error_description||r.error));this.token=r.access_token;this.exp=Date.now()+(Number(r.expires_in)||3000)*1000-60000;res(this.token);}});
        client.requestAccessToken();
      });
    },
    async api(path,opts={}){
      const t=await this.auth();
      const r=await fetch('https://classroom.googleapis.com/v1/'+path,{...opts,headers:{Authorization:'Bearer '+t,'Content-Type':'application/json',...(opts.headers||{})}});
      const j=await r.json().catch(()=>({}));
      if(!r.ok) throw new Error((j.error&&j.error.message)||('Google Classroom error '+r.status));
      return j;
    },
    async courses(){const j=await this.api('courses?teacherId=me&courseStates=ACTIVE&pageSize=100');return j.courses||[];},
    async post(courseId,a,url){
      const body={title:a.title,description:(a.instructions||'')+'\n\nOpen it here: '+url,materials:[{link:{url,title:a.title}}],workType:'ASSIGNMENT',state:'PUBLISHED',maxPoints:Number(a.points)||100};
      if(a.due){const d=new Date(a.due);body.dueDate={year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate()};body.dueTime={hours:d.getUTCHours(),minutes:d.getUTCMinutes()};}
      return this.api(`courses/${courseId}/courseWork`,{method:'POST',body:JSON.stringify(body)});
    },
    async roster(courseId){let out=[],tok='';do{const j=await this.api(`courses/${courseId}/students?pageSize=100${tok?'&pageToken='+tok:''}`);out=out.concat(j.students||[]);tok=j.nextPageToken||'';}while(tok);return out;},
    async pushGrades(courseId,workId,rows){ // rows [{email,score}]
      const roster=await this.roster(courseId);
      const byEmail={};roster.forEach(s=>{const e=(s.profile&&s.profile.emailAddress||'').toLowerCase();if(e)byEmail[e]=s.userId;});
      const subs=(await this.api(`courses/${courseId}/courseWork/${workId}/studentSubmissions?pageSize=100`)).studentSubmissions||[];
      let sent=0,missing=[];
      for(const r of rows){
        const uid=byEmail[(r.email||'').toLowerCase()]; const sub=uid&&subs.find(s=>s.userId===uid);
        if(!sub){missing.push(r.name||r.email);continue;}
        await this.api(`courses/${courseId}/courseWork/${workId}/studentSubmissions/${sub.id}?updateMask=draftGrade,assignedGrade`,{method:'PATCH',body:JSON.stringify({draftGrade:r.score,assignedGrade:r.score})});
        sent++;
      }
      return {sent,missing};
    }
  };

  window.LMS={studentLink,classLink,questionsFor,hasQuestions,gift,moodleXML,blackboard,qtiZip,cartridge,gradeFile,shareURL,GC,slug,plain};
})();
