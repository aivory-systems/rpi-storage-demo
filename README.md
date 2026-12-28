# Rental Properties, Inc. website

Hugo static site for Rental Properties, Inc. self-storage in Berkeley County, WV.

## Build

```bash
hugo --minify
```

The generated site is written to `public/`.

`baseURL` is set in `hugo.toml`. Relative URLs are enabled so the same build can be previewed on a Cloudflare Pages `*.pages.dev` host.

## Redirects

`static/_redirects` sends `/reserve-units` and `/reserve-units/` to `/storage-rentals/`.
