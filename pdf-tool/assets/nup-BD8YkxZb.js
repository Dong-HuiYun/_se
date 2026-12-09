import{i as e,o as t}from"./pdf.worker.min-KLUDWuhO.js";import"./style-bP-cZrpm.js";import{a as n,c as r,d as i,f as a,i as o,l as s,m as c,o as l,p as u,r as d,t as f}from"./common-B9UjyYJg.js";var p=r({title:`發票 N-Up 拼貼`,desc:`把多張單頁的電子發票、收據排成一張 A4（2、4 或 6 張），附裁切虛線，直接列印。`,hint:`可一次選取多個檔案，每一頁都會成為一張拼貼的小圖`,multiple:!0});p.innerHTML=`
  <div class="${o.card} space-y-4">
    <div>
      <p id="summary" class="font-semibold text-sm"></p>
      <ul id="fileList" class="text-xs text-slate-500 mt-1 space-y-0.5"></ul>
    </div>
    <div class="flex items-center gap-4 flex-wrap text-sm text-slate-600">
      <label>每頁張數
        <select id="layout" class="${o.input}">
          <option value="2">2 張（上下）</option><option value="4" selected>4 張（2×2）</option><option value="6">6 張（2×3）</option>
        </select></label>
      <label class="flex items-center gap-1.5"><input type="checkbox" id="cut" checked /> 畫裁切虛線</label>
    </div>
    <div class="flex items-center gap-3">
      <button id="runBtn" class="${o.primary}">產生 A4 拼貼並下載</button>
      <button id="clearBtn" class="${o.secondary}">清除全部</button>
    </div>
  </div>`;var m=[],h={2:{cols:1,rows:2},4:{cols:2,rows:2},6:{cols:2,rows:3}},g=[595.28,841.89];function _(){let e=m.reduce((e,t)=>e+t.numPages,0);p.hidden=m.length===0,f(`summary`).textContent=`共 ${m.length} 個檔案、${e} 頁`,f(`fileList`).innerHTML=m.map(e=>`<li>${l(e.name)} · ${e.numPages} 頁</li>`).join(``)}u(async e=>{a(`讀取 ${e.length} 個檔案…`);for(let t of e)try{m.push(await s(t))}catch(e){c(e)}_(),m.length&&a(``)}),f(`clearBtn`).addEventListener(`click`,()=>{m.splice(0).forEach(e=>e.close()),_(),a(``)}),f(`runBtn`).addEventListener(`click`,async()=>{let r=Number(f(`layout`).value),{cols:o,rows:s}=h[r],l=f(`cut`).checked,u=m.flatMap(e=>Array.from({length:e.numPages},(t,n)=>({s:e,n:n+1})));f(`runBtn`).disabled=!0;try{let c=await e.create(),f=g[0]/o,p=g[1]/s;for(let e=0;e<u.length;e+=r){let n=c.addPage(g);for(let t=0;t<r&&e+t<u.length;t++){let{s:r,n:a}=u[e+t],{canvas:s,ptWidth:l,ptHeight:m}=await i(r.doc,a,2),h=await c.embedJpg(await d(s,`image/jpeg`,.92)),_=Math.min((f-28)/l,(p-28)/m),v=l*_,y=m*_,b=t%o,x=Math.floor(t/o);n.drawImage(h,{x:b*f+(f-v)/2,y:g[1]-(x+1)*p+(p-y)/2,width:v,height:y})}if(l){let e={thickness:.6,color:t(.6,.6,.6),dashArray:[4,3]};for(let t=1;t<o;t++)n.drawLine({start:{x:t*f,y:0},end:{x:t*f,y:g[1]},...e});for(let t=1;t<s;t++)n.drawLine({start:{x:0,y:g[1]-t*p},end:{x:g[0],y:g[1]-t*p},...e})}a(`處理中… ${Math.min(e+r,u.length)} / ${u.length}`)}n(await c.save(),`nup-collage.pdf`),a(`已輸出 ${Math.ceil(u.length/r)} 張 A4`)}catch(e){c(e)}finally{f(`runBtn`).disabled=!1}});