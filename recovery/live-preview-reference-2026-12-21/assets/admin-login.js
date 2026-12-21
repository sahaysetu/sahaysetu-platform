(() => {
  const form = document.getElementById('adminLoginForm');
  if (!form) return;

  const message = document.getElementById('adminLoginMessage');
  const button = document.getElementById('adminLoginSubmit') || form.querySelector('button[type="submit"]');

  function setMessage(text, success = false) {
    if (!message) return;
    message.textContent = text;
    message.className = 'form-message ' + (success ? 'success' : 'error');
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button?.disabled) return;

    const secret = String(new FormData(form).get('secret') || '');
    if (!secret) {
      setMessage('Enter the Admin secret to continue.');
      return;
    }

    const originalLabel = button?.textContent || 'Sign in';
    if (button) {
      button.disabled = true;
      button.textContent = 'Signing inâ€¦';
    }
    setMessage('Checking your Admin credentialsâ€¦', true);

    try {
      const response = await fetch('/api/v1/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ secret })
      });

      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error('The server returned an unreadable response. Please retry.');
      }

      if (!response.ok) {
        const detail = data?.message || 'Admin sign-in failed.';
        throw new Error(detail + (data?.errorId ? ' Error ID: ' + data.errorId : ''));
      }
      if (!data?.token) {
        throw new Error('The server did not issue an Admin session. Please retry.');
      }

      sessionStorage.setItem('ss_admin_token', data.token);
      form.reset();
      setMessage('Sign-in successful. Opening the Admin dashboardâ€¦', true);

      // app.js restores the authenticated Admin workspace from this session token.
      window.location.reload();
    } catch (error) {
      setMessage(error?.message || 'Unable to sign in. Please retry.');
      if (button) {
        button.disabled = false;
        button.textContent = originalLabel;
      }
    }
  });
})();
