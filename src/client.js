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
  // One viewport-space cursor and one opacity animate every clipped surface.
  // All spotlights share the same document-space centre and lattice phase,
  // so the glow crosses panel boundaries instead of restarting at each one.
  const finePointer=matchMedia('(hover: hover) and (pointer: fine)');
  const canTrackTexture=()=>finePointer.matches&&!reducedMotion.matches;
  const textures=[...document.querySelectorAll('.texture-surface')].map(surface=>{
    const spot=document.createElement('span');
    spot.className='texture-spotlight';
    spot.setAttribute('aria-hidden','true');
    surface.prepend(spot);
    return {surface,spot,active:false,left:0,top:0,right:0,bottom:0};
  });
  let textureFrame=0, hasPointer=false, geometryDirty=true, initialized=false;
  let targetX=0,targetY=0,lightX=0,lightY=0,strength=0,lastTick=0,size=0,pitch=26;
  const phase=value=>((-value%pitch)+pitch)%pitch;
  function hideTexture(texture){
    if(!texture.active)return;
    texture.active=false;
    texture.spot.classList.remove('is-active');
  }
  function stopTexture(){
    if(textureFrame)cancelAnimationFrame(textureFrame);
    textureFrame=0;hasPointer=false;initialized=false;strength=0;lastTick=0;
    textures.forEach(hideTexture);
  }
  function queueTexture(){
    if(textures.length&&canTrackTexture()&&!textureFrame)textureFrame=requestAnimationFrame(drawTexture);
  }
  function refreshGeometry(){
    geometryDirty=true;
    queueTexture();
  }
  function measureTextures(){
    geometryDirty=false;
    if(!textures.length)return;
    // Group layout reads before style writes, and reuse the geometry until
    // a resize or layout change. Document coordinates also follow scrolling.
    size=textures[0].spot.getBoundingClientRect().width||Math.min(650,innerWidth*.85);
    pitch=parseFloat(getComputedStyle(textures[0].surface).getPropertyValue('--texture-pitch'))||26;
    for(const texture of textures){
      const {surface}=texture;
      const rect=surface.getBoundingClientRect();
      texture.left=rect.left+window.scrollX+surface.clientLeft;
      texture.top=rect.top+window.scrollY+surface.clientTop;
      texture.right=texture.left+surface.clientWidth;
      texture.bottom=texture.top+surface.clientHeight;
    }
    for(const {surface,left,top} of textures){
      surface.style.setProperty('--texture-grid-x',phase(left)+'px');
      surface.style.setProperty('--texture-grid-y',phase(top)+'px');
    }
  }
  function drawTexture(now){
    textureFrame=0;
    if(!canTrackTexture()){stopTexture();return}
    if(geometryDirty)measureTextures();
    if(!hasPointer&&strength===0){lastTick=0;initialized=false;return}
    const dt=lastTick?Math.min(40,Math.max(1,now-lastTick)):16.67;
    lastTick=now;
    const blend=1-Math.exp(-dt/43);
    lightX+=(targetX-lightX)*blend;
    lightY+=(targetY-lightY)*blend;
    if(Math.abs(targetX-lightX)<.25)lightX=targetX;
    if(Math.abs(targetY-lightY)<.25)lightY=targetY;
    const targetStrength=hasPointer?1:0;
    strength+=(targetStrength-strength)*(1-Math.exp(-dt/(hasPointer?75:105)));
    if(Math.abs(strength-targetStrength)<.004)strength=targetStrength;
    const ratio=Math.min(2,window.devicePixelRatio||1);
    const left=Math.round((lightX+window.scrollX-size/2)*ratio)/ratio;
    const top=Math.round((lightY+window.scrollY-size/2)*ratio)/ratio;
    const right=left+size,bottom=top+size;
    const phaseX=phase(left),phaseY=phase(top);
    // Each matching panel receives its piece of the very same spotlight.
    // Its overflow clips the colour correctly at the edge; nothing fades
    // independently at that edge and the neighbouring dots stay aligned.
    for(const texture of textures){
      if(!strength||right<=texture.left||left>=texture.right||bottom<=texture.top||top>=texture.bottom){
        hideTexture(texture);continue;
      }
      const {spot}=texture;
      spot.style.transform='translate3d('+(left-texture.left)+'px,'+(top-texture.top)+'px,0)';
      spot.style.setProperty('--texture-phase-x',phaseX+'px');
      spot.style.setProperty('--texture-phase-y',phaseY+'px');
      spot.style.setProperty('--texture-intensity',strength.toFixed(4));
      if(!texture.active){texture.active=true;spot.classList.add('is-active')}
    }
    if(strength!==targetStrength||(hasPointer&&(lightX!==targetX||lightY!==targetY)))queueTexture();
    else{lastTick=0;if(!hasPointer)initialized=false}
  }
  document.addEventListener('pointermove',e=>{
    if(!canTrackTexture()||e.pointerType==='touch')return;
    targetX=e.clientX;targetY=e.clientY;
    if(!initialized){lightX=targetX;lightY=targetY;initialized=true}
    hasPointer=true;queueTexture();
  },{passive:true});
  function fadeTexture(){hasPointer=false;queueTexture()}
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)fadeTexture()},{passive:true});
  document.addEventListener('pointercancel',fadeTexture,{passive:true});
  window.addEventListener('scroll',()=>{if(hasPointer||strength>0)queueTexture()},{passive:true});
  window.addEventListener('resize',refreshGeometry,{passive:true});
  if('ResizeObserver' in window){
    const textureObserver=new ResizeObserver(refreshGeometry);
    textures.forEach(({surface})=>textureObserver.observe(surface));
  }
  window.addEventListener('blur',stopTexture);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTexture();else refreshGeometry()});
  function texturePreferenceChanged(){if(canTrackTexture())refreshGeometry();else stopTexture()}
  finePointer.addEventListener('change',texturePreferenceChanged);
  reducedMotion.addEventListener('change',texturePreferenceChanged);
  refreshGeometry();
  const form=document.querySelector('#contact-form'),status=document.querySelector('#form-status');
  if(!form||!status)return;
  const btn=form.querySelector('button[type=submit]'),continueLink=document.querySelector('#whatsapp-continue');
  const display=(text,kind)=>{status.textContent=text;status.className=kind;status.focus()};
  const clearLink=()=>{if(continueLink){continueLink.hidden=true;continueLink.removeAttribute('href')}};
  const showLink=url=>{if(continueLink){continueLink.href=url;continueLink.hidden=false}};
  function enquiryLink(data){
    const lines=['Hello Nefron Infotech! I would like to enquire about a project.','','Name: '+data.name];
    if(data.company)lines.push('Company: '+data.company);
    lines.push('Email: '+data.email);
    if(data.phone)lines.push('Phone: '+data.phone);
    lines.push('Service: '+data.service);
    if(data.budget)lines.push('Estimated budget: '+data.budget);
    lines.push('','Project details:',data.message);
    return 'https://wa.me/'+form.dataset.whatsappNumber+'?text='+encodeURIComponent(lines.join('\n'));
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(btn.disabled)return;
    status.textContent='';status.className='';clearLink();
    if(!form.reportValidity())return;
    const fd=new FormData(form);
    const data=Object.fromEntries(['name','company','email','phone','service','budget','message','website'].map(key=>[key,String(fd.get(key)||'').trim()]));
    data.consent=fd.get('consent')==='on';
    if(data.website||data.name.length<2||!data.email||!data.service||data.message.length<15||!data.consent){
      display('Please enter your name, email, service, project description and consent.','error');return;
    }
    const url=enquiryLink(data);
    btn.disabled=true;btn.textContent='Preparing enquiry…';
    try{
      const response=await fetch('/api/enquiries',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
      let result;try{result=await response.json()}catch{result={}}
      if(!response.ok){
        if(response.status>=500){
          display('We could not confirm that your enquiry was saved. You can still send it directly on WhatsApp.','error');
          showLink(url);
        }else display(result.error||'Please check your enquiry and try again.','error');
        return;
      }
      form.reset();
      display('Enquiry saved. Review your prefilled message in WhatsApp and tap Send. If WhatsApp does not open, use the link below.','success');
      showLink(url);
      // Use same-tab navigation rather than an asynchronous popup (which may be blocked).
      try{window.location.assign(url)}catch{}
    }catch{
      display('We could not confirm that your enquiry was saved. You can still send it directly on WhatsApp.','error');
      showLink(url);
    }finally{
      btn.disabled=false;btn.textContent='Continue to WhatsApp';
    }
  });
})();
