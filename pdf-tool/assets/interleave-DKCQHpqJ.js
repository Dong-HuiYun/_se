import{i as e}from"./pdf.worker.min-KLUDWuhO.js";import"./style-bP-cZrpm.js";import{a as t,c as n,f as r,i,m as a,o,p as s,t as c,u as l}from"./common-B9UjyYJg.js";var u=n({title:`雙面掃描交錯合併`,desc:`沒有雙面掃描機時：先掃完所有正面（1, 3, 5…），翻面再掃背面（…6, 4, 2）。把兩份檔案放進來，自動交叉縫合成一份完整文件。`,drop:!1}),d=(e,t)=>`
  <div id="dz${e}" tabindex="0" role="button" class="${i.drop}">
    <input type="file" id="in${e}" accept="application/pdf" hidden />
    <p class="font-semibold">${t}</p>
    <p id="name${e}" class="text-slate-500 text-sm mt-1">點擊或拖曳 PDF 到這裡</p>
  </div>`;u.innerHTML=`
  <div class="grid sm:grid-cols-2 gap-4">
    ${d(`A`,`第一疊：先掃的正面（1, 3, 5…）`)}
    ${d(`B`,`第二疊：翻面後掃的背面（…6, 4, 2）`)}
  </div>
  <div class="${i.card} mt-4 space-y-3">
    <label class="flex items-center gap-2 text-sm">
      <input type="checkbox" id="revB" checked />
      第二疊是倒序掃描（翻面後從最後一頁開始掃），自動反轉
    </label>
    <button id="runBtn" disabled class="${i.primary}">交錯合併並下載</button>
  </div>`;var f={A:null,B:null};async function p(t,n){r(`讀取中…`);try{let i=await e.load(await l(n));f[t]={doc:i,n:i.getPageCount(),name:n.name},c(`name${t}`).innerHTML=`${o(n.name)} · ${f[t].n} 頁`,c(`runBtn`).disabled=!(f.A&&f.B),r(f.A&&f.B&&f.A.n!==f.B.n?`提醒：兩份頁數不同（A ${f.A.n} 頁、B ${f.B.n} 頁），多出來的頁面會接在最後面`:``)}catch(e){a(e)}}s(([e])=>p(`A`,e),`dzA`,`inA`),s(([e])=>p(`B`,e),`dzB`,`inB`),c(`runBtn`).addEventListener(`click`,async()=>{c(`runBtn`).disabled=!0;try{let{A:n,B:i}=f,a=await e.create(),o=Array.from({length:n.n},(e,t)=>t),s=Array.from({length:i.n},(e,t)=>t);c(`revB`).checked&&s.reverse();let l=await a.copyPages(n.doc,o),u=await a.copyPages(i.doc,s);for(let e=0;e<Math.max(l.length,u.length);e++)l[e]&&a.addPage(l[e]),u[e]&&a.addPage(u[e]);t(await a.save(),`interleaved.pdf`),r(`已合併成 ${l.length+u.length} 頁`)}catch(e){a(e)}finally{c(`runBtn`).disabled=!1}});