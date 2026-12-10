import{i as e}from"./pdf.worker.min-DBrFjT0X.js";import"./style-bP-cZrpm.js";import{a as t,c as n,d as r,f as i,i as a,l as o,m as s,n as c,p as l,r as u,t as d}from"./common-6qPOu6r4.js";var f=n({title:`本機隱私塗黑`,desc:`在頁面上框選要遮蓋的區域（身分證、電話等）。輸出時整份文件會轉成圖片，底層文字不會留下，無法反白複製或還原。`});f.innerHTML=`
  <div class="${a.card} space-y-3">
    <p id="info" class="font-semibold text-sm"></p>
    <div class="flex items-center gap-2 flex-wrap">
      <button id="prev" class="${a.secondary}">← 上一頁</button>
      <span id="pageLabel" class="text-sm font-semibold px-1"></span>
      <button id="next" class="${a.secondary}">下一頁 →</button>
      <span class="flex-1"></span>
      <button id="undo" class="${a.secondary}">復原上一個框</button>
      <button id="clearPage" class="${a.secondary}">清除本頁</button>
    </div>
    <p class="text-xs text-slate-500">在頁面上按住滑鼠（或手指）拖曳，畫出要塗黑的範圍。畫面上的半透明黑框只是預覽，輸出時會是完全不透明的純黑。</p>
    <div class="overflow-auto">
      <div class="relative inline-block max-w-full">
        <canvas id="pageCanvas" class="block max-w-full h-auto border border-slate-200"></canvas>
        <canvas id="overlay" class="absolute inset-0 w-full h-full cursor-crosshair touch-none"></canvas>
      </div>
    </div>
    <div class="flex items-center gap-3">
      <button id="runBtn" class="${a.primary}">塗黑並下載（整份轉成圖片）</button>
      <span id="rectCount" class="text-xs text-slate-400"></span>
    </div>
  </div>`;var p=d(`pageCanvas`),m=d(`overlay`),h=null,g=1,_=new Map,v=e=>_.get(e)||[];l(async([e])=>{i(`讀取中…`);try{h?.close(),_.clear(),h=await o(e),d(`info`).textContent=`${e.name} · 共 ${h.numPages} 頁`,f.hidden=!1,await y(1),i(``)}catch(e){s(e)}});async function y(e){g=e;let{canvas:t}=await r(h.doc,e,1.4);p.width=m.width=t.width,p.height=m.height=t.height,p.getContext(`2d`).drawImage(t,0,0),d(`pageLabel`).textContent=`第 ${e} / ${h.numPages} 頁`,d(`prev`).disabled=e<=1,d(`next`).disabled=e>=h.numPages,b()}function b(e){let t=m.getContext(`2d`);t.clearRect(0,0,m.width,m.height),t.fillStyle=`rgba(0,0,0,0.8)`;for(let e of v(g))t.fillRect(e.x*m.width,e.y*m.height,e.w*m.width,e.h*m.height);e&&(t.fillStyle=`rgba(220,38,38,0.35)`,t.fillRect(e.x,e.y,e.w,e.h));let n=[..._.values()].reduce((e,t)=>e+t.length,0);d(`rectCount`).textContent=`已框選 ${n} 個區域（本頁 ${v(g).length} 個）`}var x=e=>{let t=m.getBoundingClientRect();return{x:(e.clientX-t.left)*m.width/t.width,y:(e.clientY-t.top)*m.height/t.height}},S=(e,t)=>({x:Math.min(e.x,t.x),y:Math.min(e.y,t.y),w:Math.abs(e.x-t.x),h:Math.abs(e.y-t.y)}),C=null;m.addEventListener(`pointerdown`,e=>{m.setPointerCapture(e.pointerId),C=x(e)}),m.addEventListener(`pointermove`,e=>{C&&b(S(C,x(e)))}),m.addEventListener(`pointerup`,e=>{if(!C)return;let t=S(C,x(e));if(C=null,t.w>6&&t.h>6){let e=v(g).slice();e.push({x:t.x/m.width,y:t.y/m.height,w:t.w/m.width,h:t.h/m.height}),_.set(g,e)}b()}),d(`prev`).addEventListener(`click`,()=>y(g-1)),d(`next`).addEventListener(`click`,()=>y(g+1)),d(`undo`).addEventListener(`click`,()=>{_.set(g,v(g).slice(0,-1)),b()}),d(`clearPage`).addEventListener(`click`,()=>{_.set(g,[]),b()}),d(`runBtn`).addEventListener(`click`,async()=>{d(`runBtn`).disabled=!0;try{let n=await e.create();for(let e=1;e<=h.numPages;e++){i(`處理第 ${e} / ${h.numPages} 頁…`);let{canvas:t,ptWidth:a,ptHeight:o}=await r(h.doc,e,2),s=t.getContext(`2d`);s.fillStyle=`#000`;for(let n of v(e))s.fillRect(n.x*t.width,n.y*t.height,n.w*t.width,n.h*t.height);let c=await n.embedJpg(await u(t,`image/jpeg`,.92));n.addPage([a,o]).drawImage(c,{x:0,y:0,width:a,height:o})}t(await n.save(),`${c(h.name)}-redacted.pdf`),i(`已下載（原始檔案沒有被改動）`)}catch(e){s(e)}finally{d(`runBtn`).disabled=!1}});