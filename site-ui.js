(() => {
  const nav = document.querySelector(".primary-nav");
  const toolbar = document.querySelector(".site-toolbar");
  if (!nav || !toolbar) return;

  // Always relocate the one shared navigation element into the toolbar first.
  // Do not abort the entire site UI when a page omits the legacy sign-in button.
  toolbar.appendChild(nav);
  // Public About shortcut sits immediately after the language flags.
  let aboutLink=toolbar.querySelector("[data-about-toolbar-link]");
  if(!aboutLink){
    aboutLink=document.createElement("a");
    aboutLink.href="about.html";
    aboutLink.className="about-toolbar-button";
    aboutLink.dataset.aboutToolbarLink="";
    aboutLink.title="About Archiwum";
    aboutLink.setAttribute("aria-label","About Archiwum Tylków");
    aboutLink.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v5"></path><path d="M12 8h.01"></path></svg>';
  }
  // Use a clear, dependable About symbol instead of relying on the raster emblem in the toolbar.
  aboutLink.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v5"></path><path d="M12 8h.01"></path></svg>';
  const languageSwitcher=toolbar.querySelector('.language-switcher');
  if(languageSwitcher) languageSwitcher.appendChild(aboutLink);
  else toolbar.insertBefore(aboutLink,nav);

  // The legacy standalone sign-in control is intentionally removed.
  // Account is the single profile/sign-in destination in the toolbar.
  nav.querySelector("[data-owner-sign-in]")?.remove();

  const ownerId = "7a8cd586-c68f-4078-b61d-a87f3842b07e";
  const header = document.querySelector(".site-header");
  let bannerEditButton=null;
  if(header){bannerEditButton=header.querySelector(".header-banner-edit");if(!bannerEditButton){bannerEditButton=document.createElement("button");bannerEditButton.type="button";bannerEditButton.className="header-banner-edit";bannerEditButton.hidden=true;bannerEditButton.setAttribute("aria-label","Edit banner artwork");bannerEditButton.title="Edit banner artwork";bannerEditButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L19.7 7.8a2.1 2.1 0 0 0-3-3L4 16.5Z"/><path d="m14.9 6.6 2.9 2.9"/></svg>';header.append(bannerEditButton);}bannerEditButton.addEventListener("click",openBannerEditor);}
  document.addEventListener("tylka:open-banner-editor",openBannerEditor);

  function applyHeaderBanner(url) {
    if (!header) return;
    if (url) {
      const safeUrl = String(url).replace(/["\\\\\n\r]/g, "");
      header.style.setProperty("--header-banner-image", 'url("' + safeUrl + '")');
      header.classList.add("has-header-banner");
    } else {
      header.style.removeProperty("--header-banner-image");
      header.classList.remove("has-header-banner");
    }
  }

  let bannerSettings={banner_image_url:"",banner_art_x:50,banner_art_y:50,banner_art_size:100,banner_art_fade:48};
  let bannerEditor=null;
  function applyBannerSettings(settings){
    bannerSettings={...bannerSettings,...(settings||{})}; applyHeaderBanner(bannerSettings.banner_image_url||"");
    if(!header)return;
    header.style.setProperty("--header-banner-position",bannerSettings.banner_art_x+"% "+bannerSettings.banner_art_y+"%");
    header.style.setProperty("--header-banner-size",bannerSettings.banner_art_size+"%");
    header.style.setProperty("--header-banner-fade",bannerSettings.banner_art_fade+"%");
  }
  function refreshBannerPreview(){
    if(!bannerEditor)return;
    const keys={x:"banner_art_x",y:"banner_art_y",size:"banner_art_size",fade:"banner_art_fade"};
    Object.keys(keys).forEach(k=>{const v=+bannerEditor.querySelector("#banner-"+k).value;bannerSettings[keys[k]]=v;bannerEditor.querySelector("#banner-"+k+"-value").textContent=v+"%";});
    const preview=bannerEditor.querySelector(".header-banner-preview"),url=bannerSettings.previewUrl||bannerSettings.banner_image_url;
    preview.style.setProperty("--preview-image",url?'url("'+url.replace(/["\\\n\r]/g,"")+'")':"none");
    preview.style.setProperty("--preview-x",bannerSettings.banner_art_x+"%");preview.style.setProperty("--preview-y",bannerSettings.banner_art_y+"%");
    preview.style.setProperty("--preview-size",bannerSettings.banner_art_size+"%");preview.style.setProperty("--preview-fade",bannerSettings.banner_art_fade+"%");
    applyBannerSettings(bannerSettings);
  }
  function ensureBannerEditor(){
    if(bannerEditor)return bannerEditor;
    bannerEditor=document.createElement("section");bannerEditor.className="site-modal";bannerEditor.id="header-banner-editor";bannerEditor.hidden=true;bannerEditor.setAttribute("role","dialog");bannerEditor.setAttribute("aria-modal","true");
    bannerEditor.innerHTML='<div class="modal-card header-banner-editor-card"><button type="button" class="modal-close" aria-label="Close">×</button><h2>Edit banner artwork</h2><p>The left side of the header stays unchanged. Adjust only the artwork on the right.</p><label for="banner-file">Banner image</label><input id="banner-file" type="file" accept="image/jpeg,image/png,image/webp"><div class="header-banner-preview"><span>Archiwum Genealogiczne<br>Rodzina Tylków</span></div><label>Horizontal position <output id="banner-x-value">50%</output></label><input id="banner-x" type="range" min="0" max="100" value="50"><label>Vertical position <output id="banner-y-value">50%</output></label><input id="banner-y" type="range" min="0" max="100" value="50"><label>Artwork size <output id="banner-size-value">100%</output></label><input id="banner-size" type="range" min="70" max="180" value="100"><label>Fade distance <output id="banner-fade-value">48%</output></label><input id="banner-fade" type="range" min="10" max="90" value="48"><p id="banner-message" role="status"></p><button type="button" class="button button-dark" id="banner-save">Save banner</button> <button type="button" class="small-button" id="banner-reset">Restore default</button></div>';
    document.body.append(bannerEditor);
    bannerEditor.querySelector(".modal-close").addEventListener("click",()=>bannerEditor.hidden=true);
    bannerEditor.addEventListener("click",e=>{if(e.target===bannerEditor)bannerEditor.hidden=true;});
    ["x","y","size","fade"].forEach(k=>bannerEditor.querySelector("#banner-"+k).addEventListener("input",refreshBannerPreview));
    bannerEditor.querySelector("#banner-file").addEventListener("change",e=>{
      const file=e.target.files?.[0];if(!file)return;
      if(file.size>10*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type)){bannerEditor.querySelector("#banner-message").textContent="Choose a JPG, PNG, or WebP image under 10 MB.";e.target.value="";return;}
      bannerSettings.pendingFile=file;bannerSettings.previewUrl=URL.createObjectURL(file);refreshBannerPreview();
    });
    bannerEditor.querySelector("#banner-save").addEventListener("click",saveBannerSettings);
    bannerEditor.querySelector("#banner-reset").addEventListener("click",restoreDefaultBanner);
    return bannerEditor;
  }
  async function openBannerEditor(){
    const sessionResult=await client.auth.getSession();
    if(sessionResult.error||sessionResult.data.session?.user?.id!==ownerId)return;
    const e=ensureBannerEditor(),keys={x:"banner_art_x",y:"banner_art_y",size:"banner_art_size",fade:"banner_art_fade"};
    Object.keys(keys).forEach(k=>e.querySelector("#banner-"+k).value=bannerSettings[keys[k]]);
    e.querySelector("#banner-file").value="";e.querySelector("#banner-message").textContent="";e.hidden=false;refreshBannerPreview();
  }
  async function saveBannerSettings(){
    const e=ensureBannerEditor(),msg=e.querySelector("#banner-message"),btn=e.querySelector("#banner-save");
    btn.disabled=true;msg.textContent="Saving…";
    try{
      const sessionCheck=await client.auth.getSession();
      if(sessionCheck.error||sessionCheck.data.session?.user?.id!==ownerId)throw new Error("Only the site owner can edit the website banner.");
      const clamp=(value,min,max)=>Math.max(min,Math.min(max,Math.round(Number(value)||min)));
      const values={
        id:"home",
        banner_image_url:bannerSettings.banner_image_url||"",
        banner_art_x:clamp(bannerSettings.banner_art_x,0,100),
        banner_art_y:clamp(bannerSettings.banner_art_y,0,100),
        banner_art_size:clamp(bannerSettings.banner_art_size,70,180),
        banner_art_fade:clamp(bannerSettings.banner_art_fade,10,90),
        updated_by:ownerId,
        updated_at:new Date().toISOString()
      };
      if(bannerSettings.pendingFile){
        const f=bannerSettings.pendingFile;
        const mimeByType={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
        const ext=mimeByType[f.type];
        if(!ext)throw new Error("Unsupported banner image type: "+(f.type||"unknown file type"));
        if(!f.size||f.size>10*1024*1024)throw new Error("Banner image must be under 10 MB.");
        const sessionResult=await client.auth.getSession();
        if(sessionResult.error)throw new Error("Could not verify sign-in: "+sessionResult.error.message);
        if(!sessionResult.data.session)throw new Error("Please sign in again before uploading the banner.");
        const signedInUser=sessionResult.data.session.user;
        if(signedInUser.id!==ownerId)throw new Error("Only the site owner can upload or change the website banner.");
        const path=ownerId+"/banner-"+(crypto.randomUUID?crypto.randomUUID():Date.now())+"."+ext;
        // Send the image as its original binary body to Supabase Storage.
        // This avoids SDK upload wrappers and preserves the exact server response
        // when Storage rejects a request, which makes 400 errors diagnosable.
        const storageBase=String(config.url).replace(/\\/+$/,"");
        const storageUrl=storageBase+"/storage/v1/object/banner-images/"+path.split("/").map(encodeURIComponent).join("/");
        const uploadResponse=await fetch(storageUrl,{
          method:"POST",
          headers:{
            apikey:config.anonKey,
            Authorization:"Bearer "+sessionResult.data.session.access_token,
            "Content-Type":f.type,
            "Cache-Control":"max-age=3600",
            "x-upsert":"false"
          },
          body:f
        });
        if(!uploadResponse.ok){
          const responseText=await uploadResponse.text();
          let responseData=null;
          try{responseData=responseText?JSON.parse(responseText):null;}catch(_){}
          const serverMessage=responseData?.message||responseData?.error_description||responseData?.error||responseText||uploadResponse.statusText||"Unknown Storage error";
          console.error("Banner Storage upload rejected",{
            status:uploadResponse.status,
            statusText:uploadResponse.statusText,
            response:responseData||responseText,
            objectPath:path,
            fileType:f.type,
            fileSize:f.size
          });
          throw new Error("Banner image upload failed: "+serverMessage+" (HTTP "+uploadResponse.status+")");
        }
        values.banner_image_url=storageBase+"/storage/v1/object/public/banner-images/"+path.split("/").map(encodeURIComponent).join("/");
      }
      const result=await client.from("site_settings").upsert(values,{onConflict:"id"});
      if(result.error)throw new Error("Banner settings could not be saved: "+[result.error.message,result.error.details,result.error.hint,result.error.code].filter(Boolean).join(" · "));
      bannerSettings={...bannerSettings,...values,pendingFile:null,previewUrl:null};
      applyBannerSettings(bannerSettings);msg.textContent="Banner saved.";
      setTimeout(()=>e.hidden=true,400);
    }catch(err){
      msg.textContent=err.message||"Could not save the banner.";
    }finally{btn.disabled=false;}
  }
  async function restoreDefaultBanner(){
    const e=ensureBannerEditor(),msg=e.querySelector("#banner-message"),values={banner_image_url:"",banner_art_x:50,banner_art_y:50,banner_art_size:100,banner_art_fade:48,updated_by:ownerId,updated_at:new Date().toISOString()};
    try{const sessionCheck=await client.auth.getSession();if(sessionCheck.error||sessionCheck.data.session?.user?.id!==ownerId)throw new Error("Only the site owner can restore the website banner.");const result=await client.from("site_settings").upsert({id:"home",...values},{onConflict:"id"});if(result.error)throw new Error([result.error.message,result.error.details,result.error.hint,result.error.code].filter(Boolean).join(" · "));bannerSettings={...values,pendingFile:null,previewUrl:null};applyBannerSettings(bannerSettings);e.hidden=true;}catch(err){msg.textContent=err.message||"Could not restore the default.";}
  }
  async function loadHeaderBanner(){
    if(!client)return;
    try{let result=await client.from("site_settings").select("banner_image_url,banner_art_x,banner_art_y,banner_art_size,banner_art_fade").eq("id","home").maybeSingle();if(result.error)result=await client.from("site_settings").select("banner_image_url").eq("id","home").maybeSingle();if(!result.error&&result.data)applyBannerSettings(result.data);}catch(_){}
  }

  const config = window.TYLKA_SUPABASE_CONFIG || {};
  const isUploadPage = document.body.dataset.page === "upload";
  const main = isUploadPage ? document.querySelector("#main-content") : null;
  if (main) main.hidden = true;

  const addLink = nav.querySelector("[data-add-record-link]");
  const manageLink = nav.querySelector("[data-manage-records-link]");
  const directoryLink = nav.querySelector("[data-user-directory-link]");
  const accountLink = nav.querySelector("[data-account-link]");
  if (!addLink || !manageLink || !directoryLink || !accountLink) {
    console.error("Archiwum Tylków: required toolbar controls are missing from page markup.");
    return;
  }
  // Admin sits immediately before the circular profile/account control.
  let adminLink=nav.querySelector("[data-admin-toolbar-link]");
  if(!adminLink){
    adminLink=document.createElement("a");
    adminLink.href="admin.html";
    adminLink.className="admin-toolbar-button";
    adminLink.dataset.adminToolbarLink="";
    adminLink.hidden=true;
    adminLink.title="Admin";
    adminLink.setAttribute("aria-label","Admin");
    adminLink.innerHTML='<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 9.8-1.4M5 10h14v11H5zM12 14v3"/></svg>';
  }
  nav.insertBefore(adminLink,accountLink);
  nav.appendChild(accountLink);
  const closeMenu = () => {};
  let client = null;
  let ownerModal = null;


  let accessNotice = null;
  if (isUploadPage) {
    accessNotice = document.createElement("section");
    accessNotice.className = "owner-access-notice";
    accessNotice.hidden = true;
    accessNotice.innerHTML = '<p class="eyebrow">Member workspace</p><h1>Sign in required</h1><p>Sign in to add family records. Site editing tools are reserved for approved administrators.</p><button type="button" class="button button-dark" data-open-owner-login>Sign In</button><a href="index.html">Return to the coverage map</a>';
    document.querySelector(".site-header")?.insertAdjacentElement("afterend", accessNotice);
    accessNotice.querySelector("[data-open-owner-login]").addEventListener("click", openOwnerSignIn);
  }

  function ensureModal() {
    if (ownerModal) return ownerModal;
    ownerModal = document.createElement("section");
    ownerModal.className = "site-modal";
    ownerModal.id = "owner-sign-in-modal";
    ownerModal.hidden = true;
    ownerModal.setAttribute("role", "dialog");
    ownerModal.setAttribute("aria-modal", "true");
    ownerModal.innerHTML = '<div class="modal-card owner-sign-in-card"><button class="modal-close" type="button" aria-label="Close sign in">×</button><p class="eyebrow">Member sign-in</p><h2>Sign In</h2><p class="connection-status" id="owner-auth-status">Sign in to add family records. Browsing is open to everyone.</p><form id="owner-sign-in-form"><label for="owner-sign-in-email">Email address</label><input id="owner-sign-in-email" type="email" autocomplete="username" required><label for="owner-sign-in-password">Password</label><input id="owner-sign-in-password" type="password" autocomplete="current-password" required><button class="button button-dark" type="submit">Sign In</button><p id="owner-sign-in-message" class="form-message" role="status"></p></form><button id="owner-sign-out" class="small-button" type="button" hidden>Sign Out</button></div>';
    document.body.append(ownerModal);
    const close = () => { ownerModal.hidden = true; };
    ownerModal.querySelector(".modal-close").addEventListener("click", close);
    ownerModal.addEventListener("click", event => { if (event.target === ownerModal) close(); });
    ownerModal.querySelector("#owner-sign-in-form").addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const message = ownerModal.querySelector("#owner-sign-in-message");
      const submit = form.querySelector('button[type="submit"]');
      message.textContent = "Signing in…";
      message.classList.remove("message-error");
      submit.disabled = true;
      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: ownerModal.querySelector("#owner-sign-in-email").value.trim(),
          password: ownerModal.querySelector("#owner-sign-in-password").value
        });
        if (error) throw error;
        message.textContent = "Signed in successfully.";
        ownerModal.hidden = true;
      } catch (error) {
        message.textContent = error.message || "Sign in failed.";
        message.classList.add("message-error");
      } finally {
        submit.disabled = false;
      }
    });
    ownerModal.querySelector("#owner-sign-out").addEventListener("click", async () => {
      const { error } = await client.auth.signOut();
      if (error) ownerModal.querySelector("#owner-sign-in-message").textContent = error.message;
    });
    return ownerModal;
  }

  document.addEventListener("tylka:open-owner-sign-in",openOwnerSignIn);

  async function openOwnerSignIn() {
    closeMenu();
    if (!client) {
      alert("Owner sign-in is temporarily unavailable. Please reload the site.");
      return;
    }
    const modal = ensureModal();
    const { data: { session } } = await client.auth.getSession();
    const signedIn = !!session?.user;
    modal.querySelector("#owner-auth-status").textContent = signedIn
      ? "You are signed in and can add family records."
      : "Sign in to add family records. Browsing is open to everyone.";
    modal.querySelector("#owner-sign-in-form").hidden = signedIn;
    modal.querySelector("#owner-sign-out").hidden = !signedIn;
    modal.hidden = false;
  }

  let ownerUiRevision=0;
  async function updateOwnerUI(session) {
    const revision=++ownerUiRevision;
    const user=session?.user||null;
    const signedIn=!!user;
    if(signedIn){
      accountLink.href="profile.html?id="+encodeURIComponent(user.id);
      accountLink.title="Your profile";
      const metadata=user.user_metadata||{};
      const username=String(metadata.username||metadata.display_name||user.email?.split("@")[0]||"Member").trim()||"Member";
      accountLink.setAttribute("aria-label","Your profile: "+username);

      // The account editor saves avatar_data to Supabase Auth metadata.
      // Prefer that current value; consult user_profiles only when it is absent.
      let avatar=metadata.avatar_data||metadata.avatar_url||metadata.picture||"";
      if(!avatar&&client){
        try{
          const {data:profile,error}=await client.from("user_profiles").select("avatar_data").eq("id",user.id).maybeSingle();
          if(revision!==ownerUiRevision)return;
          if(!error&&profile?.avatar_data)avatar=profile.avatar_data;
        }catch(error){console.warn("Archiwum Tylków: profile photo could not be loaded.",error);}
      }
      if(revision!==ownerUiRevision)return;
      const contents=[];
      if(avatar){
        const img=document.createElement("img");
        img.className="account-profile-avatar";
        img.alt="";
        img.src=avatar;
        img.onerror=()=>{img.remove();if(!accountLink.querySelector(".account-avatar-fallback")){const fallback=document.createElement("span");fallback.className="account-avatar-fallback";fallback.textContent=username.slice(0,1).toUpperCase();accountLink.prepend(fallback);}};
        contents.push(img);
      }else{
        const fallback=document.createElement("span");
        fallback.className="account-avatar-fallback";
        fallback.textContent=username.slice(0,1).toUpperCase();
        contents.push(fallback);
      }
      const name=document.createElement("span");
      name.className="account-username";
      name.textContent=username;
      contents.push(name);
      accountLink.replaceChildren(...contents);
      accountLink.classList.add("is-signed-in-account");
    }else{
      accountLink.href="account.html";
      accountLink.title="Account";
      accountLink.setAttribute("aria-label","Account");
      accountLink.classList.remove("is-signed-in-account");
      accountLink.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4.1 4.1 0 1 0 0-8.2A4.1 4.1 0 0 0 12 12Zm0 2c-4.1 0-7.4 2.1-7.4 4.7V21h14.8v-2.3C19.4 16.1 16.1 14 12 14Z"/></svg>';
    }
    // Approved site administrators can manage records; website presentation remains owner-only.
    const owner=!!user&&user.id===ownerId;
    let siteAdmin=owner;
    if(user&&!owner&&client){
      try{
        const {data,error}=await client.rpc("is_site_admin");
        if(revision!==ownerUiRevision)return;
        if(!error)siteAdmin=!!data;
        else console.warn("Archiwum Tylków: administrator role could not be verified.",error);
      }catch(error){console.warn("Archiwum Tylków: administrator role check failed.",error);}
    }
    if(revision!==ownerUiRevision)return;
    addLink.hidden=!signedIn;
    manageLink.hidden=!siteAdmin;
    adminLink.hidden=!owner;
    if(bannerEditButton)bannerEditButton.hidden=!owner;
    if(main)main.hidden=!signedIn;
    if(accessNotice)accessNotice.hidden=signedIn;
    if(ownerModal){
      ownerModal.querySelector("#owner-auth-status").textContent=signedIn
        ?(owner?"You have site owner access.":"You are signed in and can add family records.")
        :"Sign in to add family records. Browsing is open to everyone.";
      ownerModal.querySelector("#owner-sign-in-form").hidden=signedIn;
      ownerModal.querySelector("#owner-sign-out").hidden=!signedIn;
      if(!signedIn)ownerModal.hidden=true;
    }
    document.documentElement.classList.toggle("is-site-admin",siteAdmin);
    document.documentElement.classList.toggle("is-member",signedIn&&!siteAdmin);
  }

  if (!config.url || !config.anonKey || !window.supabase) {
    updateOwnerUI(null);
    return;
  }
  client = window.tylkaSupabaseClient || (window.tylkaSupabaseClient = window.supabase.createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true }
  }));
  loadHeaderBanner();
  // Subscribe first. Supabase emits INITIAL_SESSION; the getSession fallback
  // must not overwrite a newer auth event with an older session snapshot.
  // Ignore the initial empty auth snapshot if getSession() restores a
  // persisted login just after it. Real sign-in/sign-out events always win.
  let authChangeRevision=0;
  client.auth.onAuthStateChange((event, session) => {
    if(event!=="INITIAL_SESSION")authChangeRevision++;
    updateOwnerUI(session);
    document.dispatchEvent(new CustomEvent("tylka:auth-changed"));
  });
  const revisionBeforeRestore=authChangeRevision;
  client.auth.getSession().then(({ data, error }) => {
    if(error)throw error;
    if(authChangeRevision===revisionBeforeRestore)updateOwnerUI(data?.session||null);
  }).catch(error => {
    console.warn("Archiwum Tylków: could not restore the signed-in session.",error);
    if(authChangeRevision===revisionBeforeRestore)updateOwnerUI(null);
  });
})();
