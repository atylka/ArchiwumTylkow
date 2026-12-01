(() => {
  const OWNER_ID="7a8cd586-c68f-4078-b61d-a87f3842b07e";
  const main=document.querySelector("#main-content");
  const editor=document.querySelector("#about-editor");
  const field=document.querySelector("#about-content");
  const save=document.querySelector("#about-save");
  const status=document.querySelector("#about-status");
  const publicContent=document.querySelector("#about-public-content");
  if(!main||!editor||!field||!save||!publicContent)return;
  // The About page is public; only the editing controls are owner-restricted.
  main.hidden=false;
  const config=window.TYLKA_SUPABASE_CONFIG||{};
  if(!window.tylkaSupabaseClient&&config.url&&config.anonKey&&window.supabase){
    window.tylkaSupabaseClient=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true}});
  }
  const client=window.tylkaSupabaseClient;
  function render(value){
    publicContent.replaceChildren();
    const content=(value||"").trim();
    if(!content){const p=document.createElement("p");p.textContent="The About page has not been written yet.";publicContent.append(p);return;}
    content.split(/\n{2,}/).forEach(block=>{
      const p=document.createElement("p");
      p.textContent=block;
      publicContent.append(p);
    });
  }
  async function init(){
    if(!client){render("");publicContent.textContent="The About page is temporarily unavailable.";return;}
    try{
      const {data:sessionData}=await client.auth.getSession();
      const isOwner=sessionData.session?.user?.id===OWNER_ID;
      const result=await client.from("site_about_content").select("content").eq("id","main").maybeSingle();
      if(result.error)throw result.error;
      const content=result.data?.content||"";
      render(content);
      if(isOwner){
        field.value=content;
        editor.hidden=false;
        status.textContent="You are signed in as the site owner. Your edits are private until saved.";
      }
    }catch(err){
      publicContent.textContent="Unable to load this page's content right now.";
      if(status)status.textContent="Content loading error: "+(err.message||"Unknown error");
    }
  }
  save.addEventListener("click",async()=>{
    save.disabled=true;status.textContent="Saving…";
    try{
      const {data,error}=await client.auth.getSession();
      if(error||data.session?.user?.id!==OWNER_ID)throw new Error("Only the site owner can save changes.");
      const result=await client.from("site_about_content").upsert({id:"main",content:field.value,updated_by:OWNER_ID,updated_at:new Date().toISOString()},{onConflict:"id"});
      if(result.error)throw result.error;
      render(field.value);
      status.textContent="Changes saved and published.";
    }catch(err){status.textContent="Could not save: "+(err.message||"Unknown error");}
    finally{save.disabled=false;}
  });
  init();
})();