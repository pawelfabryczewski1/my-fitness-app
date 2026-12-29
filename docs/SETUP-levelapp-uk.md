# Setup: levelapp.uk on Cloudflare

The app at https://levelapp.uk is published by the same workflow as the GitHub Pages site. The old address
keeps working. Do these steps once, in the Cloudflare account that has both the domain and the `levelapp-media` bucket.

## 1. Give the pictures their address
1. Cloudflare → **R2 object storage** → **levelapp-media** → **Settings**.
2. Under **Custom Domains** choose **Add**, enter `media.levelapp.uk`, then **Continue** and **Connect Domain**.
3. Wait until the status is **Active** (a few minutes). Leave the public development address (r2.dev) on: the old site uses it.

## 2. Let GitHub publish
1. Cloudflare → **Account API tokens** → **Create Token** → template **Edit Cloudflare Workers**. Limit it to this
   account and to the zone `levelapp.uk`. Copy the token; it is shown once.
2. Copy the **Account ID** (Cloudflare → Workers & Pages, on the right).
3. GitHub → repository **Settings → Secrets and variables → Actions → Secrets** → **New repository secret**, twice:
   `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Never put the token in a chat or in the code.

## 3. Publish
**Actions → Test and deploy to GitHub Pages → Run workflow.** After that every change to `main` goes to both addresses.

## Good to know
- A browser keeps its data per address, so levelapp.uk starts empty on every phone. Bring data over through the account
  once that is available, or with Settings → Backup.
- Home screen icon, push reminders and the calendar link belong to the old address: set them up again at the new one.
- Email links (invitations, password reset by an administrator) open levelapp.uk: `SITE` in
  `.github/workflows/deploy-supabase.yml`. A reset asked for on the old address still opens the old address.
- Only addresses in `cloudflare/media-cors.json` can use the pictures. If you connect a new site, add it there.
- To stop publishing levelapp.uk, delete the two secrets. To take it offline, also delete the `levelapp` Worker in Cloudflare.
