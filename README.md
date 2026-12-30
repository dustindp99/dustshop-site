# dustshop.dev

The home page for dustshop, a personal development studio.

Plain HTML and CSS in `site/`, served as static files on Cloudflare Workers (`wrangler.jsonc`). There is no build step and no JavaScript on the page.

## Preview and check

Needs Node 24.

```sh
npm ci
npm run dev      # preview at http://localhost:8787
npm run check    # everything below, which also runs on every pull request
```

| Check | What it does |
| --- | --- |
| `npm run check:html` | Checks that the HTML is valid. |
| `npm run check:links` | Checks that every link inside the site works: pages, `#anchors`, images, fonts and the share image. Links to other sites are not checked. |
| `npm test` | Tests the link checker. |

## Add an app

1. Save the app's icon in `site/apps/` as a square PNG, 192 x 192.
2. In `site/index.html`, copy the whole `<article class="sign">` block and paste it below the last one.
3. In the copy, change the icon's file name, the app's name, its platform, the sentence about it and the link.
4. Run `npm run check`, and look at the page on a narrow and a wide window.

Signs stack down the left side of the board, in the order they appear in the file.

## Change the logo

The logo is a placeholder. The header and the browser tab both use `site/logo.svg`, so replacing that file changes them everywhere. The share image includes the logo too, so redraw it afterwards.

## Change the share image

`site/share.png` is the picture shown when someone shares the link. It's a screenshot of `design/share-image.html`. Edit that page, then redraw the picture with Chrome:

```sh
google-chrome --headless --hide-scrollbars --window-size=1200,630 --screenshot=site/share.png design/share-image.html
```

## Put it live

```sh
npx wrangler login    # once per computer
npm run deploy        # publishes site/ and points dustshop.dev at it
```

`www.dustshop.dev` can't be redirected from this repo, because `_redirects` files only match paths, not domains. Set it up once in the Cloudflare dashboard, in the `dustshop.dev` zone:

1. **DNS > Records > Add record:** type `AAAA`, name `www`, address `100::`, proxy status **Proxied**. The address is a placeholder, and Cloudflare answers before anything reaches it.
2. **Rules > Overview > Create rule > Redirect Rule:**
   - Rule name: `www to dustshop.dev`
   - When: **Wildcard pattern**, request URL `http*://www.dustshop.dev/*`
   - Then: target URL `https://dustshop.dev/${2}`, status code `301`, **Preserve query string** on
   - Select **Deploy**

To check it, `curl -I "https://www.dustshop.dev/a?b=1"` should show a `301` to `https://dustshop.dev/a?b=1`.

## Fonts

Geist and Geist Mono are served from `site/fonts/` under the SIL Open Font License (`site/fonts/OFL.txt`). They are the Latin variable fonts from Fontsource 6.0.2 (`@fontsource-variable/geist` and `@fontsource-variable/geist-mono`).
