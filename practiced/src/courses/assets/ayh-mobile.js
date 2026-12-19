/* Ate Your Homework: phone menu for the site header. On small screens the section bar
   folds into a Menu button that opens a full list of sections. */
(function(){
  var top=document.querySelector('.ayh-top'),nav=document.querySelector('.ayh-nav');
  if(!top||!nav||top.querySelector('.ayh-mb'))return;
  var ac=top.querySelector('.ac')||top.querySelector('.w');
  var b=document.createElement('button');b.type='button';b.className='ayh-mb';b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Open the menu');
  b.innerHTML='<span class="i" aria-hidden="true"><i></i><i></i><i></i></span><span class="t">Menu</span>';
  ac.appendChild(b);
  var panel=document.createElement('div');panel.className='ayh-mp';panel.id='ayhMenu';panel.hidden=true;
  var cur=nav.querySelector('a.on');
  var links=[].map.call(nav.querySelectorAll('a'),function(a){return '<a href="'+a.getAttribute('href')+'"'+(a.classList.contains('on')?' class="on" aria-current="page"':'')+(a.classList.contains('mk')?' data-mk':'')+'>'+a.innerHTML+'<span aria-hidden="true">&rsaquo;</span></a>';}).join('');
  var acts=[].map.call(top.querySelectorAll('.ac .tb'),function(a){return '<a class="'+a.className+'" href="'+a.getAttribute('href')+'">'+a.textContent+'</a>';}).join('');
  panel.innerHTML='<nav aria-label="Main">'+links+'</nav>'+(acts?'<div class="acts">'+acts+'</div>':'');
  b.setAttribute('aria-controls','ayhMenu');
  top.parentNode.insertBefore(panel,nav.nextSibling);
  function set(o){panel.hidden=!o;b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Close the menu':'Open the menu');document.documentElement.classList.toggle('ayh-menu-open',o);
    if(o){var r=top.getBoundingClientRect();panel.style.top=Math.max(0,r.bottom)+'px';}}
  b.onclick=function(){set(panel.hidden);};
  panel.addEventListener('click',function(e){if(e.target===panel||e.target.closest('a'))set(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden){set(false);b.focus();}});
  matchMedia('(min-width:761px)').addEventListener('change',function(m){if(m.matches)set(false);});
})();
