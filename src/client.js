(function(){
  const header=document.querySelector('.site-header'), toggle=document.querySelector('.mobile-toggle'), nav=document.querySelector('#main-nav');
  const smallScreen=matchMedia('(max-width:900px)');
  const isOpen=()=>toggle?.getAttribute('aria-expanded')==='true';
  function close({restoreFocus=false}={}){
    if(!isOpen()||!nav)return;
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-label','Open menu');
    nav.classList.remove('open');
    if(restoreFocus)toggle.focus();
  }
  if(toggle&&nav){
    toggle.addEventListener('click',()=>{
      if(isOpen()){close();return}
      toggle.setAttribute('aria-expanded','true');
      toggle.setAttribute('aria-label','Close menu');
      nav.classList.add('open');
    });
    nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen())close({restoreFocus:true})});
    document.addEventListener('click',e=>{if(isOpen()&&header&&!header.contains(e.target))close()});
    document.addEventListener('focusin',e=>{if(isOpen()&&header&&!header.contains(e.target))close()});
    smallScreen.addEventListener('change',()=>{if(!smallScreen.matches)close()});
  }
  if(header){
    let scheduled=false;
    const updateHeader=()=>{header.classList.toggle('is-scrolled',window.scrollY>12);scheduled=false};
    updateHeader();
    window.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(updateHeader)}},{passive:true});
  }
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  if('IntersectionObserver' in window&&!reducedMotion.matches){
    const items=[...document.querySelectorAll('.reveal')];
    // Only prepare elements that begin below the initial viewport; no flash
    // of invisible content on load, deep links, or restored scroll positions.
    const below=items.filter(el=>el.getBoundingClientRect().top>=innerHeight);
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting)show(entry.target,true);
      }
    },{threshold:0,rootMargin:'0px 0px -24px 0px'});
    function show(el,animate){
      if(!el.classList.contains('reveal-pending'))return;
      observer.unobserve(el);
      el.classList.remove('reveal-pending');
      if(animate&&!reducedMotion.matches)el.classList.add('reveal-arriving');
    }
    function clear(){
      observer.disconnect();
      items.forEach(el=>el.classList.remove('reveal-pending','reveal-arriving'));
    }
    below.forEach(el=>{
      el.classList.add('reveal-pending');
      observer.observe(el);
    });
    document.addEventListener('animationend',e=>{
      if(e.animationName==='scroll-arrive')e.target.classList.remove('reveal-arriving');
    });
    // Keyboard navigation should never land on invisible controls.
    document.addEventListener('focusin',e=>{
      const el=e.target.closest('.reveal-pending,.reveal-arriving');
      if(el){show(el,false);el.classList.remove('reveal-arriving')}
    });
    reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)clear()});
    window.addEventListener('pageshow',e=>{if(e.persisted)clear()});
  }
  // The dot lattice is fixed to each surface. Only the local highlight moves,
  // using time-based easing so it feels the same on 60 Hz and high-refresh displays.
  const finePointer=matchMedia('(hover: hover) and (pointer: fine)');
  const textureCache=new WeakMap();
  let activeTexture=null, textureFrame=0, hasPointer=false, refreshTarget=false;
  let pointerX=0, pointerY=0, targetX=0, targetY=0, lightX=0, lightY=0, lastTick=0;
  const canTrackTexture=()=>finePointer.matches&&!reducedMotion.matches;
  function deactivateTexture(){
    if(activeTexture)activeTexture.spot.classList.remove('is-active');
    activeTexture=null;
  }
  function stopTexture(){
    if(textureFrame){cancelAnimationFrame(textureFrame);textureFrame=0}
    deactivateTexture();hasPointer=false;refreshTarget=false;lastTick=0;
  }
  function getTexture(surface){
    let texture=textureCache.get(surface);
    if(!texture){
      const spot=document.createElement('span');
      spot.className='texture-spotlight';
      spot.setAttribute('aria-hidden','true');
      surface.prepend(spot);
      texture={surface,spot,size:0,pitch:26};
      textureCache.set(surface,texture);
    }
    return texture;
  }
  function queueTexture(){
    if(hasPointer&&canTrackTexture()&&!textureFrame)textureFrame=requestAnimationFrame(drawTexture);
  }
  function drawTexture(now){
    textureFrame=0;
    if(!hasPointer||!canTrackTexture()){stopTexture();return}
    if(refreshTarget){
      refreshTarget=false;
      const surface=document.elementFromPoint(pointerX,pointerY)?.closest('.texture-surface');
      if(!surface){deactivateTexture();lastTick=0;return}
      const rect=surface.getBoundingClientRect();
      targetX=pointerX-rect.left;targetY=pointerY-rect.top;
      const texture=getTexture(surface);
      if(activeTexture!==texture){
        deactivateTexture();activeTexture=texture;
        lightX=targetX;lightY=targetY;lastTick=0;texture.size=0;
      }
      if(!texture.size){
        texture.size=texture.spot.getBoundingClientRect().width;
        texture.pitch=parseFloat(getComputedStyle(surface).getPropertyValue('--texture-reactive-pitch'))||26;
      }
    }
    if(!activeTexture)return;
    const dt=lastTick?Math.min(40,Math.max(1,now-lastTick)):16.67;
    lastTick=now;
    const blend=1-Math.exp(-dt/43);
    lightX+=(targetX-lightX)*blend;
    lightY+=(targetY-lightY)*blend;
    if(Math.abs(targetX-lightX)<.25)lightX=targetX;
    if(Math.abs(targetY-lightY)<.25)lightY=targetY;
    const {spot,size,pitch}=activeTexture;
    // Pixel-aligned translation and inverse tile offsets keep the individual
    // dots locked to the background instead of sliding along with the glow.
    const ratio=Math.min(2,window.devicePixelRatio||1);
    const left=Math.round((lightX-size/2)*ratio)/ratio;
    const top=Math.round((lightY-size/2)*ratio)/ratio;
    const phase=value=>((-value%pitch)+pitch)%pitch;
    spot.style.transform=`translate3d(${left}px,${top}px,0)`;
    spot.style.setProperty('--texture-phase-x',`${phase(left)}px`);
    spot.style.setProperty('--texture-phase-y',`${phase(top)}px`);
    spot.classList.add('is-active');
    if(lightX!==targetX||lightY!==targetY)queueTexture();
    else lastTick=0;
  }
  document.addEventListener('pointermove',e=>{
    if(!canTrackTexture()||e.pointerType==='touch')return;
    pointerX=e.clientX;pointerY=e.clientY;hasPointer=true;refreshTarget=true;queueTexture();
  },{passive:true});
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)stopTexture()},{passive:true});
  document.addEventListener('pointercancel',stopTexture,{passive:true});
  // Re-evaluate the surface beneath a stationary cursor during scrolling,
  // so a scroll doesn't cause the effect to flash or disappear.
  window.addEventListener('scroll',()=>{if(hasPointer){refreshTarget=true;queueTexture()}},{passive:true});
  window.addEventListener('resize',()=>{
    if(activeTexture)activeTexture.size=0;
    if(hasPointer){refreshTarget=true;queueTexture()}
  },{passive:true});
  window.addEventListener('blur',stopTexture);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTexture()});
  finePointer.addEventListener('change',()=>{if(!canTrackTexture())stopTexture()});
  reducedMotion.addEventListener('change',()=>{if(!canTrackTexture())stopTexture()});
  const form=document.querySelector('#contact-form'),status=document.querySelector('#form-status');
  if(!form||!status)return;
  const btn=form.querySelector('button[type=submit]');
  const display=(text,kind)=>{status.textContent=text;status.className=kind;status.focus()};
  form.addEventListener('submit',async e=>{e.preventDefault();status.textContent='';status.className='';if(!form.reportValidity())return;btn.disabled=true;btn.textContent='Sending…';const fd=new FormData(form);const data=Object.fromEntries(fd.entries());data.consent=fd.get('consent')==='on';try{const response=await fetch('/api/enquiries',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});let result;try{result=await response.json()}catch{result={}}if(!response.ok)throw new Error(result.error||'We couldn’t send your enquiry right now. Please try again.');form.reset();display('Thank you! Your enquiry has been received.','success')}catch(err){display(err.message||'Unable to send your enquiry. Please try again.','error')}finally{btn.disabled=false;btn.textContent='Send enquiry'}});
})();
