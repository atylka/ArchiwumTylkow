(() => {
  const config=window.TYLKA_SUPABASE_CONFIG||{};
  if(!config.url||!config.anonKey||!window.supabase)return;
  const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
  const ownerId="7a8cd586-c68f-4078-b61d-a87f3842b07e";
  const ownerButton=document.querySelector("[data-owner-sign-in]");

  const primaryNav=document.querySelector(".primary-nav");
  if(ownerButton) ownerButton.outerHTML='<button type="button" class="account-icon-button" data-owner-sign-in aria-label="Account" title="Account" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4.1 4.1 0 1 0 0-8.2A4.1 4.1 0 0 0 12 12Zm0 2c-4.1 0-7.4 2.1-7.4 4.7V21h14.8v-2.3C19.4 16.1 16.1 14 12 14Z"/></svg></button>';
  const accountButton=primaryNav?.querySelector("[data-owner-sign-in]");
  let accountMenu=null;
  if(accountButton){
    accountMenu=document.createElement("div");accountMenu.className="account-menu";accountMenu.hidden=true;
    accountMenu.innerHTML='<button type="button" class="account-menu-action" data-account-sign-in>Owner Sign In</button><button type="button" class="account-menu-action" data-account-sign-out hidden>Sign Out</button>';
    accountButton.insertAdjacentElement("afterend",accountMenu);
    accountButton.addEventListener("click",e=>{e.stopPropagation();accountMenu.hidden=!accountMenu.hidden;accountButton.setAttribute("aria-expanded",String(!accountMenu.hidden));});
    document.addEventListener("click",e=>{if(!accountMenu.contains(e.target)&&e.target!==accountButton){accountMenu.hidden=true;accountButton.setAttribute("aria-expanded","false");}});
    accountMenu.querySelector("[data-account-sign-in]").addEventListener("click",()=>{accountMenu.hidden=true;openOwnerSignIn();});
    accountMenu.querySelector("[data-account-sign-out]").addEventListener("click",async()=>{accountMenu.hidden=true;await client.auth.signOut();document.dispatchEvent(new CustomEvent("tylka:auth-changed"));});
  }

  let addRecordLink=primaryNav?.querySelector("[data-add-record-link]");
  if(primaryNav&&!addRecordLink){addRecordLink=document.createElement("a");addRecordLink.href="add-record.html";addRecordLink.className="header-add-record-button";addRecordLink.dataset.addRecordLink="";addRecordLink.textContent="Add Record";addRecordLink.hidden=true;primaryNav.insertBefore(addRecordLink,ownerButton||null);}
  let manageRecordsLink=primaryNav?.querySelector("[data-manage-records-link]");
  if(primaryNav&&!manageRecordsLink){manageRecordsLink=document.createElement("a");manageRecordsLink.href="archive.html";manageRecordsLink.className="header-add-record-button";manageRecordsLink.dataset.manageRecordsLink="";manageRecordsLink.textContent="Manage Records";manageRecordsLink.hidden=true;primaryNav.insertBefore(manageRecordsLink,ownerButton||null);}
  let ownerModal=null;
  function ensureOwnerModal(){
    if(ownerModal)return ownerModal;
    ownerModal=document.createElement("section");ownerModal.className="site-modal";ownerModal.id="owner-sign-in-modal";ownerModal.hidden=true;ownerModal.setAttribute("role","dialog");ownerModal.setAttribute("aria-modal","true");ownerModal.innerHTML='<div class="modal-card owner-sign-in-card"><button class="modal-close" type="button" aria-label="Close sign in">×</button><p class="eyebrow">Private owner workspace</p><h2>Owner Sign In</h2><p class="connection-status" id="owner-auth-status">Sign in to add records and access owner tools. Browsing is open to everyone.</p><form id="owner-sign-in-form"><label for="owner-sign-in-email">Email address</label><input id="owner-sign-in-email" type="email" autocomplete="username" required><label for="owner-sign-in-password">Password</label><input id="owner-sign-in-password" type="password" autocomplete="current-password" required><button class="button button-dark" type="submit">Sign in</button><p id="owner-sign-in-message" class="form-message" role="status"></p></form><button id="owner-sign-out" class="small-button" type="button" hidden>Sign out</button></div>';
    document.body.append(ownerModal);const close=()=>ownerModal.hidden=true;ownerModal.querySelector(".modal-close").addEventListener("click",close);ownerModal.addEventListener("click",e=>{if(e.target===ownerModal)close();});
    ownerModal.querySelector("#owner-sign-in-form").addEventListener("submit",async e=>{e.preventDefault();const msg=ownerModal.querySelector("#owner-sign-in-message"),button=e.currentTarget.querySelector('button[type="submit"]');msg.textContent="Signing in…";button.disabled=true;try{const {data,error}=await client.auth.signInWithPassword({email:ownerModal.querySelector("#owner-sign-in-email").value.trim(),password:ownerModal.querySelector("#owner-sign-in-password").value});if(error)throw error;if(data.user?.id!==ownerId){await client.auth.signOut();throw new Error("This account does not have archive owner access.");}msg.textContent="Signed in successfully.";document.dispatchEvent(new CustomEvent("tylka:auth-changed"));setTimeout(()=>ownerModal.hidden=true,450);}catch(error){msg.textContent=error.message||"Sign in failed.";msg.classList.add("message-error");}finally{button.disabled=false;}});
    ownerModal.querySelector("#owner-sign-out").addEventListener("click",async()=>{const {error}=await client.auth.signOut();if(error)ownerModal.querySelector("#owner-sign-in-message").textContent=error.message;document.dispatchEvent(new CustomEvent("tylka:auth-changed"));});return ownerModal;
  }
  async function openOwnerSignIn(){const box=ensureOwnerModal(),form=box.querySelector("#owner-sign-in-form"),status=box.querySelector("#owner-auth-status"),out=box.querySelector("#owner-sign-out");box.hidden=false;const {data:{session}}=await client.auth.getSession();if(session?.user?.id===ownerId){status.textContent="You are signed in. Owner tools are available.";form.hidden=true;out.hidden=false;}else{status.textContent="Sign in to add records and access owner tools. Browsing is open to everyone.";form.hidden=false;out.hidden=true;}}
  function updateNavOwnerButton(session){const signed=session?.user?.id===ownerId;if(addRecordLink){addRecordLink.hidden=!signed;if(document.body.dataset.page==="upload")addRecordLink.setAttribute("aria-current","page");else addRecordLink.removeAttribute("aria-current");}if(manageRecordsLink){manageRecordsLink.hidden=!signed;if(document.body.dataset.page==="all")manageRecordsLink.setAttribute("aria-current","page");else manageRecordsLink.removeAttribute("aria-current");}if(accountButton){accountMenu.querySelector("[data-account-sign-in]").hidden=signed;accountMenu.querySelector("[data-account-sign-out]").hidden=!signed;}}

document.addEventListener("tylka:open-owner-sign-in",openOwnerSignIn);
  client.auth.getSession().then(({data:{session}})=>updateNavOwnerButton(session));
  client.auth.onAuthStateChange((_event,session)=>{updateNavOwnerButton(session);document.dispatchEvent(new CustomEvent("tylka:auth-changed"));if(ownerModal){const form=ownerModal.querySelector("#owner-sign-in-form"),status=ownerModal.querySelector("#owner-auth-status"),out=ownerModal.querySelector("#owner-sign-out");if(session?.user?.id===ownerId){status.textContent="You are signed in. Owner tools are available.";form.hidden=true;out.hidden=false;}else{status.textContent="Sign in to add records and access owner tools.";form.hidden=false;out.hidden=true;}}});

})();
