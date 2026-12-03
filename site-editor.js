(() => {
  "use strict";
  const cfg=window.TYLKA_SUPABASE_CONFIG||{};
  if(!cfg.url||!cfg.anonKey||!window.supabase)return;
  const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
  const OWNER_ID="7a8cd586-c68f-4078-b61d-a87f3842b07e";
  let isAdmin=false,active=false,changes=[];
  const page=location.pathname.split("/").pop()||"index.html";
  const autoEdit=new URLSearchParams(location.search).get("edit")==="1";
  const esc=s=>String(s).replace(/\\/g,"\\\\").replace(/"/g,'\\"');
  const keyFor=el=>{
    if(el.dataset.siteEditKey)return el.dataset.siteEditKey;
    if(el.id)return "id:"+el.id;
    const parts=[];let node=el;
    while(node&&node!==document.body){
      let part=node.tagName.toLowerCase();
      if(node.id){part+="#"+node.id;parts.unshift(part);break;}
      const siblings=node.parentElement?[...node.parentElement.children].filter(x=>x.tagName===node.tagName):[];
      if(siblings.length>1)part+=":nth-of-type("+(siblings.indexOf(node)+1)+")";
      parts.unshift(part);node=node.parentElement;
    }
    return "path:"+parts.join(">");
  };
  const selectorFor=key=>key.startsWith("id:")?"#"+CSS.escape(key.slice(3)):key.startsWith("path:")?key.slice(5):'[data-site-edit-key="'+esc(key)+'"]';
  async function loadContent(){
    const {data,error}=await client.from("site_content_items").select("page_key,element_key,content_text").eq("page_key",page);
    if(error)return;
    (data||[]).forEach(row=>{try{const el=document.querySelector(selectorFor(row.element_key));if(el&&row.content_text!=null)el.textContent=row.content_text;}catch{}});
  }
  function setActive(value){
    active=!!value;
    const b=document.querySelector(".visual-edit-toggle");
    if(b){b.classList.toggle("is-active",active);b.textContent=active?"✓ Finish editing":"✎ Edit page";}
    document.body.classList.toggle("visual-editing",active);
    if(!active)showReview();
  }
  function toolbar(){
    const b=document.createElement("button");b.type="button";b.className="visual-edit-toggle";b.textContent="✎ Edit page";b.hidden=!isAdmin;
    b.addEventListener("click",()=>setActive(!active));
    document.body.append(b);
  }
  function reviewPanel(){
    let p=document.getElementById("visual-edit-review");if(p)return p;
    p=document.createElement("section");p.id="visual-edit-review";p.className="visual-edit-review";p.hidden=true;
    p.innerHTML='<h2>Review page changes</h2><p>Check your edits before publishing them to everyone.</p><div class="visual-edit-change-list"></div><button type="button" class="button button-dark" data-publish>Publish changes</button> <button type="button" class="small-button" data-discard>Discard</button><p role="status" data-review-status></p>';
    document.body.append(p);
    p.querySelector("[data-publish]").addEventListener("click",publish);
    p.querySelector("[data-discard]").addEventListener("click",()=>{changes.forEach(c=>c.el.textContent=c.before);changes=[];p.hidden=true;});
    return p;
  }
  function showReview(){
    if(!changes.length)return;
    const p=reviewPanel(),list=p.querySelector(".visual-edit-change-list");list.replaceChildren();
    changes.forEach(c=>{const row=document.createElement("p");row.textContent=c.before+" → "+c.after;list.append(row);});
    p.hidden=false;
  }
  async function publish(){
    const p=reviewPanel(),status=p.querySelector("[data-review-status]"),btn=p.querySelector("[data-publish]");
    btn.disabled=true;status.textContent="Publishing…";
    try{
      const {data:{session},error:sessionError}=await client.auth.getSession();
      if(sessionError||session?.user?.id!==OWNER_ID)throw new Error("Only the site owner can publish website edits.");
      for(const c of changes){
        const {error}=await client.from("site_content_items").upsert({page_key:page,element_key:c.key,content_text:c.after,updated_at:new Date().toISOString()},{onConflict:"page_key,element_key"});
        if(error)throw error;
      }
      changes=[];status.textContent="Published. Your changes are now visible to visitors.";setTimeout(()=>{p.hidden=true;},1800);
    }catch(e){status.textContent="Could not publish: "+(e.message||"Check the site_content_items database setup.");}
    finally{btn.disabled=false;}
  }
  document.addEventListener("click",e=>{
    if(!active||e.target.closest(".visual-edit-toggle,.visual-edit-review,.site-modal"))return;
    const el=e.target.closest("h1,h2,h3,h4,p,li,a,button,figcaption,.section-intro,.eyebrow");
    if(!el||el.closest("header.site-header,footer,.site-toolbar")||el.querySelector("input,textarea,select,svg"))return;
    e.preventDefault();e.stopPropagation();
    const key=keyFor(el);el.dataset.siteEditKey=key;
    const before=el.textContent.trim(),after=prompt("Edit this text:",before);
    if(after===null||after===before)return;
    const existing=changes.find(x=>x.key===key);
    if(existing){existing.after=after;el.textContent=after;}
    else{changes.push({el,key,before,after});el.textContent=after;}
  },true);
  async function init(){
    try{const {data:{session}}=await client.auth.getSession();if(!session)return;
      if(session.user.id!==OWNER_ID)return;
      isAdmin=true;toolbar();await loadContent();if(autoEdit)setActive(true);
    }catch(error){console.error("Archiwum Tylków visual editor initialization failed:",error);}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();