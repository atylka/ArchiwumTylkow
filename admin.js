(() => {
  const main=document.getElementById("main-content");
  const denied=document.getElementById("admin-access-denied");
  const status=document.getElementById("admin-access-status");
  const config=window.TYLKA_SUPABASE_CONFIG||{};
  if(!config.url||!config.anonKey||!window.supabase){
    denied.hidden=false;
    status.textContent="Administrator access could not be verified. Please reload and sign in.";
    return;
  }
  const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
  async function verify(){
    main.hidden=true;
    denied.hidden=true;
    status.textContent="Checking administrator access…";
    try{
      const {data:{session},error:sessionError}=await client.auth.getSession();
      if(sessionError)throw sessionError;
      if(!session?.user){denied.hidden=false;status.textContent="Sign in with an approved administrator account to continue.";return;}
      const {data,isError}=await client.rpc("is_site_admin");
      if(isError)throw isError;
      if(data!==true){denied.hidden=false;status.textContent="This account does not have site administrator permission.";return;}
      main.hidden=false;
      status.textContent="Administrator access verified.";
    }catch(error){
      denied.hidden=false;
      status.textContent="Could not verify administrator access. "+(error.message||"Please try again.");
    }
  }
  document.querySelector("[data-admin-edit-banner]")?.addEventListener("click",()=>{
    document.dispatchEvent(new CustomEvent("tylka:open-banner-editor"));
  });
  client.auth.onAuthStateChange(()=>verify());
  verify();
})();