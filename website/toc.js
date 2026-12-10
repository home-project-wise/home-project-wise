(function(){
  var m=document.querySelector('main.article');
  if(!m) return;
  var hs=[].slice.call(m.querySelectorAll('h2')).filter(function(h){
    return h.textContent.trim().length>0 && !h.closest('.article-newsletter, aside, footer');
  });
  if(hs.length<5) return;
  var used={};
  function slug(t){return t.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'section';}
  hs.forEach(function(h){
    if(!h.id){
      var s=slug(h.textContent),n=s,i=2;
      while(document.getElementById(n)||used[n]){n=s+'-'+i++;}
      h.id=n;
    }
    used[h.id]=1;
  });
  var nav=document.createElement('nav');
  nav.className='toc';
  nav.setAttribute('aria-label','On this page');
  var d=document.createElement('details');
  if(window.matchMedia&&window.matchMedia('(min-width:700px)').matches) d.open=true;
  var sm=document.createElement('summary');
  sm.textContent='On this page';
  d.appendChild(sm);
  var ol=document.createElement('ol');
  hs.forEach(function(h){
    var li=document.createElement('li'),a=document.createElement('a');
    a.href='#'+h.id;
    a.textContent=h.textContent.trim().replace(/^\d+\.\s*/,'');
    li.appendChild(a);ol.appendChild(li);
  });
  d.appendChild(ol);nav.appendChild(d);
  hs[0].parentNode.insertBefore(nav,hs[0]);
})();

/* Design Stage 4b (articles): skip link, scrolling tables, reading progress. Progressive; failures are silent. */
(function(){try{var m=document.querySelector('main');if(m&&!document.querySelector('.skip-link')){if(!m.id)m.id='main';var a=document.createElement('a');a.className='skip-link';a.href='#'+m.id;a.textContent='Skip to main content';document.body.insertBefore(a,document.body.firstChild);}}catch(e){}})();
(function(){try{var ts=document.querySelectorAll('main.article table, main .article table');for(var i=0;i<ts.length;i++){var t=ts[i];if(t.parentNode&&t.parentNode.className==='table-scroll')continue;var w=document.createElement('div');w.className='table-scroll';t.parentNode.insertBefore(w,t);w.appendChild(t);}}catch(e){}})();
(function(){try{if(!document.querySelector('main .article-dates'))return;var b=document.createElement('div');b.className='read-progress';b.setAttribute('aria-hidden','true');document.body.appendChild(b);var q=false;function u(){q=false;var d=document.documentElement,h=d.scrollHeight-d.clientHeight;b.style.transform='scaleX('+(h>0?Math.min(1,Math.max(0,d.scrollTop/h)):0)+')';}window.addEventListener('scroll',function(){if(!q){q=true;requestAnimationFrame(u);}},{passive:true});u();}catch(e){}})();

/* Footer brand becomes a link to the homepage on articles (generated pages get it from the build script). */
(function(){try{var b=document.querySelector('footer .brand');if(b&&b.tagName!=='A'&&!b.closest('a')){var a=document.createElement('a');a.className='brand';a.href='../';a.setAttribute('aria-label','HomeProjectWise home');while(b.firstChild)a.appendChild(b.firstChild);b.parentNode.replaceChild(a,b);}}catch(e){}})();

/* Mobile tables as cards: label every cell with its column heading (tables with three or more columns and no merged cells). The CSS only applies on narrow screens. Failures are silent. */
(function(){try{var ts=document.querySelectorAll('main.article table, main .article table');for(var i=0;i<ts.length;i++){var t=ts[i];if(t.querySelector('[rowspan],[colspan]'))continue;var hs=t.querySelectorAll('thead th');if(!hs.length){var f=t.querySelector('tr');hs=f?f.querySelectorAll('th'):[];}if(hs.length<3)continue;var L=[];for(var k=0;k<hs.length;k++)L.push(hs[k].textContent.replace(/\s+/g,' ').trim());var rs=t.querySelectorAll('tr');for(var r=0;r<rs.length;r++){var cs=rs[r].children;if(cs.length!==L.length)continue;for(var c=0;c<cs.length;c++){if(cs[c].tagName==='TD'&&L[c])cs[c].setAttribute('data-label',L[c]);}}t.classList.add('hpw-stack');}}catch(e){}})();
