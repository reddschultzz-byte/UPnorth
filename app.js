(function(){
  'use strict';
  var $=function(s,c){return (c||document).querySelector(s)}, $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};

  $('#yr').textContent=new Date().getFullYear();

  // header + mobile bar
  var header=$('#top'), mbar=$('#mbar'), burger=$('#burger'), mnav=$('#mnav');
  var sectionIds=['services','gallery','explore','websites','contact'];
  function markCurrent(){
    var y=window.scrollY+120, current=null;
    sectionIds.forEach(function(id){
      var el=document.getElementById(id);
      if(el && el.offsetTop<=y) current=id;
    });
    $$('.links a[href^="#"], .mnav a[href^="#"]').forEach(function(a){
      if(a.getAttribute('href')==='#'+current) a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    });
  }
  function onScroll(){
    var y=window.scrollY;
    header.classList.toggle('solid',y>40 || mnav.classList.contains('open'));
    var hero=$('.hero').offsetHeight*0.6, contact=$('#contact').getBoundingClientRect();
    var inContact=contact.top<window.innerHeight*0.6 && contact.bottom>0;
    mbar.classList.toggle('show',y>hero && !inContact);
    markCurrent();
  }
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();

  // mobile menu
  function menu(open){
    mnav.classList.toggle('open',open);
    burger.setAttribute('aria-expanded',open?'true':'false');
    mnav.setAttribute('aria-hidden',open?'false':'true');
    burger.setAttribute('aria-label',open?'Close menu':'Open menu');
    document.body.classList.toggle('nav-open',open);
    document.body.style.overflow=open?'hidden':'';
    header.classList.toggle('solid',open||window.scrollY>40);
    if(open) setTimeout(function(){var first=$('a',mnav); if(mnav.classList.contains('open')&&first) first.focus({preventScroll:true})},30);
  }
  burger.addEventListener('click',function(){
    var open=!mnav.classList.contains('open');
    menu(open);
    if(!open) burger.focus();
  });
  $$('a',mnav).forEach(function(a){a.addEventListener('click',function(){menu(false)})});
  window.addEventListener('resize',function(){
    if(window.innerWidth>=900 && mnav.classList.contains('open')) menu(false);
  });
  document.addEventListener('keydown',function(e){
    if(!mnav.classList.contains('open')) return;
    if(e.key==='Escape'){menu(false);burger.focus();return}
    if(e.key!=='Tab') return;
    var items=[burger].concat($$('a',mnav));
    var i=items.indexOf(document.activeElement);
    if(e.shiftKey){if(i<=0){e.preventDefault();items[items.length-1].focus()}}
    else if(i===-1||i===items.length-1){e.preventDefault();items[0].focus()}
  });
  document.addEventListener('click',function(e){
    var a=e.target.closest && e.target.closest('a[href^="#"]');
    if(!a) return;
    var id=a.getAttribute('href').slice(1);
    var t=id && document.getElementById(id);
    if(!t) return;
    window.setTimeout(function(){t.focus({preventScroll:true})},0);
  });

  // scroll reveal
  var rv=$$('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1,rootMargin:'0px 0px -30px 0px'});
    rv.forEach(function(el){io.observe(el)});
  } else rv.forEach(function(el){el.classList.add('in')});

  // topic buttons -> preselect form
  $$('[data-topic]').forEach(function(a){a.addEventListener('click',function(){
    var s=$('#topic'); $$('option',s).forEach(function(o){if(o.textContent===a.getAttribute('data-topic'))s.value=o.value||o.textContent});
  })});

  // lightbox
  var shots=$$('.shot'), lb=$('#lb'), img=$('#lbimg'), cap=$('#lbcap'), cnt=$('#lbcount'), idx=0, last=null;
  function show(i){
    idx=(i+shots.length)%shots.length;
    var s=shots[idx]; img.classList.remove('ready');
    var src=s.getAttribute('data-full'), pre=new Image();
    pre.onload=function(){ if(shots[idx]===s){img.src=src; img.alt=$('img',s).alt; img.classList.add('ready')} };
    pre.src=src;
    cap.textContent=s.getAttribute('data-cap'); cnt.textContent=(idx+1)+' / '+shots.length;
    var n=new Image(); n.src=shots[(idx+1)%shots.length].getAttribute('data-full');
  }
  function open(i){
    last=document.activeElement; show(i); lb.classList.add('open'); lb.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden'; $('#lbx').focus();
  }
  function close(){
    lb.classList.remove('open'); lb.setAttribute('aria-hidden','true'); document.body.style.overflow='';
    if(last)last.focus();
  }
  shots.forEach(function(s,i){s.addEventListener('click',function(){open(i)})});
  $('#lbx').addEventListener('click',close);
  $('#lbp').addEventListener('click',function(){show(idx-1)});
  $('#lbn').addEventListener('click',function(){show(idx+1)});
  lb.addEventListener('click',function(e){if(e.target===lb||e.target.tagName==='FIGURE')close()});
  document.addEventListener('keydown',function(e){
    if(!lb.classList.contains('open'))return;
    if(e.key==='Escape')close();
    else if(e.key==='ArrowLeft')show(idx-1);
    else if(e.key==='ArrowRight')show(idx+1);
    else if(e.key==='Tab'){ // focus trap
      var f=$$('button',lb), a=document.activeElement;
      if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus()}
      else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}
    }
  });
  var tx=null;
  lb.addEventListener('touchstart',function(e){tx=e.touches[0].clientX},{passive:true});
  lb.addEventListener('touchend',function(e){
    if(tx===null)return; var dx=e.changedTouches[0].clientX-tx; tx=null;
    if(Math.abs(dx)>50) show(idx+(dx<0?1:-1));
  },{passive:true});

  // 360 viewer (Pannellum, bundled locally, loaded on demand)
  var wrap=$('#panoWrap'), go=$('#panoGo'), started=false;
  function loadScript(src,cb){var s=document.createElement('script');s.src=src;s.onload=cb;s.onerror=function(){wrap.classList.remove('loading')};document.head.appendChild(s)}
  function loadCss(href){var l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l)}
  go.addEventListener('click',function(){
    if(started)return; started=true;
    go.querySelector('strong').textContent='Loading…';
    loadCss('vendor/pannellum.min.css');
    loadScript('vendor/pannellum.min.js',function(){
      var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      try{
        var v=pannellum.viewer('pano',{type:'equirectangular',panorama:'img/pano-4096.jpg',autoLoad:true,
          autoRotate:reduced?0:-2,autoRotateInactivityDelay:4000,showControls:true,mouseZoom:false,
          hfov:100,minHfov:60,maxHfov:120,pitch:-12,compass:false});
        v.on('load',function(){
          wrap.classList.add('live');
          go.querySelector('strong').textContent='Explore in 360°';
          go.setAttribute('aria-hidden','true');
          var pano=$('#pano');
          pano.removeAttribute('aria-hidden');
          pano.setAttribute('role','region');
          pano.focus({preventScroll:true});
        });
        v.on('error',function(){started=false;go.querySelector('strong').textContent='Explore in 360°'});
      }catch(e){started=false;go.querySelector('strong').textContent='Explore in 360°'}
    });
  });
})();
