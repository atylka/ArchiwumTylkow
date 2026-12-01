(() => {
 const root=document.querySelector("#public-profile"),config=window.TYLKA_SUPABASE_CONFIG||{};
 const fallback='data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"%3E%3Crect width="120" height="120" fill="%23e9e1ce"/%3E%3Ccircle cx="60" cy="43" r="22" fill="%238a7965"/%3E%3Cpath d="M12 118c4-29 22-43 48-43s44 14 48 43" fill="%238a7965"/%3E%3C/svg%3E';
 const safe=v=>String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const id=new URLSearchParams(location.search).get("id");
 if(!id||! /^[0-9a-f-]{36}$/i.test(id)){root.textContent="This profile link is not valid.";return;}
 if(!config.url||!config.anonKey||!window.supabase){root.textContent="Profile information is temporarily unavailable.";return;}
 const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
 client.from("user_profiles").select("id,username,display_name,bio,avatar_data,created_at").eq("id",id).maybeSingle().then(({data,error})=>{
  if(error||!data){root.textContent="This member profile could not be found or is not public.";return;}
  const p=data,name=p.display_name||p.username||"Archive member";
  const since=p.created_at?new Intl.DateTimeFormat(undefined,{year:"numeric",month:"long"}).format(new Date(p.created_at)):"";
  root.innerHTML='<img class="public-profile-avatar" alt="" src="'+safe(p.avatar_data||fallback)+'"><div class="public-profile-details"><p class="eyebrow">Member profile</p><h1>'+safe(name)+(p.id==="7a8cd586-c68f-4078-b61d-a87f3842b07e"?' <span class="site-admin-badge">Site Admin</span>':'')+'</h1>'+(p.username?'<p class="public-profile-username">@'+safe(p.username)+'</p>':'')+(p.bio?'<p class="public-profile-bio">'+safe(p.bio)+'</p>':'<p class="public-profile-bio">No profile description has been added.</p>')+(since?'<p class="public-profile-joined">Member since '+safe(since)+'</p>':'')+'</div>';
 }).catch(()=>{root.textContent="Could not load this member profile.";});
})();