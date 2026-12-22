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
NOTIFY_TO=your-email
```

## First deployment

Cloudflare builds and deploys the site from this repository whenever `main` changes.

1. In Cloudflare, turn on R2 and create a private bucket named `techpulsesoft-submissions`.
2. In the bucket's settings, add two lifecycle rules that delete objects after 180 days: one for the prefix `resumes/` and one for `applications/`. The privacy policy promises this.
3. In Cloudflare Turnstile, create a widget for the site's addresses.
4. In Workers & Pages, import this repository. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. Name: `techpulsesoft`.
5. Under Settings > Build, add the build variable `PUBLIC_TURNSTILE_SITE_KEY` with the widget's site key, then build again.
6. Under Settings > Variables and Secrets, add these as secrets. Never put them in this repository.

   | Secret | Value |
   | --- | --- |
   | `TURNSTILE_SECRET_KEY` | The widget's secret key |
   | `RESEND_API_KEY` | A Resend key that can only send |
   | `LINK_SIGNING_KEY` | Any long random text |
   | `NOTIFY_TO` | The inbox for inquiries and resumes |

Until the domain is verified in Resend, email comes from Resend's test sender and reaches only the Resend account's own address. After verifying it, change `NOTIFY_FROM` in `wrangler.jsonc`.

## How submissions are handled

- Each submission is saved in the private R2 bucket before the email is sent. If the email fails, an hourly job tries again.
- Resume links in emails work for 7 days. Anyone with the link can use it until then.
- Resumes must be PDF or DOCX, up to 5 MB. They are not scanned for viruses.
