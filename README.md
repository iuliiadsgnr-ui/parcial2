# Bento Noir — Studio website

Static 4-page site. No build step: push the folder to GitHub and deploy it on Netlify (publish directory = repository root, no build command).

```
index.html        Home — dark hero with glitch media node, Philosophy, pinned Selected Works, CTA
services.html     Services & Rates — areas, tiers, matrix, live add-on estimator
process.html      Process & Flow — method timeline, sprint chart, stack, revision rules
works.html        Works & Contact — case index + modal, FAQ, Bootstrap 5 + Netlify contact form

assets/css/styles.css    Shared design system (tokens, header, footer, every section)
assets/css/contact.css   Bootstrap 5 form re-skinned with Bento Noir tokens (works.html only)
assets/css/glitch.css    Hero glitch layer (index.html only)
assets/js/main.js        Shared runtime (reveals, header, magnetic buttons, cursor trail, newsletter)
assets/js/contact.js     Bootstrap validation + Netlify AJAX submit + success/error states
assets/js/glitch.js      Canvas 2D editorial glitch for the hero media node
assets/js/home.js | services.js | process.js | works.js   Page modules
```

## Contact form (works.html) — Netlify Forms

- `<form name="contact" method="POST" data-netlify="true" netlify-honeypot="bot-field" novalidate class="needs-validation">`
- Hidden `form-name=contact` input + visually hidden `bot-field` honeypot.
- Fields: `full-name`, `email`, `company` (optional), `budget` (optional), `subject`, `message`, `consent`.
- With JavaScript: validated with Bootstrap's `.was-validated` pattern, then posted to `/` with `fetch` (URL-encoded) and an inline success panel replaces the form.
- Without JavaScript: native POST; Netlify redirects to `/works.html?sent=1#start`, which shows the same success panel.

After the first deploy:
1. Netlify → Site configuration → Forms → **Enable form detection**, then redeploy once.
2. Submit a test message on the live site; it appears under Forms → `contact`.
3. Optional: Forms → Form notifications → add an email notification to the studio inbox.

Submissions only work on the deployed site (not when opening the file locally or on a plain local server); locally the form shows its error state instead.

## Things to set before launch

| What | Where |
| --- | --- |
| Studio availability (open/closed, booking window, next start date, slots, email) | `STUDIO` object at the top of `assets/js/main.js` |
| Newsletter endpoint | `data-endpoint=""` on `form[data-newsletter]` in each page footer |
| Legal pages | Privacy / Terms / Imprint links in each footer currently point to `#` |
| Case studies | `CASES` array in `assets/js/works.js` (copy and metrics are placeholders) |
| Real media | Elements marked `data-media-slot`; the hero one now holds the glitch canvas |

## How the layers work

- Section backgrounds are painted on `.section::before` at `z-index: -1`, the cursor canvas sits at `z-index: 0`, and content wrappers (`.wrap`) at `z-index: 1`.
- Add `data-theme="dark"` to any `.section` to invert it; the header capsule and the cursor trail switch palettes automatically.
- Bootstrap is loaded only on `works.html`, before `styles.css`, so the Bento Noir rules win; `contact.css` maps Bootstrap's variables to the palette.
- Everything respects `prefers-reduced-motion` (the glitch draws a single still frame).

Contact form: Netlify Forms (name="contact")
