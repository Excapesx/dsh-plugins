<div align="center">

# DSH Plugins

**Two local plugins for DeepSeek Harness (DSH): a balance and reasoning-effort control, and one-click mobile access over your LAN.**

![Platform](https://img.shields.io/badge/Host-DeepSeek%20Harness-4D6BFE?style=flat-square)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla%20ESM-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Dependencies](https://img.shields.io/badge/Dependencies-none-555555?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

</div>

---

Both plugins are pure local packages with no build step and no third-party dependencies. Each contains two source files: `lib/index.js` for the host process and `lib/client.js` for the browser UI. The code in this repository is the same code running on the author's machine.

| Plugin | What appears in DSH | What it does |
| --- | --- | --- |
| [`dsh-balance-effort`](plugins/dsh-balance-effort) | Balance badge in the session title bar; reasoning-effort pill beside the composer | Reads the account balance through the host process without exposing the API key to the browser, and provides a reasoning-effort slider driven by the current model catalog. |
| [`dsh-mobile-access`](plugins/dsh-mobile-access) | **Mobile Access** entry at the bottom of the sidebar | Starts an embedded reverse proxy so a phone on the same LAN can open the DSH web UI without logging in. |

> **Warning:** While `dsh-mobile-access` is running, any device that can reach the proxy port has full control over your local DSH instance, equivalent to local code execution and without authentication. Enable it only on a trusted local network and turn it off when finished. See [Security](#security).

## Installation

Both plugins are installed in the same way. The example below uses `dsh-balance-effort`; replace the name with `dsh-mobile-access` for the other plugin.

### 1. Copy the plugin source

```powershell
Copy-Item -Recurse .\plugins\dsh-balance-effort "$env:USERPROFILE\.dsh\plugins\dsh-balance-effort"
```

The target directory must be `%USERPROFILE%\.dsh\plugins\<package-name>` and contain `package.json`, `cordis.patch.yml`, and `lib/` directly.

### 2. Register it in your profile

DSH composes plugins through profiles. Edit `%USERPROFILE%\.dsh\profiles\<profile>\package.json` (usually `desktop` or `web`) in two places:

```jsonc
{
  "dependencies": {
    // 1. Add a link dependency pointing to the copied directory (use forward slashes)
    "dsh-balance-effort": "link:C:/Users/<your-name>/.dsh/plugins/dsh-balance-effort"
  },
  "dsh": {
    "profile": {
      "bundles": [
        "@deepseek-ai/dsh-base",
        "@deepseek-ai/dsh-web-app",
        // 2. Append the package name so the plugin is actually loaded
        "dsh-balance-effort"
      ]
    }
  }
}
```

### 3. Restart DSH

On restart, DSH creates the link under `profiles/<profile>/node_modules/` and bundles `lib/client.js` into the page module graph.

- **Balance badge:** right side of the session title bar, on the same row as the overflow menu.
- **Reasoning-effort pill:** right side of the composer.
- **Mobile Access:** bottom of the left sidebar, next to Settings.

The plugins are independent; install either one or both.

### Troubleshooting

1. **Nothing happens after restart:** The package name must match in four places: the `bundles` entry, the `dependencies` key, `package.json`'s `name`, and `id`/`name` in `cordis.patch.yml`.
2. **Invalid `link:` path:** Use forward slashes even on Windows. If the path is wrong, no link appears in `node_modules`.
3. **Host side not reloaded:** Routes in `lib/index.js` are registered at startup, so DSH must be restarted after changes.
4. **Browser side fails to load:** `lib/client.js` calls `window.__ModuleLoader__.load({ id, ... })`; `id` must equal the package name.
5. **Logs:** The host side logs with `ctx.logger.info` and prints one `serving ...` or `ready ...` line during startup.

## Plugin Reference

### `dsh-balance-effort`

One package that adds two controls.

#### Balance badge

- Refreshes automatically every 60 seconds; clicking forces an immediate refresh with `?force=1`.
- Failed requests are retried once after 5 seconds.
- Color reflects state: green for normal, amber when the balance is below ¥10, red when the API errors or returns `is_available: false`, and a pulsing state while loading.
- Hovering shows total balance, granted and topped-up amounts, and the update time.
- Shows "Not configured" when no API key is set instead of spamming errors.

The host registers a read-only route on DSH's own web server:

```text
GET /dsh-balance/balance[?force=1]
→ { phase, total, granted, toppedUp, currency, isAvailable, updatedLabel, source }
```

The host resolves `DEEPSEEK_API_KEY` through `ctx.credentials.resolve`, requests `https://api.deepseek.com/user/balance` server-side, and returns only numbers to the browser. The route accepts GET only, takes no user input (so it cannot be used as an SSRF pivot), responds with `no-store`, and never echoes the key. Duplicate requests within 5 seconds are coalesced, and each upstream request has a 20-second timeout.

#### Reasoning-effort slider

- The pill displays the active effort level from the model catalog's `name`.
- Drag, click the track, or use arrow keys to change it; changes are written back to the session through `modelDirectories.select()`. A reset button restores the model's default effort.
- Levels are not hard-coded: they come from `reasoning.efforts` in the model catalog and update when the model changes.
- If levels are unavailable, the plugin still renders a disabled pill explaining why (`no service`, `no catalog`, `loading`, `no selection`, `not listed`, `no levels`) instead of silently disappearing.

### `dsh-mobile-access`

Lets a phone reach a DSH Web GUI that listens only on `127.0.0.1`, with an on-screen toggle.

**Usage:** Open **Mobile Access** at the bottom of the sidebar, turn it on, and pick one of the listed LAN addresses. Connect the phone to the same Wi-Fi network and open that address in a browser. No token or pairing is required.

**How it works:**

1. An embedded HTTP reverse proxy listens on `0.0.0.0:3081` and forwards to `127.0.0.1:<dsh-port>`, rewriting `Host` and `Origin` to the loopback authority so DSH's trust fence accepts the request without configuration changes or `--trusted-host`.
2. The proxy signs a browser session cookie on the fly using the local `client-connection/browser-session` secret and injects it into forwarded requests.

Both plain HTTP and WebSocket upgrades (`/api/remote.mux`) are supported.

**Control plane** (same-origin browser calls only):

```text
GET  /dsh-mobile-access/state   → { running, dshPort, proxyPort, urls: [{ ifName, address, url }], error }
POST /dsh-mobile-access/start
POST /dsh-mobile-access/stop
```

- Does not start automatically; it must be enabled explicitly in the UI. The listener stops when the plugin is disabled or removed, or when DSH exits.
- The proxy port defaults to `3081`; if it is in use, `start` returns HTTP 500 and the error is shown in the panel.
- Link-local addresses such as `169.254.x.x` are filtered out because phones cannot reach them.

## Security

- **`dsh-balance-effort`:** The browser receives balance numbers only. The API key stays inside the host process; the route is read-only and accepts no parameters.
- **`dsh-mobile-access`:** While enabled, any device that can reach the port has full control over the local DSH instance (equivalent to local code execution) without authentication. The warning shown in the panel is permanent.
  - Enable it only on networks you trust (home network or your own hotspot).
  - Do not enable it on public Wi-Fi, corporate networks, or when the port is exposed to the internet.
  - Turn off Mobile Access explicitly instead of closing the browser tab.

## Uninstall

1. Remove the package name from `bundles` and the `link:` entry from `dependencies` in your profile's `package.json`.
2. Delete `%USERPROFILE%\.dsh\plugins\<package-name>`.
3. Restart DSH.

Injected styles and listeners are cleaned up with the plugin effect; nothing is left behind.

## License

MIT — see [LICENSE](LICENSE).
