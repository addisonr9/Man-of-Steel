// Short-lived procedural fire: low-resolution heat field, upscaled with smoothing.
function startForgeFire(canvas,duration=2100){
 if(!canvas||matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
 const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
 const w=100,h=90,heat=new Float32Array(w*h),next=new Float32Array(w*h);
 const buf=document.createElement('canvas');buf.width=w;buf.height=h;const bc=buf.getContext('2d');if(!bc)return ()=>{};
 const pixels=bc.createImageData(w,h),sparks=[];let raf=0,stopped=false,begin=performance.now(),last=0;
 function resize(){canvas.width=Math.min(800,Math.max(1,Math.round(canvas.clientWidth*1.5)));canvas.height=Math.min(1500,Math.max(1,Math.round(canvas.clientHeight*1.5)));}
 resize();
 function step(now){if(stopped||now-begin>duration)return;if(now-last<25){raf=requestAnimationFrame(step);return;}last=now;
  for(let x=0;x<w;x++)heat[(h-1)*w+x]=Math.random()*.7+.3;
  for(let y=0;y<h-1;y++)for(let x=0;x<w;x++){const a=(y+1)*w, b=Math.min(h-1,y+2)*w;let v=(heat[a+Math.max(0,x-1)]+heat[a+x]+heat[a+Math.min(w-1,x+1)]+heat[b+x])*.25;next[y*w+x]=Math.max(0,v-(.007+Math.random()*.022));}
  next.set(heat.subarray((h-1)*w),(h-1)*w);heat.set(next);
  for(let i=0;i<heat.length;i++){let v=Math.min(1,heat[i]*1.35),j=i*4;pixels.data[j]=Math.min(255,v*650);pixels.data[j+1]=Math.max(0,Math.min(255,(v-.25)*480));pixels.data[j+2]=Math.max(0,Math.min(220,(v-.7)*700));pixels.data[j+3]=Math.round(Math.min(1,v*1.25)*240);}
  bc.putImageData(pixels,0,0);const W=canvas.width,H=canvas.height;ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.drawImage(buf,0,H*.43,W,H*.7);
  for(let i=0;i<6;i++)if(sparks.length<170)sparks.push({x:W*(.1+Math.random()*.8),y:H*(.85+Math.random()*.15),vx:(Math.random()-.5)*W*.018,vy:-H*(.007+Math.random()*.016),life:1,size:1+Math.random()*2});
  ctx.globalCompositeOperation='lighter';for(let i=sparks.length-1;i>=0;i--){let p=sparks[i];p.x+=p.vx;p.y+=p.vy;p.vy*=.989;p.life-=.019;if(p.life<=0){sparks.splice(i,1);continue;}ctx.strokeStyle='rgba(255,160,65,'+p.life+')';ctx.lineWidth=p.size;ctx.beginPath();ctx.moveTo(p.x-p.vx*2,p.y-p.vy*2);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle='rgba(255,235,170,'+p.life+')';ctx.fillRect(p.x,p.y,p.size,p.size);}
  ctx.globalCompositeOperation='source-over';raf=requestAnimationFrame(step);
 }
 raf=requestAnimationFrame(step);return ()=>{stopped=true;cancelAnimationFrame(raf);ctx.clearRect(0,0,canvas.width,canvas.height);};
}
