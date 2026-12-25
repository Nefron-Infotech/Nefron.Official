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
    const root=document.documentElement;
    const items=[...document.querySelectorAll('.reveal')];
    // Leave already-visible content visible. Observe only below-the-fold elements.
    const below=items.filter(el=>el.getBoundingClientRect().top>=innerHeight);
    items.filter(el=>!below.includes(el)).forEach(el=>el.classList.add('visible'));
    const observer=new IntersectionObserver(entries=>{
      for(const e of entries){if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}}
    },{threshold:.01,rootMargin:'0px 0px 140px 0px'});
    root.classList.add('js-reveal');
    below.forEach(el=>observer.observe(el));
    reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){observer.disconnect();root.classList.remove('js-reveal')}});
    window.addEventListener('pageshow',e=>{if(e.persisted){observer.disconnect();root.classList.remove('js-reveal')}});
  }
  const form=document.querySelector('#contact-form'),status=document.querySelector('#form-status');
  if(!form||!status)return;
  const btn=form.querySelector('button[type=submit]');
  const display=(text,kind)=>{status.textContent=text;status.className=kind;status.focus()};
  form.addEventListener('submit',async e=>{e.preventDefault();status.textContent='';status.className='';if(!form.reportValidity())return;btn.disabled=true;btn.textContent='Sending…';const fd=new FormData(form);const data=Object.fromEntries(fd.entries());data.consent=fd.get('consent')==='on';try{const response=await fetch('/api/enquiries',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});let result;try{result=await response.json()}catch{result={}}if(!response.ok)throw new Error(result.error||'We couldn’t send your enquiry right now. Please try again.');form.reset();display('Thank you! Your enquiry has been received.','success')}catch(err){display(err.message||'Unable to send your enquiry. Please try again.','error')}finally{btn.disabled=false;btn.textContent='Send enquiry'}});
})();
