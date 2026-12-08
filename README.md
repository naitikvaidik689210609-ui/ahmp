# AHMP Smart Installer update

This package contains an updated `install.sh` for the `ahmp` repository.

## What it checks
- Ubuntu/Debian + apt availability
- Base packages: curl, wget, git, CA certificates, gnupg, lsb-release, sqlite3, build-essential, Python 3, make, g++, rsync, tar and OpenSSL
- Node.js >= 22.12.0 and npm (automatically installs Node.js 22 LTS when missing/too old)
- Docker and Incus (attempts installation; these are treated as optional integrations if their upstream repositories are unavailable)
- NPM install/build failures are reported with a saved log at `/opt/fbbahi-panel/install-npm.log`

## Publish
Replace the existing `install.sh` in `naitikvaidik689210609-ui/ahmp` with this file and commit it to the `main` branch.

Then run:
```bash
bash <(curl -fsSL https://raw.githubusercontent.com/naitikvaidik689210609-ui/ahmp/main/install.sh)
```

The installer still requires root and supports Ubuntu/Debian with apt. Back up your panel database before choosing Reinstall.


## Cloudflare DNS (without Zero Trust)

The owner account now has a **Cloudflare DNS** page. It manages DNS records through
the Cloudflare API; Cloudflare Tunnel and Zero Trust are not required.

1. In Cloudflare, create an API token scoped to the target zone with `Zone:Read`
   and `DNS:Edit` permissions.
2. Open the panel as the owner and select **Cloudflare DNS**.
3. Enter the API token, the zone ID, and the root domain (for example `example.com`).
4. Add a subdomain label such as `panel` or `vps-001`, plus that VPS's public IPv4.
5. Choose whether to enable Cloudflare proxy. Use **DNS only** for SSH, Minecraft,
   and other non-HTTP services; Cloudflare's standard proxy does not proxy arbitrary ports.

The token is encrypted using the panel's existing server-side secret encryption and
is never returned to the browser after saving. Keep `JWT_SECRET`/the panel encryption
key persistent across restarts and backups; changing it can make stored encrypted
secrets unreadable.

This feature creates and manages A records. It does not automatically install Nginx,
Caddy, or TLS certificates on remote VPS machines. Configure a reverse proxy and
HTTPS on the target host separately. Each VPS record is currently created by entering
its public IP and desired hostname in the DNS Manager; it is not yet automatically
hooked into VM provisioning/deletion lifecycle events.
