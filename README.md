# TechPulseSoft website

An [Astro](https://astro.build) site with a small Cloudflare Worker that handles the contact form and resume uploads.

| Folder | What it holds |
| --- | --- |
| `src/data/site.ts` | Company details and page text |
| `src/pages`, `src/components` | Pages and their parts |
| `shared/forms.ts` | Form fields and limits, used by both the pages and the Worker |
| `worker` | The form, email and resume download code |
| `test` | Worker tests |

## Work on it locally

Use Node.js 22.23.4 or newer, and npm 11.

```sh
npm install
npm run dev      # pages only
npm run preview  # pages and form service together
npm run check    # type checks
npm test         # form and upload tests
```

For `npm run preview`, put these in a file named `.dev.vars`. Git ignores it.

```
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
RESEND_API_KEY=your-key
LINK_SIGNING_KEY=any-long-random-text
```

## First deployment

1. Sign in: `npx wrangler login`
2. Create the private storage: `npx wrangler r2 bucket create techpulsesoft-submissions`
3. Delete resumes and applications after 6 months, as the privacy policy promises:
   ```sh
   npx wrangler r2 bucket lifecycle add techpulsesoft-submissions expire-resumes resumes/ --expire-days 180
   npx wrangler r2 bucket lifecycle add techpulsesoft-submissions expire-applications applications/ --expire-days 180
   ```
4. In Resend, verify the `techpulsesoft.com` domain and create an API key that can only send.
5. In Cloudflare Turnstile, create a widget for the site's addresses.
6. Store the three secrets. Never put them in a file that Git tracks.
   ```sh
   npx wrangler secret put TURNSTILE_SECRET_KEY
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put LINK_SIGNING_KEY   # any long random text
   ```
7. Check `SITE_URL`, `NOTIFY_TO` and `NOTIFY_FROM` in `wrangler.jsonc`. `SITE_URL` must be the address in use, because resume links are built from it.
8. Deploy with the public Turnstile site key: `PUBLIC_TURNSTILE_SITE_KEY=your-site-key npm run deploy`

## How submissions are handled

- Each submission is saved in the private R2 bucket before the email is sent. If the email fails, an hourly job tries again.
- Resume links in emails work for 7 days. Anyone with the link can use it until then.
- Resumes must be PDF or DOCX, up to 5 MB. They are not scanned for viruses.
