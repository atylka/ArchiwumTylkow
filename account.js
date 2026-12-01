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
  let currentAccountEmail = "";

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

  function showSignedIn(user) {
    currentAccountEmail = user.email || "";
    authPanel.hidden = true;
    profilePanel.hidden = false;
    document.querySelector("#profile-name").value = user.user_metadata?.display_name || "";
    document.querySelector("#profile-email").value = user.email || "";
    document.querySelector("#profile-password").value = "";
    ownerNote.hidden = user.id !== ownerId;
  }
  function showSignedOut() {
    authPanel.hidden = false;
    profilePanel.hidden = true;
    signInForm.reset();
    signUpForm.reset();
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
      const name = document.querySelector("#sign-up-name").value.trim();
      const { data, error } = await client.auth.signUp({
        email: document.querySelector("#sign-up-email").value.trim(),
        password: document.querySelector("#sign-up-password").value,
        options: { data: { display_name: name } }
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

  profileForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = profileForm.querySelector('button[type="submit"]');
    const name = document.querySelector("#profile-name").value.trim();
    const email = document.querySelector("#profile-email").value.trim();
    const previousEmail = currentAccountEmail;
    const password = document.querySelector("#profile-password").value;
    button.disabled = true;
    message(profileMessage, "Saving account details…");
    try {
      const updates = { data: { display_name: name } };
      if (email) updates.email = email;
      if (password) updates.password = password;
      const { data, error } = await client.auth.updateUser(updates);
      if (error) throw error;
      showSignedIn(data.user);
      message(profileMessage, email !== previousEmail
        ? "Details saved. Confirm the email change using the message sent to your inbox."
        : "Your account details have been saved.");
    } catch (error) {
      message(profileMessage, error.message || "Could not save account details.", true);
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