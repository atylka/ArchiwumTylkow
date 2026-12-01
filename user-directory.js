(() => {
 const config=window.TYLKA_SUPABASE_CONFIG||{}, content=document.querySelector("#directory-content"), list=document.querySelector("#directory-list"), search=document.querySelector("#directory-search"), count=document.querySelector("#directory-count"), status=document.querySelector("#directory-message");
 if(!content||!list)return;
 content.hidden=false;
 if(!config.url||!config.anonKey||!window.supabase){status.textContent="The member directory is temporarily unavailable.";return;}
 const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
 let profiles=[];
 const fallback='data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"%3E%3Crect width="96" height="96" fill="%23e9e1ce"/%3E%3Ccircle cx="48" cy="34" r="18" fill="%238a7965"/%3E%3Cpath d="M12 92c3-23 17-34 36-34s33 11 36 34" fill="%238a7965"/%3E%3C/svg%3E';
 const safe=v=>String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function render(){
  const term=search.value.trim().toLocaleLowerCase(), shown=profiles.filter(p=>[p.username,p.display_name,p.bio].join(" ").toLocaleLowerCase().includes(term));
  count.textContent=shown.length+(shown.length===1?" member":" members");list.replaceChildren();
  if(!shown.length){const empty=document.createElement("p");empty.className="directory-empty";empty.textContent=profiles.length?"No members match that search.":"No member profiles are available yet.";list.append(empty);return;}
  shown.forEach(p=>{
   const card=document.createElement("article");card.className="directory-card";
   const title=p.display_name||p.username||"Archive member", joined=p.created_at?new Intl.DateTimeFormat(undefined,{year:"numeric",month:"long"}).format(new Date(p.created_at)):"";
   const profileUrl="profile.html?id="+encodeURIComponent(p.id);
   card.innerHTML='<a class="directory-profile-link" href="'+profileUrl+'" aria-label="View '+safe(title)+' profile"><img class="directory-avatar" alt="" loading="lazy"></a><div class="directory-details"><h2><a class="directory-name-link" href="'+profileUrl+'">'+safe(title)+'</a>'+(p.id==="7a8cd586-c68f-4078-b61d-a87f3842b07e"?' <span class="site-admin-badge">Site Admin</span>':'')+'</h2>'+(p.username?'<p class="directory-username">@'+safe(p.username)+'</p>':'')+(p.bio?'<p class="directory-bio">'+safe(p.bio)+'</p>':'')+(joined?'<p class="directory-joined">Member since '+safe(joined)+'</p>':'')+'</div>';
   card.querySelector("img").src=p.avatar_data||fallback;list.append(card);
  });
 }
 search.addEventListener("input",render);
 async function loadProfiles(){
  status.textContent="Loading member profiles…";
  const {data,error}=await client.from("user_profiles").select("id,username,display_name,bio,avatar_data,created_at").order("created_at",{ascending:true});
  if(error){status.textContent="Could not load the public directory. Please check the Supabase public-read policy.";return;}
  profiles=data||[];render();status.textContent="";
 }
 loadProfiles().catch(()=>{status.textContent="Could not load member profiles.";});
})();