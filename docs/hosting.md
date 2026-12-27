# Hosting

## Site

GitHub Pages, deployed by `.github/workflows/build.yml`, which reads `BASE_PATH` and `SITE_URL` from the
Pages settings. Only a **push** to `main` deploys; a `workflow_dispatch` run doesn't, and pull requests get
no hosted preview. Custom domain `connorscurriculum.com`; the old `serrialerror.github.io/connorscurriculum/`
redirects to it.

## DNS (Cloudflare)

A/AAAA records for GitHub Pages on `@`, a `www` CNAME to `serrialerror.github.io`, and a
`_github-pages-challenge-SerrialError` TXT record. All must stay **DNS only** (grey cloud), or GitHub can't
renew the HTTPS certificate. Cloudflare can take several minutes to serve a record after the dashboard
shows it. If the site won't load, check the authoritative nameservers (`dig @<ns> connorscurriculum.com A`)
and whether the client has IPv6 before blaming the site.

## Worker (editor sign-in and question feedback)

One Cloudflare Worker, built from `SerrialError/sveltia-cms-auth`, does both:

- **Editor sign-in.** "Sign In with GitHub" in `/admin/` goes through it (`CMS_AUTH_URL` in `src/lib/cms.ts`).
  `ALLOWED_DOMAINS` and `GITHUB_CLIENT_ID` are in that repo's `wrangler.toml`; the client secret is a
  dashboard Secret.
- **Question feedback.** "Report a problem" under each practice question
  (`src/components/practice/QuestionFeedback.svelte`, `src/lib/practice/feedback.ts`) posts to `/feedback`, which
  files an anonymous GitHub issue labeled "question feedback". It needs the `GITHUB_FEEDBACK_TOKEN` Secret
  (fine-grained, Issues: Read and write on this repo) and only accepts requests from `ALLOWED_DOMAINS`, so
  it fails from a LAN address. The feedback kinds are listed in both repos and must match.

Every push to the Worker repo's `main` redeploys it. Its `package.json` pins pnpm, because Cloudflare's
default pnpm 9 rejects the lockfile. Branch builds run `wrangler preview`, which reads the `[previews]` block
in `wrangler.toml`: add any new var or binding there too, or the build fails.
