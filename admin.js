(() => {
  const main=document.getElementById("main-content");
  const denied=document.getElementById("admin-access-denied");
  const status=document.getElementById("admin-access-status");
  const deniedStatus=document.getElementById("admin-denied-status");
  const setStatus=(message)=>{status.textContent=message;if(deniedStatus)deniedStatus.textContent=message;};
  const config=window.TYLKA_SUPABASE_CONFIG||{};
  if(!config.url||!config.anonKey||!window.supabase){
    denied.hidden=false;
    setStatus("Administrator access could not be verified. Please reload and sign in.");
    return;
  }
  const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
  async function verify(){
    main.hidden=true;
    denied.hidden=true;
    setStatus("Checking administrator access…");
    try{
      const {data:{session},error:sessionError}=await client.auth.getSession();
      if(sessionError)throw sessionError;
      if(!session?.user){denied.hidden=false;setStatus("Sign in with an approved administrator account to continue.");return;}
      const {data,error}=await client.rpc("is_site_admin");
      if(error)throw error;
      if(data!==true){denied.hidden=false;setStatus("This account does not have site administrator permission.");return;}
      main.hidden=false;
      setStatus("Administrator access verified.");
    }catch(error){
      denied.hidden=false;
      setStatus("Could not verify administrator access. "+(error.message||"Please try again."));
    }
  }
  document.querySelector("[data-admin-edit-banner]")?.addEventListener("click",()=>{
    document.dispatchEvent(new CustomEvent("tylka:open-banner-editor"));
  });
  client.auth.onAuthStateChange(()=>verify());
  verify();
})();