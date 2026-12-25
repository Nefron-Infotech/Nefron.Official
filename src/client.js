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
  // Track only the active surface; pointer events merely store coordinates.
  // A single animation-frame loop eases the decorative light toward the cursor.
  const finePointer=matchMedia('(hover: hover) and (pointer: fine)');
  let activeTexture=null, textureFrame=0, pointerX=0, pointerY=0, lightX=0, lightY=0, firstTextureFrame=true;
  const canTrackTexture=()=>finePointer.matches&&!reducedMotion.matches;
  function stopTexture(){
    if(textureFrame){cancelAnimationFrame(textureFrame);textureFrame=0}
    if(activeTexture)activeTexture.spot.classList.remove('is-active');
    activeTexture=null;
  }
  function drawTexture(){
    textureFrame=0;
    if(!activeTexture||!canTrackTexture()){stopTexture();return}
    const {surface,spot}=activeTexture, rect=surface.getBoundingClientRect();
    const tx=pointerX-rect.left, ty=pointerY-rect.top;
    if(tx<0||ty<0||tx>rect.width||ty>rect.height){stopTexture();return}
    if(firstTextureFrame){lightX=tx;lightY=ty;firstTextureFrame=false}
    else{
      lightX+=(tx-lightX)*.19;
      lightY+=(ty-lightY)*.19;
      if(Math.abs(tx-lightX)<.5)lightX=tx;
      if(Math.abs(ty-lightY)<.5)lightY=ty;
    }
    spot.style.transform=`translate3d(${lightX.toFixed(1)}px,${lightY.toFixed(1)}px,0) translate(-50%,-50%)`;
    spot.classList.add('is-active');
    if(lightX!==tx||lightY!==ty)textureFrame=requestAnimationFrame(drawTexture);
  }
  for(const surface of document.querySelectorAll('.texture-surface')){
    let texture;
    surface.addEventListener('pointermove',e=>{
      if(!canTrackTexture()||e.pointerType==='touch')return;
      if(!texture){
        const spot=document.createElement('span');
        spot.className='texture-spotlight';
        spot.setAttribute('aria-hidden','true');
        surface.prepend(spot);
        texture={surface,spot};
      }
      if(activeTexture!==texture){stopTexture();activeTexture=texture;firstTextureFrame=true}
      pointerX=e.clientX;pointerY=e.clientY;
      if(!textureFrame)textureFrame=requestAnimationFrame(drawTexture);
    },{passive:true});
    surface.addEventListener('pointerleave',()=>{if(activeTexture===texture)stopTexture()},{passive:true});
    surface.addEventListener('pointercancel',()=>{if(activeTexture===texture)stopTexture()},{passive:true});
  }
  window.addEventListener('scroll',stopTexture,{passive:true});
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
