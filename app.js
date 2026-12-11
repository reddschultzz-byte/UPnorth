(function(){
  'use strict';
  var $=function(s,c){return (c||document).querySelector(s)}, $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};

  $('#yr').textContent=new Date().getFullYear();

  // header + mobile bar
  var header=$('#top'), mbar=$('#mbar');
  function onScroll(){
    var y=window.scrollY;
    header.classList.toggle('solid',y>40);
    var hero=$('.hero').offsetHeight*0.6, contact=$('#contact').getBoundingClientRect();
    var inContact=contact.top<window.innerHeight*0.6 && contact.bottom>0;
    mbar.classList.toggle('show',y>hero && !inContact);
  }
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();

  // mobile menu
  var burger=$('#burger'), mnav=$('#mnav');
  function menu(open){
    mnav.classList.toggle('open',open); burger.setAttribute('aria-expanded',open);
    mnav.setAttribute('aria-hidden',!open); burger.setAttribute('aria-label',open?'Close menu':'Open menu');
    document.body.style.overflow=open?'hidden':''; header.classList.toggle('solid',open||window.scrollY>40);
  }
  burger.addEventListener('click',function(){menu(!mnav.classList.contains('open'))});
  $$('a',mnav).forEach(function(a){a.addEventListener('click',function(){menu(false)})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&mnav.classList.contains('open'))menu(false)});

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

  // websites mockup rotator
  var webSlides=$$('.browser .slide'), webDots=$$('#webDots button');
  if(webSlides.length){
    var webI=0, webTimer=null, webReduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function webShow(n){
      webI=(n+webSlides.length)%webSlides.length;
      webSlides.forEach(function(s,k){s.classList.toggle('is-on',k===webI)});
      webDots.forEach(function(d,k){d.classList.toggle('on',k===webI)});
      var nxt=webSlides[(webI+1)%webSlides.length].querySelector('img');
      if(nxt && !nxt.complete){var pre=new Image(); pre.src=nxt.currentSrc||nxt.src}
    }
    function webStop(){if(webTimer){clearInterval(webTimer);webTimer=null}}
    function webStart(){
      webStop();
      if(webReduced || document.hidden) return;
      webTimer=setInterval(function(){webShow(webI+1)},5000);
    }
    webDots.forEach(function(d,k){d.addEventListener('click',function(){webShow(k);webStart()})});
    document.addEventListener('visibilitychange',function(){if(document.hidden)webStop();else webStart()});
    webShow(0);
    webStart();
  }

  // 360 viewer (Pannellum, bundled locally, loaded on demand)
  var wrap=$('#panoWrap'), go=$('#panoGo'), started=false;
  function loadScript(src,cb){var s=document.createElement('script');s.src=src;s.onload=cb;s.onerror=function(){wrap.classList.remove('loading')};document.head.appendChild(s)}
  function loadCss(href){var l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l)}
  var tabs=$$('#panoTabs .pano-tab'), poster=$('img.poster',wrap), viewer=null, cur=0, shown=null;
  function scene(i){return tabs[i]?tabs[i].dataset:{pano:'img/pano-4096.jpg'}}
  // Per-scene viewer options. "Dusk horizon" is a partial panorama: a full 360° sweep but only a
  // band of about 78° vertically, so it is clamped so the view never runs past the image edges.
  var sceneOpts=[
    {},
    {},
    {haov:360,vaov:77.8,vOffset:0,pitch:14,minPitch:-38.9,maxPitch:38.9,minHfov:40,maxHfov:90,hfov:80,avoidShowingBackground:true}
  ];
  function copyOpts(i){var o={},s=sceneOpts[i]||{};for(var k in s)if(s.hasOwnProperty(k))o[k]=s[k];return o}

  // Show scene i in the running viewer. Pannellum ignores loadScene() while a scene is
  // still loading, so if the viewer is busy we remember the choice and apply it on 'load'.
  function applyScene(){
    if(!viewer||shown===cur)return;
    var loaded=true;
    try{loaded=!viewer.isLoaded||viewer.isLoaded()}catch(e){}
    if(!loaded)return;
    var want=cur, o=sceneOpts[want]||{};
    try{viewer.loadScene('s'+want,o.pitch!==undefined?o.pitch:-12,0,o.hfov!==undefined?o.hfov:100);shown=want}catch(e){}
  }
  function select(i){
    if(i<0||i>=tabs.length)return;
    cur=i;
    tabs.forEach(function(t,k){t.classList.toggle('on',k===i);t.setAttribute('aria-pressed',k===i?'true':'false')});
    var d=scene(i);
    poster.removeAttribute('srcset'); poster.src=d.poster; poster.alt=d.alt;
    poster.width=+d.pw; poster.height=+d.ph;
    poster.style.objectPosition=d.pos||'';
    applyScene();
  }
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){select(i)});
    t.addEventListener('keydown',function(e){
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault(); var n=(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length; select(n); tabs[n].focus();
      }
    });
  });
  go.addEventListener('click',function(){
    if(started)return; started=true;
    go.querySelector('strong').textContent='Loading…';
    loadCss('vendor/pannellum.min.css');
    loadScript('vendor/pannellum.min.js',function(){
      var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      try{
        var scenes={}; (tabs.length?tabs:[null]).forEach(function(t,i){scenes['s'+i]=copyOpts(i);scenes['s'+i].type='equirectangular';scenes['s'+i].panorama=scene(i).pano});
        var v=viewer=pannellum.viewer('pano',{default:{firstScene:'s'+cur,autoLoad:true,
          autoRotate:reduced?0:-2,autoRotateInactivityDelay:4000,showControls:true,mouseZoom:false,
          hfov:100,minHfov:60,maxHfov:120,pitch:-12,compass:false},scenes:scenes});
        shown=cur;
        v.on('load',function(){wrap.classList.add('live');applyScene()});
        v.on('error',function(){if(wrap.classList.contains('live'))return;viewer=null;shown=null;started=false;go.querySelector('strong').textContent='Explore in 360°'});
      }catch(e){started=false;go.querySelector('strong').textContent='Explore in 360°'}
    });
  });
})();
