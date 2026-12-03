(() => {
  const config = window.TYLKA_SUPABASE_CONFIG || {};
  const ownerId = "7a8cd586-c68f-4078-b61d-a87f3842b07e";
  const authPanel = document.querySelector("#account-auth-panel");
  const profilePanel = document.querySelector("#account-profile-panel");
  if (!authPanel || !profilePanel) return;

  const authMessage = document.querySelector("#account-auth-message");
  const profileMessage = document.querySelector("#account-profile-message");
  const signInForm = document.querySelector("#account-sign-in-form");
  const signUpForm = document.querySelector("#account-sign-up-form");
  const profileForm = document.querySelector("#account-profile-form");
  const signInTab = document.querySelector("#show-sign-in");
  const signUpTab = document.querySelector("#show-sign-up");
  const ownerNote = document.querySelector("#account-owner-note");
  const avatarPreview = document.querySelector("#profile-avatar-preview");
  const avatarFile = document.querySelector("#profile-avatar-file");
  const avatarRemove = document.querySelector("#profile-avatar-remove");
  const defaultAvatar = avatarPreview?.src || "";
  let currentAccountEmail = "";
  let avatarData = "";

  function message(node, text, isError = false) {
    node.textContent = text;
    node.classList.toggle("message-error", isError);
  }
  function setTab(mode) {
    const signingUp = mode === "signup";
    signInForm.hidden = signingUp;
    signUpForm.hidden = !signingUp;
    signInTab.classList.toggle("is-active", !signingUp);
    signUpTab.classList.toggle("is-active", signingUp);
    signInTab.setAttribute("aria-selected", String(!signingUp));
    signUpTab.setAttribute("aria-selected", String(signingUp));
    document.querySelector("#account-auth-title").textContent = signingUp ? "Create Account" : "Sign in";
    message(authMessage, "");
  }
  signInTab.addEventListener("click", () => setTab("signin"));
  signUpTab.addEventListener("click", () => setTab("signup"));

  if (!config.url || !config.anonKey || !window.supabase) {
    message(authMessage, "Account services are unavailable right now. Please try again later.", true);
    return;
  }
  const client = window.tylkaSupabaseClient || (window.tylkaSupabaseClient = window.supabase.createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true }
  }));

  let adminManager=null;
  async function loadAdminManager(){
    if(!ownerNote||adminManager)return;
    adminManager=document.createElement("section");
    adminManager.className="site-admin-manager";
    adminManager.innerHTML='<h3>Administrator access</h3><p>Grant or remove record-management access for registered members. Regular members can still submit records. Website design and banner editing remain owner-only.</p><div class="site-admin-grant-row"><label for="site-admin-member-select">Member account</label><select id="site-admin-member-select"><option value="">Loading members…</option></select><button type="button" class="small-button" id="site-admin-grant">Grant admin</button></div><p class="site-admin-manager-status" id="site-admin-manager-status" role="status"></p><div class="site-admin-current-list" id="site-admin-current-list"></div>';
    ownerNote.append(adminManager);
    const status=adminManager.querySelector("#site-admin-manager-status");
    const select=adminManager.querySelector("#site-admin-member-select");
    const grant=adminManager.querySelector("#site-admin-grant");
    async function refresh(){
      status.textContent="Loading member accounts…";
      const [{data:profiles,error:profileError},{data:admins,error:adminError}]=await Promise.all([
        client.from("user_profiles").select("id,username,display_name").order("username",{ascending:true}),
        client.from("site_admins").select("user_id,granted_at")
      ]);
      if(profileError||adminError){status.textContent="Administrator management is not ready. Check that the site roles migration has been run.";return;}
      const adminIds=new Set((admins||[]).map(x=>x.user_id));
      select.replaceChildren(new Option("Choose a member account",""));
      (profiles||[]).filter(p=>p.id!==ownerId&&!adminIds.has(p.id)).forEach(p=>{
        const label=(p.display_name||p.username||"Member")+(p.username?" (@"+p.username+")":"");
        select.add(new Option(label,p.id));
      });
      const list=adminManager.querySelector("#site-admin-current-list");list.replaceChildren();
      if(!admins?.length){const empty=document.createElement("p");empty.textContent="No additional site administrators have been appointed.";list.append(empty);}
      (admins||[]).forEach(admin=>{
        const profile=(profiles||[]).find(p=>p.id===admin.user_id);
        const row=document.createElement("div");row.className="site-admin-current-row";
        const name=document.createElement("span");name.textContent=(profile?.display_name||profile?.username||"Member")+(profile?.username?" (@"+profile.username+")":"");
        const revoke=document.createElement("button");revoke.type="button";revoke.className="small-button";revoke.textContent="Remove admin";
        revoke.addEventListener("click",async()=>{revoke.disabled=true;status.textContent="Removing administrator access…";const {error}=await client.rpc("revoke_site_admin",{target_user_id:admin.user_id});if(error){status.textContent=error.message;revoke.disabled=false;return;}status.textContent="Administrator access removed.";await refresh();});
        row.append(name,revoke);list.append(row);
      });
      status.textContent="";
    }
    grant.addEventListener("click",async()=>{
      if(!select.value){status.textContent="Choose a member account first.";return;}
      grant.disabled=true;status.textContent="Granting administrator access…";
      const {error}=await client.rpc("grant_site_admin",{target_user_id:select.value});
      if(error)status.textContent=error.message;else status.textContent="Site administrator access granted.";
      grant.disabled=false;await refresh();
    });
    await refresh();
  }

  function showSignedIn(user) {
    const metadata = user.user_metadata || {};
    currentAccountEmail = user.email || "";
    authPanel.hidden = true;
    profilePanel.hidden = false;
    document.querySelector("#profile-username").value = metadata.username || "";
    document.querySelector("#profile-name").value = metadata.display_name || "";
    document.querySelector("#profile-email").value = user.email || "";
    document.querySelector("#profile-password").value = "";
    document.querySelector("#profile-bio").value = metadata.bio || "";
    avatarData = metadata.avatar_data || "";
    avatarPreview.src = avatarData || defaultAvatar;
    ownerNote.hidden = user.id !== ownerId;
    if(user.id===ownerId)loadAdminManager();
    const adminBadge=document.querySelector("#account-site-admin-badge");
    if(adminBadge)adminBadge.hidden=user.id!==ownerId;
  }
  function showSignedOut() {
    authPanel.hidden = false;
    profilePanel.hidden = true;
    signInForm.reset();
    signUpForm.reset();
    avatarData = "";
    avatarFile.value = "";
    avatarPreview.src = defaultAvatar;
    setTab("signin");
  }

  signInForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = signInForm.querySelector('button[type="submit"]');
    button.disabled = true;
    message(authMessage, "Signing in…");
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: document.querySelector("#sign-in-email").value.trim(),
        password: document.querySelector("#sign-in-password").value
      });
      if (error) throw error;
      showSignedIn(data.user);
      message(profileMessage, "You are signed in.");
    } catch (error) {
      message(authMessage, error.message || "Sign in failed.", true);
    } finally {
      button.disabled = false;
    }
  });

  signUpForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = signUpForm.querySelector('button[type="submit"]');
    button.disabled = true;
    message(authMessage, "Creating your account…");
    try {
      const username = document.querySelector("#sign-up-name").value.trim();
      const { data, error } = await client.auth.signUp({
        email: document.querySelector("#sign-up-email").value.trim(),
        password: document.querySelector("#sign-up-password").value,
        options: { data: { username, display_name: username } }
      });
      if (error) throw error;
      if (data.session && data.user) {
        showSignedIn(data.user);
        message(profileMessage, "Your account has been created.");
      } else {
        signUpForm.reset();
        message(authMessage, "Account created. Check your email for a confirmation link before signing in.");
      }
    } catch (error) {
      message(authMessage, error.message || "Account creation failed.", true);
    } finally {
      button.disabled = false;
    }
  });

  async function prepareAvatar(file) {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
      throw new Error("Choose a PNG, JPG or WebP image.");
    }
    if (file.size > 8 * 1024 * 1024) throw new Error("Please choose an image smaller than 8 MB.");
    const source = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read that image."));
      reader.readAsDataURL(file);
    });
    const image = new Image();
    image.src = source;
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("That image could not be opened."));
    });
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 320 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", 0.78);
    if (result.length > 260000) throw new Error("That image is still too large after resizing. Try a simpler image.");
    return result;
  }

  avatarFile.addEventListener("change", async () => {
    const file = avatarFile.files?.[0];
    if (!file) return;
    message(profileMessage, "Preparing profile picture…");
    try {
      avatarData = await prepareAvatar(file);
      avatarPreview.src = avatarData;
      message(profileMessage, "Profile picture ready. Save your profile to keep it.");
    } catch (error) {
      avatarFile.value = "";
      message(profileMessage, error.message || "Could not use that image.", true);
    }
  });
  avatarRemove.addEventListener("click", () => {
    avatarData = "";
    avatarFile.value = "";
    avatarPreview.src = defaultAvatar;
    message(profileMessage, "Picture removed. Save your profile to confirm the change.");
  });

  profileForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = profileForm.querySelector('button[type="submit"]');
    const username = document.querySelector("#profile-username").value.trim();
    const name = document.querySelector("#profile-name").value.trim();
    const email = document.querySelector("#profile-email").value.trim();
    const bio = document.querySelector("#profile-bio").value.trim();
    const previousEmail = currentAccountEmail;
    const password = document.querySelector("#profile-password").value;
    if (username && !/^[A-Za-z0-9._-]{3,40}$/.test(username)) {
      message(profileMessage, "Username must be 3–40 characters and use only letters, numbers, periods, underscores or hyphens.", true);
      return;
    }
    button.disabled = true;
    message(profileMessage, "Saving your profile…");
    try {
      const updates = {
        data: {
          username,
          display_name: name,
          bio,
          avatar_data: avatarData
        }
      };
      if (email) updates.email = email;
      if (password) updates.password = password;
      const { data, error } = await client.auth.updateUser(updates);
      if (error) throw error;
      showSignedIn(data.user);
      message(profileMessage, email !== previousEmail
        ? "Profile saved. Confirm the email change using the message sent to your inbox."
        : "Your profile has been saved.");
    } catch (error) {
      message(profileMessage, error.message || "Could not save your profile.", true);
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector("#account-sign-out").addEventListener("click", async () => {
    const button = document.querySelector("#account-sign-out");
    button.disabled = true;
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      showSignedOut();
      message(authMessage, "You have signed out.");
    } catch (error) {
      message(profileMessage, error.message || "Sign out failed.", true);
    } finally {
      button.disabled = false;
    }
  });

  client.auth.getSession().then(({ data, error }) => {
    if (error) throw error;
    if (data.session?.user) showSignedIn(data.session.user);
    else showSignedOut();
  }).catch(error => message(authMessage, error.message || "Could not load account.", true));

  client.auth.onAuthStateChange((_event, session) => {
    if (session?.user) showSignedIn(session.user);
    else showSignedOut();
  });
})();