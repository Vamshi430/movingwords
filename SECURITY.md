# Security policy

## Supported versions

Security fixes go into the latest release and the `main` branch.

## How Moving Words is meant to run

- `npm start` listens on `127.0.0.1` only, and the server rejects requests whose `Host` header is not that address or `localhost`.
- Video preview, face detection, export and project storage all happen in the browser. Media is never uploaded.
- A Sarvam key added in the editor is stored in that browser and sent with each AI request straight to Sarvam (`editor/sarvam-api.mjs`). No Moving Words server sees it.
- A key in `.env` stays on the server and is never sent to the browser.

Moving Words can be hosted as static files (`npm run build:static`), with no server at all.
To host the Node server for other people instead, put it behind an HTTPS reverse proxy, list your domain in `MOVINGWORDS_PUBLIC_HOSTS` and set `TRUST_PROXY=1`.
Leave `SARVAM_API_KEY` empty on a public server, or every visitor's AI requests are paid with your key.
The server checks hosts and origins, and rate limits each key and visitor address, but it has no accounts or authentication.

## Reporting a vulnerability

Please report security problems privately through [GitHub's private vulnerability reporting](https://github.com/Vamshi430/movingwords/security/advisories/new), not in a public issue.
Include the steps to reproduce, the version or commit, and what an attacker could do.

You should get a first reply within a week.
Once a fix is ready, it is released and the advisory is published, with credit to you unless you prefer otherwise.
