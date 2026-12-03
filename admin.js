(() => {
 const main=document.getElementById("main-content"),denied=document.getElementById("admin-access-denied"),status=document.getElementById("admin-access-status");
 const cfg=window.TYLKA_SUPABASE_CONFIG||{};
 if(!cfg.url||!cfg.anonKey||!window.supabase){denied.hidden=false;return;}
 const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
 const OWNER_ID="7a8cd586-c68f-4078-b61d-a87f3842b07e";
 async function verify(){main.hidden=true;denied.hidden=true;status.textContent="Checking site-owner access…";try{const {data:{session},error}=await client.auth.getSession();if(error)throw error;if(session?.user?.id!==OWNER_ID){denied.hidden=false;return;}main.hidden=false;status.textContent="Site owner access verified.";}catch(e){denied.hidden=false;document.getElementById("admin-denied-status").textContent="Could not verify site-owner access: "+(e.message||"Please try again.");}}
 client.auth.onAuthStateChange(()=>verify());verify();
})();