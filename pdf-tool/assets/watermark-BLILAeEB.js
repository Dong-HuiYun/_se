import{a as e,i as t,o as n}from"./pdf.worker.min-DBrFjT0X.js";import"./style-bP-cZrpm.js";import{a as r,c as i,f as a,i as o,m as s,n as c,p as l,r as u,t as d,u as f}from"./common-6qPOu6r4.js";var p=i({title:`浮水印與頁碼`,desc:`壓上可調透明度、傾斜角與密度的防偽浮水印，並可補上統一格式的頁碼。`});p.innerHTML=`
  <div class="${o.card} space-y-5">
    <p id="info" class="font-semibold text-sm"></p>

    <fieldset class="space-y-3">
      <label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" id="wmOn" checked /> 加上浮水印</label>
      <input id="wmText" type="text" value="僅供 ○○ 審查使用，轉載無效" class="${o.input} w-full" />
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm text-slate-600">
        <label>透明度 <span id="opacityVal">20</span>%
          <input id="wmOpacity" type="range" min="5" max="60" value="20" class="w-full" /></label>
        <label>傾斜角 <span id="angleVal">30</span>°
          <input id="wmAngle" type="range" min="-60" max="60" value="30" class="w-full" /></label>
        <label>字體大小
          <input id="wmSize" type="number" min="12" max="120" value="40" class="${o.input} w-full" /></label>
        <label>排列密度
          <select id="wmDensity" class="${o.input} w-full">
            <option value="1.2">稀疏</option><option value="0.6" selected>中等</option><option value="0.2">緊密</option>
          </select></label>
      </div>
    </fieldset>

    <fieldset class="space-y-3">
      <label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" id="pnOn" /> 補上頁碼</label>
      <div class="flex gap-3 flex-wrap text-sm text-slate-600">
        <label>格式
          <select id="pnFormat" class="${o.input}">
            <option value="pageof">Page 1 of 20</option><option value="slash">1 / 20</option><option value="dash">- 1 -</option>
          </select></label>
        <label>位置
          <select id="pnPos" class="${o.input}"><option value="center">置中</option><option value="right">靠右</option></select></label>
      </div>
    </fieldset>

    <button id="runBtn" class="${o.primary}">套用並下載</button>
  </div>`,d(`wmOpacity`).addEventListener(`input`,e=>d(`opacityVal`).textContent=e.target.value),d(`wmAngle`).addEventListener(`input`,e=>d(`angleVal`).textContent=e.target.value);var m=null,h=``;l(async([e])=>{a(`讀取中…`);try{m=await f(e);let n=(await t.load(m)).getPageCount();h=e.name,d(`info`).textContent=`${e.name} · 共 ${n} 頁`,p.hidden=!1,a(``)}catch(e){s(e)}});function g(e,t,n){let r=`600 ${t}px "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif`,i=document.createElement(`canvas`).getContext(`2d`);i.font=r;let a=Math.ceil(i.measureText(e).width)+8,o=Math.ceil(t*1.4),s=n*Math.PI/180,c=Math.ceil(Math.abs(a*Math.cos(s))+Math.abs(o*Math.sin(s))),l=Math.ceil(Math.abs(a*Math.sin(s))+Math.abs(o*Math.cos(s))),u=document.createElement(`canvas`);u.width=c,u.height=l;let d=u.getContext(`2d`);return d.font=r,d.fillStyle=`#444`,d.textAlign=`center`,d.textBaseline=`middle`,d.translate(c/2,l/2),d.rotate(-s),d.fillText(e,0,0),u}d(`runBtn`).addEventListener(`click`,async()=>{let i=d(`wmOn`).checked,o=d(`pnOn`).checked;if(!i&&!o)return a(`請至少勾選一項：浮水印或頁碼`,!0);let l=d(`wmText`).value.trim();if(i&&!l)return a(`請輸入浮水印文字`,!0);d(`runBtn`).disabled=!0,a(`處理中…`);try{let s=await t.load(m),f=s.getPages();if(i){let e=Number(d(`wmOpacity`).value)/100,t=Number(d(`wmDensity`).value),n=g(l,Number(d(`wmSize`).value)*2,Number(d(`wmAngle`).value)),r=await s.embedPng(await u(n)),i=n.width/2,a=n.height/2,o=i*(1+t),c=a*(1+t);for(let t of f){let{width:n,height:s}=t.getSize(),l=0;for(let u=0;u<s;u+=c,l++)for(let s=l%2?-o/2:0;s<n;s+=o)t.drawImage(r,{x:s,y:u,width:i,height:a,opacity:e})}}if(o){let t=await s.embedFont(e.Helvetica),r=d(`pnFormat`).value,i=d(`pnPos`).value,a=f.length;f.forEach((e,o)=>{let s={pageof:`Page ${o+1} of ${a}`,slash:`${o+1} / ${a}`,dash:`- ${o+1} -`}[r],c=t.widthOfTextAtSize(s,10),{width:l}=e.getSize(),u=i===`center`?(l-c)/2:l-36-c;e.drawText(s,{x:u,y:20,size:10,font:t,color:n(.2,.2,.2)})})}r(await s.save(),`${c(h)}-stamped.pdf`),a(`已下載`)}catch(e){s(e)}finally{d(`runBtn`).disabled=!1}});