import { NextResponse } from "next/server";

const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

/** Standalone embed script — inject on any external site. */
export async function GET() {
  const script = `(function(){
  var APP="${APP_URL}";
  var STORAGE_KEY="ms_visitor_id";
  function uid(){
    var id=localStorage.getItem(STORAGE_KEY);
    if(!id){id="v_"+Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem(STORAGE_KEY,id);}
    return id;
  }
  var btn=document.createElement("button");
  btn.setAttribute("aria-label","Open chat");
  btn.innerHTML="💬";
  btn.style.cssText="position:fixed;bottom:20px;right:20px;z-index:99999;width:56px;height:56px;border-radius:9999px;border:none;background:#1e40af;color:#fff;font-size:22px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.2)";
  var panel=document.createElement("div");
  panel.style.cssText="display:none;position:fixed;bottom:88px;right:20px;z-index:99999;width:360px;max-width:calc(100vw - 40px);height:480px;max-height:calc(100vh - 120px);background:#fff;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.18);flex-direction:column;overflow:hidden;font-family:system-ui,sans-serif";
  var head=document.createElement("div");
  head.textContent="Medicaid Success Assistant";
  head.style.cssText="padding:12px 16px;background:#1e40af;color:#fff;font-weight:600;font-size:14px";
  var log=document.createElement("div");
  log.style.cssText="flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px";
  var form=document.createElement("form");
  form.style.cssText="display:flex;gap:8px;padding:12px;border-top:1px solid #e2e8f0";
  var input=document.createElement("input");
  input.placeholder="Ask a question…";
  input.style.cssText="flex:1;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;font-size:14px";
  var send=document.createElement("button");
  send.type="submit";
  send.textContent="Send";
  send.style.cssText="background:#1e40af;color:#fff;border:none;border-radius:8px;padding:8px 12px;font-size:13px;cursor:pointer";
  form.appendChild(input);form.appendChild(send);
  panel.appendChild(head);panel.appendChild(log);panel.appendChild(form);
  var open=false, convId=null, busy=false;
  function bubble(text, who){
    var b=document.createElement("div");
    b.textContent=text;
    b.style.cssText="max-width:85%;padding:8px 12px;border-radius:12px;font-size:13px;line-height:1.4;align-self:"+(who==="user"?"flex-end":"flex-start")+";background:"+(who==="user"?"#dbeafe":"#f1f5f9");
    log.appendChild(b);log.scrollTop=log.scrollHeight;
  }
  btn.onclick=function(){open=!open;panel.style.display=open?"flex":"none";};
  form.onsubmit=function(e){
    e.preventDefault();
    var msg=input.value.trim();
    if(!msg||busy)return;
    busy=true;input.value="";bubble(msg,"user");
    fetch(APP+"/api/widget/chat",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({message:msg,visitor_id:uid(),conversation_id:convId})
    }).then(function(r){return r.json()}).then(function(d){
      if(d.conversation_id)convId=d.conversation_id;
      bubble(d.reply||d.error||"Something went wrong.","assistant");
    }).catch(function(){bubble("Network error — try again.","assistant");})
    .finally(function(){busy=false;});
  };
  document.body.appendChild(btn);
  document.body.appendChild(panel);
})();`;

  return new NextResponse(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
