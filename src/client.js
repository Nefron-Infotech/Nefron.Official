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
  const form=document.querySelector('#contact-form'),status=document.querySelector('#form-status');
  if(!form||!status)return;
  const btn=form.querySelector('button[type=submit]');
  const display=(text,kind)=>{status.textContent=text;status.className=kind;status.focus()};
  form.addEventListener('submit',async e=>{e.preventDefault();status.textContent='';status.className='';if(!form.reportValidity())return;btn.disabled=true;btn.textContent='Sending…';const fd=new FormData(form);const data=Object.fromEntries(fd.entries());data.consent=fd.get('consent')==='on';try{const response=await fetch('/api/enquiries',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});let result;try{result=await response.json()}catch{result={}}if(!response.ok)throw new Error(result.error||'We couldn’t send your enquiry right now. Please try again.');form.reset();display('Thank you! Your enquiry has been received.','success')}catch(err){display(err.message||'Unable to send your enquiry. Please try again.','error')}finally{btn.disabled=false;btn.textContent='Send enquiry'}});
})();
