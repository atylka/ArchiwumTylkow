(() => {
 "use strict";
 const main=document.getElementById("main-content");
 const denied=document.getElementById("admin-access-denied");
 const status=document.getElementById("admin-access-status");
 const cfg=window.TYLKA_SUPABASE_CONFIG||{};
 if(!main||!denied||!status)return;
 if(!cfg.url||!cfg.anonKey||!window.supabase){denied.hidden=false;return;}
 const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
 const OWNER_ID="7a8cd586-c68f-4078-b61d-a87f3842b07e";
 let revision=0;
 async function verify(){
   const current=++revision;main.hidden=true;denied.hidden=true;status.textContent="Checking site-owner access…";
   try{
     const {data,error}=await client.auth.getSession();
     if(error)throw error;
     if(current!==revision)return;
     if(data.session?.user?.id!==OWNER_ID){denied.hidden=false;return;}
     main.hidden=false;status.textContent="Site owner access verified.";
     wireTools();
   }catch(e){
     if(current!==revision)return;
     denied.hidden=false;
     document.getElementById("admin-denied-status").textContent="Could not verify site-owner access: "+(e.message||"Please try again.");
   }
 }
 function wireTools(){
   const banner=document.querySelector("[data-admin-open-banner]");
   if(banner&&!banner.dataset.wired){banner.dataset.wired="1";banner.addEventListener("click",()=>{
     document.dispatchEvent(new CustomEvent("tylka:open-banner-editor"));
     status.textContent="Opening banner editor… If it does not appear, refresh and try again.";
   });}
   const edit=document.querySelector("[data-admin-edit-page]");
   if(edit&&!edit.dataset.wired){edit.dataset.wired="1";edit.addEventListener("click",()=>{
     const select=document.getElementById("admin-edit-page");
     const page=select?.value||"index.html";
     if(!/^(index|about|search|parish-directory|archive|add-record|location-registry|user-directory|profile)\.html$/.test(page))return;
     location.href=page+"?edit=1";
   });}
 }
 client.auth.onAuthStateChange((event,session)=>{
   // INITIAL_SESSION can briefly be empty while Supabase restores persisted auth.
   // The explicit getSession() check in verify() is authoritative on page load.
   if(event==="INITIAL_SESSION")return;
   if(session?.user?.id===OWNER_ID){verify();return;}
   revision++;main.hidden=true;denied.hidden=false;
 });
 verify();
})();