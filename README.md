# Silicious by smunch: website

Static one-page site for **siliciousbysmunch.com**, plus the QR menu page at `/menu`.
No build step: what is in `site/` is exactly what the server serves.

## How deploys work

| Branch       | Deploys to                              | Use it for                        |
|--------------|-----------------------------------------|-----------------------------------|
| `develop`    | nowhere                                 | work in progress                  |
| `staging`    | https://staging.siliciousbysmunch.com   | checking changes before going live |
| `production` | https://siliciousbysmunch.com           | the live site                     |

A push to `staging` or `production` runs `.github/workflows/deploy.yml`, which checks the scripts and
copies `site/` to the VPS over SSH (rsync). Each deploy takes about 30 seconds.
Staging is kept out of Google (noindex header and a blocking robots.txt).

**Day-to-day:** changes go to `staging` first. Check the staging site, then merge `staging` into
`production` (a pull request on GitHub, or `git checkout production && git merge staging && git push`).

## What's where

```
site/                    the website (served as-is)
  index.html             the page
  assets/site.js         menu data and prices, basket, scroll animations
  assets/table3d.js      the 3D turning table in the hero
  assets/vendor/         GSAP and Three.js, self-hosted
  assets/plates/         dish cut-outs used on the table
  assets/photos/         Chef's picks photos (swap in your own, same file names)
  menu/                  QR menu page and printable menu images/PDFs
deploy/
  setup-vps.sh           one-time server setup
  nginx/                 nginx config for production + staging
.github/workflows/       automatic deploy
```

**Prices** live at the top of `site/assets/site.js` (`MENU`, takeaway prices). Delivery prices are
worked out from them (+30%, rounded up to end in 0, 5 or 9).

**Photos:** to replace a Chef's pick photo, save a square image over the same file in
`site/assets/photos/` (for example `paneer-tikka.webp`), then in `PICKS` in `site.js` change that
dish's last value from `true` to `false` to remove its "Sample photo" tag.

## One-time setup

### 1. Cloudflare DNS
Add three **A** records pointing to the VPS IP, all **Proxied** (orange cloud):
`siliciousbysmunch.com` (@), `www`, `staging`.
Then **SSL/TLS > Overview**: set mode to **Full (strict)**.

### 2. Cloudflare Origin Certificate
**SSL/TLS > Origin Server > Create Certificate**, keep the defaults
(`*.siliciousbysmunch.com, siliciousbysmunch.com`, 15 years). On the VPS save:
- the certificate as `/etc/ssl/siliciousbysmunch/origin.pem`
- the private key as `/etc/ssl/siliciousbysmunch/origin.key`

(`sudo mkdir -p /etc/ssl/siliciousbysmunch` first; paste each with `sudo nano <file>`.)
No renewals needed: Cloudflare shows visitors its own certificate.

### 3. Deploy key (on your Mac)
```bash
ssh-keygen -t ed25519 -f ~/.ssh/silicious_deploy -N "" -C "silicious-deploy"
cat ~/.ssh/silicious_deploy.pub   # public half: goes on the server (step 4)
cat ~/.ssh/silicious_deploy       # private half: goes into GitHub (step 5)
```

### 4. Server (once)
```bash
scp -r deploy root@<VPS_IP>:/tmp/silicious-deploy
ssh root@<VPS_IP> 'bash /tmp/silicious-deploy/setup-vps.sh "$(cat)"' < ~/.ssh/silicious_deploy.pub
```
It installs nginx and rsync if missing, creates a `deploy` user that can only write to
`/var/www/siliciousbysmunch`, adds the nginx site, tests the config and reloads nginx.
It doesn't change your other sites (n8n, becosowebco.com, leadsinn) and backs out if `nginx -t` fails.

### 5. GitHub secrets
Repo **Settings > Secrets and variables > Actions > New repository secret**:
- `VPS_HOST`: the server IP
- `VPS_USER`: `deploy`
- `VPS_SSH_KEY`: the whole private key from step 3, including the BEGIN/END lines
- `VPS_KNOWN_HOSTS` (recommended): output of `ssh-keyscan <VPS_IP>`
- `VPS_PORT`: only if SSH isn't on port 22

### 6. First deploy
**Actions > Deploy > Run workflow**, pick `staging`, check the staging site, then run it for `production`.
