import{i as e}from"./pdf.worker.min-KLUDWuhO.js";import"./style-bP-cZrpm.js";import{a as t,c as n,f as r,h as i,i as a,m as o,n as s,p as c,t as l,u}from"./common-B9UjyYJg.js";function d(e,t){let n=e.replace(/\s*([-~–])\s*/g,`$1`),r=[];for(let e of n.split(/[,，、\s]+/).filter(Boolean)){let n=e.match(/^(\d+)(?:[-~–](\d+))?$/);if(!n)throw Error(`看不懂「${e}」，請用像 1-3, 5, 8-10 的格式`);let i=Number(n[1]),a=n[2]?Number(n[2]):i;if(i<1||a>t||i>a)throw Error(`「${e}」超出範圍（這份文件共 ${t} 頁）`);r.push(Array.from({length:a-i+1},(e,t)=>i-1+t))}if(!r.length)throw Error(`請輸入頁碼區間，例如 1-3, 5, 8-10`);return r}var f=n({title:`分割與擷取頁面`,desc:`輸入頁碼區間擷取成新檔案，或每 N 頁自動切分成獨立的 PDF。`});f.innerHTML=`
  <div class="${a.card} space-y-4">
    <p id="info" class="font-semibold text-sm"></p>

    <label class="flex items-start gap-2 text-sm">
      <input type="radio" name="mode" value="extract" checked class="mt-1" />
      <span>擷取：把下方頁碼合併成<strong>一個</strong>新檔案</span>
    </label>
    <label class="flex items-start gap-2 text-sm">
      <input type="radio" name="mode" value="ranges" class="mt-1" />
      <span>分開：下方每個區間各自輸出成<strong>一個檔案</strong></span>
    </label>
    <input id="ranges" type="text" placeholder="例如 1-3, 5, 8-10" class="${a.input} w-full sm:w-80 block" />

    <label class="flex items-center gap-2 text-sm">
      <input type="radio" name="mode" value="every" />
      <span>每 <input id="everyN" type="number" min="1" value="5" class="${a.input} w-16" /> 頁自動切成一個檔案</span>
    </label>

    <div class="flex items-center gap-3">
      <button id="runBtn" class="${a.primary}">分割並下載</button>
      <span class="text-xs text-slate-400">輸出多個檔案時，瀏覽器可能會詢問是否允許下載多個檔案</span>
    </div>
  </div>`;var p=null,m=``;c(async([t])=>{r(`讀取中…`);try{p=await e.load(await u(t)),m=t.name,l(`info`).textContent=`${t.name} · 共 ${p.getPageCount()} 頁`,f.hidden=!1,r(``)}catch(e){o(e)}}),l(`runBtn`).addEventListener(`click`,async()=>{let n=document.querySelector(`input[name=mode]:checked`).value,a=p.getPageCount(),c;try{if(n===`every`){let e=parseInt(l(`everyN`).value,10);if(!(e>=1))throw Error(`每份頁數必須是 1 以上的整數`);c=[];for(let t=0;t<a;t+=e)c.push(Array.from({length:Math.min(e,a-t)},(e,n)=>t+n))}else c=d(l(`ranges`).value,a),n===`extract`&&(c=[c.flat()])}catch(e){return r(e.message,!0)}l(`runBtn`).disabled=!0;try{let a=s(m);for(let r=0;r<c.length;r++){let o=await e.create();(await o.copyPages(p,c[r])).forEach(e=>o.addPage(e));let s=n===`extract`?`${a}-extract.pdf`:`${a}-part${r+1}.pdf`;t(await o.save(),s),r<c.length-1&&await i(300)}r(`已輸出 ${c.length} 個檔案`)}catch(e){o(e)}finally{l(`runBtn`).disabled=!1}});