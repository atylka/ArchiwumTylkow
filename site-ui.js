(() => {
  const nav = document.querySelector(".primary-nav");
  const original = nav?.querySelector("[data-owner-sign-in]");
  if (!nav || !original) return;
  const toolbar = document.querySelector(".site-toolbar");
  if (toolbar) toolbar.appendChild(nav);

  const ownerId = "7a8cd586-c68f-4078-b61d-a87f3842b07e";
  const header = document.querySelector(".site-header");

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

  async function loadHeaderBanner() {
    if (!client) return;
    try {
      const { data, error } = await client.from("site_settings")
        .select("banner_image_url").eq("id", "home").maybeSingle();
      if (!error) applyHeaderBanner(data?.banner_image_url || "");
    } catch (_) {
      // Keep the default text masthead if the optional banner settings are unavailable.
    }
  }

  const config = window.TYLKA_SUPABASE_CONFIG || {};
  const isUploadPage = document.body.dataset.page === "upload";
  const main = isUploadPage ? document.querySelector("#main-content") : null;
  if (main) main.hidden = true;

  const addLink = document.createElement("a");
  addLink.href = "add-record.html";
  addLink.className = "header-add-record-button";
  addLink.dataset.addRecordLink = "";
  addLink.innerHTML = '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>';
  addLink.setAttribute("aria-label", "Add Record");
  addLink.title = "Add Record";
  addLink.hidden = true;
  nav.insertBefore(addLink, original);

  const manageLink = document.createElement("a");
  manageLink.href = "archive.html";
  manageLink.className = "header-add-record-button";
  manageLink.dataset.manageRecordsLink = "";
  manageLink.innerHTML = '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16v13H4zM4 4h16v3H4zM8 11h8M8 15h8"/></svg>';
  manageLink.setAttribute("aria-label", "Manage Records");
  manageLink.title = "Manage Records";
  manageLink.hidden = true;
  nav.insertBefore(manageLink, original);

  const accountLink = document.createElement("a");
  accountLink.href = "account.html";
  accountLink.className = "account-icon-button";
  accountLink.setAttribute("aria-label", "Account");
  accountLink.title = "Account";
  accountLink.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4.1 4.1 0 1 0 0-8.2A4.1 4.1 0 0 0 12 12Zm0 2c-4.1 0-7.4 2.1-7.4 4.7V21h14.8v-2.3C19.4 16.1 16.1 14 12 14Z"/></svg>';
  const directoryLink = document.createElement("a");
  directoryLink.href = "user-directory.html";
  directoryLink.className = "header-add-record-button";
  directoryLink.dataset.userDirectoryLink = "";
  directoryLink.innerHTML = '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M16 20v-1.5c0-2-1.8-3.5-4-3.5H6c-2.2 0-4 1.5-4 3.5V20M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM18 8v6M15 11h6"/></svg>';
  directoryLink.setAttribute("aria-label", "User Directory");
  directoryLink.title = "User Directory";
  directoryLink.hidden = true;
  nav.insertBefore(directoryLink, original);
  original.replaceWith(accountLink);
  const closeMenu = () => {};
  let client = null;
  let ownerModal = null;


  let accessNotice = null;
  if (isUploadPage) {
    accessNotice = document.createElement("section");
    accessNotice.className = "owner-access-notice";
    accessNotice.hidden = true;
    accessNotice.innerHTML = '<p class="eyebrow">Private owner workspace</p><h1>Owner sign-in required</h1><p>Sign in with the archive owner account to add and manage family records.</p><button type="button" class="button button-dark" data-open-owner-login>Sign In</button><a href="index.html">Return to the coverage map</a>';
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
    ownerModal.innerHTML = '<div class="modal-card owner-sign-in-card"><button class="modal-close" type="button" aria-label="Close sign in">×</button><p class="eyebrow">Private owner workspace</p><h2>Owner Sign In</h2><p class="connection-status" id="owner-auth-status">Sign in to add records and access owner tools. Browsing is open to everyone.</p><form id="owner-sign-in-form"><label for="owner-sign-in-email">Email address</label><input id="owner-sign-in-email" type="email" autocomplete="username" required><label for="owner-sign-in-password">Password</label><input id="owner-sign-in-password" type="password" autocomplete="current-password" required><button class="button button-dark" type="submit">Sign In</button><p id="owner-sign-in-message" class="form-message" role="status"></p></form><button id="owner-sign-out" class="small-button" type="button" hidden>Sign Out</button></div>';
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
        if (data.user?.id !== ownerId) {
          await client.auth.signOut();
          throw new Error("This account does not have archive owner access.");
        }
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

  async function openOwnerSignIn() {
    closeMenu();
    if (!client) {
      alert("Owner sign-in is temporarily unavailable. Please reload the site.");
      return;
    }
    const modal = ensureModal();
    const { data: { session } } = await client.auth.getSession();
    const owner = session?.user?.id === ownerId;
    modal.querySelector("#owner-auth-status").textContent = owner
      ? "You are signed in. Owner tools are available."
      : "Sign in to add records and access owner tools. Browsing is open to everyone.";
    modal.querySelector("#owner-sign-in-form").hidden = owner;
    modal.querySelector("#owner-sign-out").hidden = !owner;
    modal.hidden = false;
  }

  function updateOwnerUI(session) {
    const owner = session?.user?.id === ownerId;
    addLink.hidden = !owner;
    manageLink.hidden = !owner;
    directoryLink.hidden = !Boolean(session?.user);
    if (main) {
      main.hidden = !owner;
      if (accessNotice) accessNotice.hidden = owner;
    }
    if (ownerModal) {
      ownerModal.querySelector("#owner-auth-status").textContent = owner
        ? "You are signed in. Owner tools are available."
        : "Sign in to add records and access owner tools. Browsing is open to everyone.";
      ownerModal.querySelector("#owner-sign-in-form").hidden = owner;
      ownerModal.querySelector("#owner-sign-out").hidden = !owner;
      if (!owner) ownerModal.hidden = true;
    }
  }

  if (!config.url || !config.anonKey || !window.supabase) {
    updateOwnerUI(null);
    return;
  }
  client = window.tylkaSupabaseClient || (window.tylkaSupabaseClient = window.supabase.createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true }
  }));
  loadHeaderBanner();
  client.auth.getSession().then(({ data: { session } }) => updateOwnerUI(session)).catch(() => updateOwnerUI(null));
  client.auth.onAuthStateChange((_event, session) => {
    updateOwnerUI(session);
    document.dispatchEvent(new CustomEvent("tylka:auth-changed"));
  });
})();
