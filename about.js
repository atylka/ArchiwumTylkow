(() => {
  const OWNER_ID="7a8cd586-c68f-4078-b61d-a87f3842b07e";
  const main=document.querySelector("#main-content");
  const denied=document.querySelector("#about-access-denied");
  const editor=document.querySelector("#about-editor");
  const field=document.querySelector("#about-content");
  const save=document.querySelector("#about-save");
  const status=document.querySelector("#about-status");
  if(!main||!editor||!field||!save)return;
  const config=window.TYLKA_SUPABASE_CONFIG||{};
  if(!window.tylkaSupabaseClient&&config.url&&config.anonKey&&window.supabase){
    window.tylkaSupabaseClient=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true}});
  }
  const client=window.tylkaSupabaseClient;
  function deny(){
    main.hidden=true;
    if(denied)denied.hidden=false;
    document.title="Access restricted | Tylka Genealogical Log";
  }
  async function init(){
    if(!client){deny();return;}
    try{
      const {data,error}=await client.auth.getSession();
      if(error||data.session?.user?.id!==OWNER_ID){deny();return;}
      main.hidden=false;
      const result=await client.from("site_about_content").select("content").eq("id","main").maybeSingle();
      if(result.error)throw result.error;
      field.value=result.data?.content||"";
      editor.hidden=false;
      status.textContent="Your private About page is ready to edit.";
    }catch(err){
      editor.hidden=false;
      status.textContent="Could not load saved content: "+(err.message||"Unknown error");
      save.disabled=true;
    }
  }
  save.addEventListener("click",async()=>{
    save.disabled=true;status.textContent="Saving…";
    try{
      const {data,error}=await client.auth.getSession();
      if(error||data.session?.user?.id!==OWNER_ID)throw new Error("Owner sign-in is required.");
      const result=await client.from("site_about_content").upsert({id:"main",content:field.value,updated_by:OWNER_ID,updated_at:new Date().toISOString()},{onConflict:"id"});
      if(result.error)throw result.error;
      status.textContent="Changes saved.";
    }catch(err){status.textContent="Could not save: "+(err.message||"Unknown error");}
    finally{save.disabled=false;}
  });
  init();
})();