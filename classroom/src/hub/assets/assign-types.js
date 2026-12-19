/* Assignment types shared by the Teacher Portal and Student Portal */
(function(){
  const T = {
    project:    {e:ICON('upload'),name:'Assignment',desc:'Your instructions and files. Students turn in a file, a link, or written work.',group:'Make your own'},
    quiz:       {e:ICON('quiz'),name:'Quiz',desc:'Built in SierraTest: passages and graphs beside the questions, self-scoring, and secure exam mode. Scores come back here.',group:'Make your own'},
    exit:       {e:ICON('ticket'),name:'Exit ticket',desc:'Three quick end-of-class questions.',group:'Make your own'},
    journal:    {e:ICON('journal'),name:'Reflection',desc:'A private written response only you see.',group:'Make your own'},
    reading:    {e:ICON('reading'),name:'Reading and response',desc:'An article, video, or passage with questions.',group:'Make your own'},
    worksheet:  {e:ICON('sheet'),name:'Worksheet',desc:'Common Core math, ELA, or literacy practice.',group:'From our library'},
    flashcards: {e:ICON('cards'),name:'Flashcards',desc:'Study cards (or play them in Notekin), then a short matching check.',group:'From our library'},
    recap:      {e:ICON('doc'),name:'Lecture Recap',desc:'An auto-graded recap from any of our courses.',group:'From our library',retired:true},
    game:       {e:ICON('game'),name:'Retro Review round',desc:'A course review game with a target score.',group:'From our library'},
    live:       {e:ICON('live'),name:'Slide Pulse session',desc:'Post the join code for a live lesson.',group:'From our library'},
    video:      {e:ICON('video'),name:'Explain it on video',desc:'Students record a short explanation.',group:'Discuss'},
    vdiscussion:{e:ICON('users'),name:'Colloquy',desc:'Video discussion on an idea map: students connect their videos to classmates\'.',group:'Discuss'},
    discussion: {e:ICON('message'),name:'Discussion post',desc:'A written board with replies.',group:'Discuss'},
    practice:   {e:ICON('staff'),name:'Practiced log',desc:'Students log their practice at home, a parent or guardian signs, and it comes back to you.',group:'Music practice'},
    chordflash: {e:ICON('guitar'),name:'Strung practice',desc:'Students practice in Strung (chords, staff notes, or intonation on their own music), then turn in their progress report.',group:'Music practice'}
  };
  const AUTO = new Set(['quiz','exit','worksheet','flashcards','reading']);

  /* Score quiz-style answers. questions: [{id,kind,text,options,correct,points}] */
  function scoreQuestions(questions,answers){
    let got=0,max=0,pending=false;const detail={};
    (questions||[]).forEach(q=>{
      const pts=Number(q.points)||1; const a=answers[q.id];
      if(q.kind==='open'){max+=pts;pending=true;detail[q.id]=null;return;}
      max+=pts;let ok=false;
      if(q.kind==='mc') ok=Number(a)===Number(q.correct);
      else if(q.kind==='tf') ok=String(a)===String(q.correct);
      else if(q.kind==='short'){const acc=(q.accept||'').split('|').map(s=>s.trim().toLowerCase()).filter(Boolean);ok=acc.includes(String(a||'').trim().toLowerCase());}
      if(ok)got+=pts;detail[q.id]=ok;
    });
    return {got,max,pending,detail,percent:max?Math.round(got/max*100):0};
  }
  function scoreWorksheet(ws,answers){
    let got=0;const detail={};
    let max=0,pending=false;
    ws.problems.forEach((p,i)=>{if(p.t==='open'){pending=true;detail[i]=null;return;}max++;const ok=Worksheets.check(answers[i],p.a,p.t);detail[i]=ok;if(ok)got++;});
    return {got,max,pending,detail,percent:max?Math.round(got/max*100):0};
  }
  /* Flashcard check: one multiple choice item per card, built the same way every time */
  function flashQuiz(cards,seed){
    let s=seed||7;const r=()=>{s=(s*9301+49297)%233280;return s/233280;};
    return cards.map((c,i)=>{
      const others=cards.filter((_,j)=>j!==i).map(x=>x.def);
      const opts=[c.def];while(opts.length<Math.min(4,cards.length)&&others.length){opts.push(others.splice(Math.floor(r()*others.length),1)[0]);}
      for(let k=opts.length-1;k>0;k--){const j=Math.floor(r()*(k+1));[opts[k],opts[j]]=[opts[j],opts[k]];}
      return {id:'f'+i,kind:'mc',text:c.term,options:opts,correct:opts.indexOf(c.def),points:1};
    });
  }
  function parseCards(text){
    return String(text||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.split(/\s*(?:\||\t| - | — | – |:)\s*/);return {term:m[0],def:m.slice(1).join(' ')};}).filter(c=>c.term&&c.def);
  }
  const subId=(aid,uid)=>aid+'_'+uid;
  window.Assign={TYPES:T,AUTO,scoreQuestions,scoreWorksheet,flashQuiz,parseCards,subId};
})();
