/* =====================================================================
   BENTO NOIR — Contact form (works.html)
   01 Bootstrap 5 validation (.needs-validation → .was-validated)
   02 Netlify Forms submission via fetch (stays on the page)
   03 Inline success / error states (+ ?sent=1 after a no-JS post)
   04 Prefill from services.html (?tier=…&addons=…), character counter
   Without JavaScript the form still posts natively to Netlify.
   ===================================================================== */
(() => {
  'use strict';

  const form = document.querySelector('form[name="contact"]');
  if (!form) return;

  const panel = form.closest('.contact__panel');
  const success = panel.querySelector('[data-success]');
  const errorBox = form.querySelector('[data-error]');
  const submitBtn = form.querySelector('[data-submit]');
  const submitLabel = form.querySelector('[data-submit-label]');
  const message = form.querySelector('#message');
  const counter = form.querySelector('[data-count]');
  const email = form.querySelector('#email');
  const emailFeedback = form.querySelector('[data-feedback="email"]');
  const messageFeedback = form.querySelector('[data-feedback="message"]');

  /* ---------- 04 · Prefill + counter ---------- */
  const params = new URLSearchParams(location.search);
  const TIER_SUBJECT = {
    essential: 'New project — Essential tier',
    boutique: 'New project — Boutique tier',
    custom: 'New project — Custom tier',
  };
  const ADDON_NAMES = {
    shader: 'Interactive WebGL shader', scroll: 'Complex scroll choreography', page: 'Additional page',
    copy: 'Copywriting', i18n: 'Multilingual EN / ES', care: 'Care plan · 3 months',
  };
  const tier = params.get('tier');
  if (tier && TIER_SUBJECT[tier]) form.querySelector('#subject').value = TIER_SUBJECT[tier];
  const addons = (params.get('addons') || '').split(',').map((a) => ADDON_NAMES[a]).filter(Boolean);
  if (addons.length && !message.value) message.value = `Add-ons I'm interested in: ${addons.join(', ')}.\n\n`;

  const updateCount = () => {
    counter.textContent = `${message.value.length} / ${message.maxLength}`;
  };
  message.addEventListener('input', updateCount);
  updateCount();

  /* Field-specific messages (Bootstrap shows .invalid-feedback; we pick the words) */
  const refreshMessages = () => {
    emailFeedback.textContent = email.validity.valueMissing
      ? 'Please enter your email address.'
      : 'That email doesn’t look right. Try name@domain.com.';
    const left = message.minLength - message.value.trim().length;
    messageFeedback.textContent = message.validity.valueMissing
      ? 'Please tell us a little about your project.'
      : `A little more detail, please: ${Math.max(left, 1)} more character${left === 1 ? '' : 's'} needed.`;
  };
  form.addEventListener('input', refreshMessages);

  /* ---------- 03 · States ---------- */
  const showSuccess = () => {
    form.hidden = true;
    success.hidden = false;
    success.focus({ preventScroll: true });
    success.scrollIntoView({ block: 'center', behavior: window.BN && window.BN.reduceMotion ? 'auto' : 'smooth' });
  };
  const setLoading = (on) => {
    submitBtn.classList.toggle('is-loading', on);
    submitBtn.setAttribute('aria-busy', String(on));
    submitLabel.textContent = on ? 'Sending…' : 'Send message';
  };

  // Redirected back here after a native (no-JS) Netlify submission
  if (params.get('sent') === '1') {
    showSuccess();
    history.replaceState(null, '', location.pathname + '#start');
  }

  success.querySelector('[data-reset]').addEventListener('click', () => {
    form.reset();
    form.classList.remove('was-validated');
    updateCount();
    success.hidden = true;
    form.hidden = false;
    form.querySelector('#full-name').focus();
  });

  /* ---------- 01 + 02 · Validate, then post to Netlify ---------- */
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    errorBox.hidden = true;
    refreshMessages();

    // Bootstrap 5 pattern: native constraint validation + .was-validated styling
    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      const firstInvalid = form.querySelector(':invalid:not(fieldset)');
      if (firstInvalid) firstInvalid.focus();
      return;
    }
    form.classList.add('was-validated');

    // Honeypot filled → silently pretend success (bots don't need feedback)
    if (form.querySelector('[name="bot-field"]').value) { showSuccess(); return; }

    setLoading(true);
    // Local preview (file:// or localhost) has no Netlify behind it
    const isLocal = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    try {
      const body = new URLSearchParams(new FormData(form)).toString();
      // Post to this page's own path: Netlify accepts form posts on any static page
      const res = await fetch(location.pathname || '/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      if (!res.ok) throw new Error(`Netlify responded ${res.status}`);
      form.reset();
      form.classList.remove('was-validated');
      updateCount();
      showSuccess();
      setLoading(false);
    } catch (err) {
      console.warn('[Bento Noir] AJAX submit failed:', err.message);
      if (isLocal) {
        errorBox.hidden = false;
        setLoading(false);
        return;
      }
      // Fallback: native POST straight to Netlify. It redirects back to
      // /works.html?sent=1#start (the form's action), which shows the success panel.
      HTMLFormElement.prototype.submit.call(form);
    }
  });
})();
