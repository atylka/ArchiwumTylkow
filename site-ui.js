(() => {
  const nav = document.querySelector(".primary-nav");
  const original = nav?.querySelector("[data-owner-sign-in]");
  if (!nav || !original) return;
  const toolbar = document.querySelector(".site-toolbar");
  if (toolbar) toolbar.appendChild(nav);

  const ownerId = "7a8cd586-c68f-4078-b61d-a87f3842b07e";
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

  const accountWrap = document.createElement("div");
  accountWrap.className = "account-control";
  const accountButton = document.createElement("button");
  accountButton.type = "button";
  accountButton.className = "account-icon-button";
  accountButton.dataset.ownerSignIn = "";
  accountButton.setAttribute("aria-label", "Account");
  accountButton.title = "Account";
  accountButton.setAttribute("aria-expanded", "false");
  accountButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4.1 4.1 0 1 0 0-8.2A4.1 4.1 0 0 0 12 12Zm0 2c-4.1 0-7.4 2.1-7.4 4.7V21h14.8v-2.3C19.4 16.1 16.1 14 12 14Z"/></svg>';
  const menu = document.createElement("div");
  menu.className = "account-menu";
  menu.hidden = true;
  menu.innerHTML = '<button type="button" class="account-menu-action" data-account-sign-in>Sign In</button><button type="button" class="account-menu-action" data-account-sign-out hidden>Sign Out</button>';
  accountWrap.append(accountButton, menu);
  original.replaceWith(accountWrap);

  const signInAction = menu.querySelector("[data-account-sign-in]");
  const signOutAction = menu.querySelector("[data-account-sign-out]");
  let client = null;
  let ownerModal = null;

  function closeMenu() {
    menu.hidden = true;
    accountButton.setAttribute("aria-expanded", "false");
  }
  accountButton.addEventListener("click", event => {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
    accountButton.setAttribute("aria-expanded", String(!menu.hidden));
  });
  document.addEventListener("click", event => {
    if (!accountWrap.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });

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
    signInAction.hidden = owner;
    signOutAction.hidden = !owner;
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

  signInAction.addEventListener("click", openOwnerSignIn);
  signOutAction.addEventListener("click", async () => {
    closeMenu();
    if (client) {
      const { error } = await client.auth.signOut();
      if (error) alert(error.message || "Sign out failed.");
    }
  });

  if (!config.url || !config.anonKey || !window.supabase) {
    updateOwnerUI(null);
    return;
  }
  client = window.tylkaSupabaseClient || (window.tylkaSupabaseClient = window.supabase.createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true }
  }));
  client.auth.getSession().then(({ data: { session } }) => updateOwnerUI(session)).catch(() => updateOwnerUI(null));
  client.auth.onAuthStateChange((_event, session) => {
    updateOwnerUI(session);
    document.dispatchEvent(new CustomEvent("tylka:auth-changed"));
  });
})();
