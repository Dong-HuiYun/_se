import{i as e}from"./pdf.worker.min-KLUDWuhO.js";import"./style-bP-cZrpm.js";import{a as t,c as n,d as r,f as i,i as a,l as o,m as s,n as c,p as l,r as u,s as d,t as f}from"./common-B9UjyYJg.js";var p=n({title:`PDF 壓縮`,desc:`輕量最佳化（保留文字），或把每頁轉成較低解析度的圖片來大幅縮小檔案，適合遇到上傳大小限制時使用。`});p.innerHTML=`
  <div class="${a.card} space-y-4">
    <p id="info" class="font-semibold text-sm"></p>

    <label class="flex items-start gap-2 text-sm">
      <input type="radio" name="mode" value="light" checked class="mt-1" />
      <span><strong>輕量最佳化</strong>：重建檔案、移除沒用到的物件。文字維持可選取，但通常只能縮小一點。</span>
    </label>
    <label class="flex items-start gap-2 text-sm">
      <input type="radio" name="mode" value="strong" class="mt-1" />
      <span><strong>轉成圖片壓縮</strong>：每頁重新取樣成 JPEG，可大幅縮小，但<strong>文字會變成圖片、無法再選取或搜尋</strong>。</span>
    </label>

    <div id="strongOpts" class="flex gap-4 flex-wrap text-sm text-slate-600 pl-6">
      <label>畫質
        <select id="quality" class="${a.input}">
          <option value="0.85">高</option><option value="0.65" selected>中</option><option value="0.45">低</option>
        </select></label>
      <label>解析度
        <select id="dpi" class="${a.input}">
          <option value="150">150 dpi</option><option value="120" selected>120 dpi</option><option value="96">96 dpi</option>
        </select></label>
    </div>

    <button id="runBtn" class="${a.primary}">開始壓縮</button>
    <div id="result" class="text-sm space-y-2"></div>
  </div>`;var m=null,h=null;document.querySelectorAll(`input[name=mode]`).forEach(e=>e.addEventListener(`change`,()=>{f(`strongOpts`).style.opacity=document.querySelector(`input[name=mode]:checked`).value===`strong`?`1`:`0.4`})),f(`strongOpts`).style.opacity=`0.4`,l(async([e])=>{i(`讀取中…`);try{m?.close(),m=await o(e),h=null,f(`result`).innerHTML=``,f(`info`).textContent=`${e.name} · ${m.numPages} 頁 · ${d(m.bytes.length)}`,p.hidden=!1,i(``)}catch(e){s(e)}}),f(`runBtn`).addEventListener(`click`,async()=>{let n=document.querySelector(`input[name=mode]:checked`).value;f(`runBtn`).disabled=!0,f(`result`).innerHTML=``;try{let o;if(n===`light`){i(`最佳化中…`);let t=await e.load(m.bytes),n=await e.create();(await n.copyPages(t,t.getPageIndices())).forEach(e=>n.addPage(e)),o=await n.save({useObjectStreams:!0})}else{let t=Number(f(`dpi`).value)/72,n=Number(f(`quality`).value),a=await e.create();for(let e=1;e<=m.numPages;e++){i(`壓縮第 ${e} / ${m.numPages} 頁…`);let{canvas:o,ptWidth:s,ptHeight:c}=await r(m.doc,e,t),l=await a.embedJpg(await u(o,`image/jpeg`,n));a.addPage([s,c]).drawImage(l,{x:0,y:0,width:s,height:c})}o=await a.save()}h=o;let s=(1-o.length/m.bytes.length)*100;f(`result`).innerHTML=`
      <p>${d(m.bytes.length)} → <strong>${d(o.length)}</strong>
        （${s>=0?`縮小 ${s.toFixed(0)}%`:`反而變大 ${(-s).toFixed(0)}%`}）</p>
      ${s<0?`<p class="text-orange-700">壓縮後比原檔更大，建議不要使用這份結果（純文字 PDF 轉成圖片常會這樣）。</p>`:``}
      <button id="dlBtn" class="${a.primary}">下載壓縮後的 PDF</button>`,f(`dlBtn`).addEventListener(`click`,()=>t(h,`${c(m.name)}-compressed.pdf`)),i(``)}catch(e){s(e)}finally{f(`runBtn`).disabled=!1}});