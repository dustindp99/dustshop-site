# dustshop.dev

## What we're building
The studio's home page, with a list of its apps and an About page.

## Decisions
- Plain HTML and CSS on Cloudflare Workers. No framework.
- This repo is public. Personal details, draft text and planning stay out of its files, commits, issues and pull requests until Dustin approves them.
- Commits use GitHub's private email address, which is set in this repo's git config. This replaces the handbook's address here. Check it with `git config user.email` before committing, including in a new clone.
- No JavaScript on the page, and nothing loaded from other sites. The security headers in `site/_headers` block both.
- Colours are variables at the top of `site/styles.css`, each with a light and a dark value. Text must meet WCAG AA in both.
- `www.dustshop.dev` redirects through a rule in Cloudflare's dashboard, not from this repo. The README has the settings.

## Working notes for Claude
- Putting the site live needs Dustin's approval.
- `npm run check` runs every check that pull requests run.
