/** Choose the largest title that fits, using one or two lines with actual font metrics.
 * A size adjustment is a maximum, not a reason to clip neighbouring fields. */
export function fitTitle(text,maxSize,width,height,measure,maxLines=2){
 const value=String(text).trim().replace(/\s+/g,' ');
 if(!value||width<=0||height<=0||maxSize<=0)return {lines:[value],size:0};
 const words=value.split(' '),candidates=[[value]];
 if(maxLines>1)for(let i=1;i<words.length;i++)candidates.push([words.slice(0,i).join(' '),words.slice(i).join(' ')]);
 let best={lines:[value],size:0};
 for(const lines of candidates){
  const maxWidth=Math.max(...lines.map(line=>measure(line,maxSize)),.0001);
  // Reserve a small margin for antialiasing and font ascenders/descenders.
  const size=Math.min(maxSize,maxSize*width/maxWidth,height/lines.length)*.98;
  if(size>best.size+.01)best={lines,size};
 }
 return best;
}

/** Fit all dynamic card titles, including newly mounted hover-inspector cards.
 * Only observe the bounded title boxes; updating line spans cannot resize them. */
export function installCardType(){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const selector='.card-art .card-n,.card-art .card-t',observed=new Set(),pending=new Set();
 let scheduled=false;
 function enqueue(e){
  pending.add(e);
  if(!scheduled){scheduled=true;requestAnimationFrame(flush)}
 }
 function flush(){
  scheduled=false;
  // Read every box before writing, avoiding layout thrash on deck-builder lists.
  const jobs=[];
  for(const node of pending){
   if(!node.isConnected)continue;
   const css=getComputedStyle(node),width=parseFloat(css.width),height=parseFloat(css.height);
   if(!width||!height)continue;
   const text=node.dataset.fitText||node.textContent;node.dataset.fitText=text;node.setAttribute('aria-label',text);
   const isType=node.classList.contains('card-t'),cardWidth=parseFloat(getComputedStyle(node.closest('.card-art')).width);
   const max=cardWidth*(isType?(node.closest('.combat') ? .0245 : .028):(node.closest('.combat') ? .05 : .055));
   const font=css.fontWeight+' ';
   const fitted=fitTitle(text,max,width-0.25,height,(line,size)=>{ctx.font=font+size+'px '+css.fontFamily;return ctx.measureText(line).width},isType?1:2);
   if(fitted.size>0)jobs.push({node,fitted});
  }
  pending.clear();
  for(const {node,fitted} of jobs){
   const key=fitted.size.toFixed(3)+'|'+fitted.lines.join('|');
   if(node.dataset.fitKey===key)continue;
   node.dataset.fitKey=key;node.style.fontSize=fitted.size+'px';
   node.replaceChildren(...fitted.lines.map(line=>{const span=document.createElement('span');span.className='fitted-line';span.textContent=line;return span}));
  }
 }
 const resize=new ResizeObserver(entries=>entries.forEach(e=>enqueue(e.target)));
 function visit(node,fn){if(node.nodeType!==1)return;if(node.matches(selector))fn(node);node.querySelectorAll(selector).forEach(fn)}
 function add(e){if(!observed.has(e)){observed.add(e);resize.observe(e);enqueue(e)}}
 function remove(e){if(observed.delete(e)){resize.unobserve(e);pending.delete(e)}}
 document.querySelectorAll(selector).forEach(add);
 new MutationObserver(records=>{for(const r of records){r.removedNodes.forEach(n=>visit(n,remove));r.addedNodes.forEach(n=>visit(n,add))}}).observe(document.body,{childList:true,subtree:true});
 document.fonts?.ready.then(()=>observed.forEach(enqueue));
 document.fonts?.addEventListener('loadingdone',()=>observed.forEach(enqueue));
}
