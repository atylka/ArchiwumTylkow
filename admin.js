(() => {
 const main=document.getElementById("main-content"),denied=document.getElementById("admin-access-denied"),status=document.getElementById("admin-access-status");
 const cfg=window.TYLKA_SUPABASE_CONFIG||{};
 if(!cfg.url||!cfg.anonKey||!window.supabase){denied.hidden=false;return;}
 const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
 async function verify(){main.hidden=true;denied.hidden=true;status.textContent="Checking administrator access…";try{const {data:{session}}=await client.auth.getSession();if(!session){denied.hidden=false;return;}const {data,error}=await client.rpc("is_site_admin");if(error)throw error;if(data!==true){denied.hidden=false;return;}main.hidden=false;status.textContent="Administrator access verified.";}catch(e){denied.hidden=false;document.getElementById("admin-denied-status").textContent="Could not verify administrator access: "+(e.message||"Please try again.");}}
 client.auth.onAuthStateChange(()=>verify());verify();
})();