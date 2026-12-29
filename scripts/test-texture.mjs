import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function runTextureTest(run,assert){
  const listeners=()=>({
    callbacks:new Map(),
    addEventListener(event,fn){const list=this.callbacks.get(event)||[];list.push(fn);this.callbacks.set(event,list)},
    emit(event,detail={}){for(const fn of this.callbacks.get(event)||[])fn(detail)}
  });
  const style=()=>({transform:'',setProperty(name,value){this[name]=value}});
  const classes=()=>({values:new Set(),add(name){this.values.add(name)},remove(name){this.values.delete(name)},contains(name){return this.values.has(name)}});
  const window={...listeners(),scrollX:0,scrollY:0,devicePixelRatio:1};
  const surfaces=[0,400,800].map(top=>({
    top,clientLeft:0,clientTop:0,clientWidth:1200,clientHeight:400,style:style(),
    getBoundingClientRect(){return {left:-window.scrollX,top:this.top-window.scrollY,width:1200,height:400}},
    prepend(spot){this.spot=spot}
  }));
  const document={...listeners(),querySelector(){return null},querySelectorAll(selector){return selector==='.texture-surface'?surfaces:[]},
    createElement(){return {style:style(),classList:classes(),setAttribute(){},getBoundingClientRect(){return {width:650}}}}
  };
  const media=new Map();
  const matchMedia=query=>{
    if(!media.has(query))media.set(query,{...listeners(),matches:query.includes('pointer: fine')});
    return media.get(query)
  };
  const queue=new Map();let id=0,clock=0;
  const requestAnimationFrame=fn=>{queue.set(++id,fn);return id};
  const cancelAnimationFrame=id=>queue.delete(id);
  const frame=()=>{clock+=1000/60;const pending=[...queue.values()];queue.clear();pending.forEach(fn=>fn(clock))};
  const drain=()=>{for(let i=0;queue.size&&i<180;i++)frame();assert.equal(queue.size,0,'animation idles after settling')};
  const move=(y,type='mouse')=>document.emit('pointermove',{clientX:600,clientY:y,pointerType:type});
  const active=i=>surfaces[i].spot.classList.contains('is-active');
  const intensity=i=>Number(surfaces[i].spot.style['--texture-intensity']);
  const globalTop=i=>Number(surfaces[i].spot.style.transform.match(/translate3d\([^,]+,([^p]+)px/)[1])+surfaces[i].top;
  const assertShared=(a,b)=>{
    assert.ok(active(a)&&active(b),'both panels must show the same spotlight near a boundary');
    assert.equal(globalTop(a),globalTop(b),'same document-space centre');
    assert.equal(intensity(a),intensity(b),'no independent fade at the boundary');
    assert.equal(surfaces[a].spot.style['--texture-phase-y'],surfaces[b].spot.style['--texture-phase-y'],'one aligned lattice');
  };
  run({window,document,matchMedia,requestAnimationFrame,cancelAnimationFrame,getComputedStyle:()=>({getPropertyValue:()=> '26px'}),innerWidth:1200});
  drain();
  assert.equal(surfaces[1].style['--texture-grid-y'], '16px');
  move(350);drain();assertShared(0,1);assert.ok(!active(2));
  const before=globalTop(0);move(450);frame();assertShared(0,1);
  assert.ok(globalTop(0)>before&&globalTop(0)<125,'crossing the border eases rather than jumping');
  drain();assertShared(0,1);assert.equal(globalTop(0),125);assert.equal(intensity(0),1);
  window.scrollY=400;window.emit('scroll');drain();
  assert.ok(!active(0));assertShared(1,2);assert.equal(globalTop(2),525);
  document.emit('pointerout',{relatedTarget:{}});drain();assertShared(1,2);
  document.emit('pointerout',{relatedTarget:null});frame();assertShared(1,2);
  assert.ok(intensity(1)>0&&intensity(1)<1,'leaving the page fades smoothly');
  drain();assert.ok(surfaces.every((_,i)=>!active(i)));
  move(450,'touch');drain();assert.ok(surfaces.every((_,i)=>!active(i)));
  move(450);drain();assertShared(1,2);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.matches=true;motion.emit('change');
  assert.ok(surfaces.every((_,i)=>!active(i)));assert.equal(queue.size,0);
}

const client=readFileSync(new URL('../src/client.js',import.meta.url),'utf8');
runTextureTest(context=>runInNewContext(client,context),assert);
console.log('Continuous texture animation: boundary crossing, shared lattice, scroll, smooth fade and reduced-motion checks passed.');
