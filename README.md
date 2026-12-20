# Aviraj Bhawrha’s Portfolio

The portfolio runs on Cloudflare Workers with D1. A separate Sites deployment uses its own D1 database. The same handler runs locally with SQLite. Node.js 24 or later is sufficient for local development. Publishing to Cloudflare uses the project’s Wrangler dependency.

## Folder guide

| Location | What belongs here |
| --- | --- |
| `frontend/index.html` | Homepage content, skills and navigation |
| `frontend/css/` | Styles for the homepage and inbox |
| `frontend/js/` | Terminal, animation, project list and contact form |
| `frontend/assets/` | Résumé, logo, font and font license |
| `frontend/inbox/` | Owner inbox page and its script |
| `backend/` | Worker, Cloudflare adapter, local server and build script |
| `backend/db/` | SQLite adapter and SQL migrations shared with D1 |
| `backend/test/` | Automated tests for the website and API |
| `package.json`, `package-lock.json` | Project commands and pinned dependencies |
| `wrangler.toml`, `.openai/` | Hosting configuration for Cloudflare and Sites |
| `dist/`, `node_modules/`, `.wrangler/` | Generated build output, installed dependencies and Wrangler state |
| `.local/` | Private local preview database |

Run commands from `aviraj-portfolio/`. Review edits with `git status --short` and `git diff`. Run `npm test` before committing. Publishing is a separate step.

## Run on your computer


From the project directory, run `npm start` and open <http://127.0.0.1:53791/>. Stop with Ctrl+C. Use `npm start -- --owner` to see the local test inbox at <http://127.0.0.1:53791/inbox>. The local server only listens on loopback. The owner flag simulates the owner for everyone who can reach that local server. Do not forward it or expose it to a network.

Run `npm test` to rebuild and exercise the API against temporary databases. Restart the local server after edits to rebuild the site. The preview uses `.local/portfolio.sqlite`. This database and the hosted inbox are separate.

Opening `frontend/index.html` from disk still shows the curated portfolio and direct email link. Live updates and the message form require the server.

The 2.8-second Terminal + Aurora intro plays each time the homepage loads at the top, including on refresh. Background tabs wait until you switch to them. Click, tap, scroll or press a key to skip it. Direct links to sections and reduced motion settings bypass the intro.

## Résumé


The Résumé navigation link opens the original PDF in a new tab. About also offers a download. Replace `frontend/assets/Aviraj-Bhawrha-Resume.pdf` with your latest PDF and update the page count in `frontend/index.html` when needed. Rebuild and redeploy after changes. Everyone who has portfolio access can also open the PDF, including the contact details printed on it.

## Projects

The homepage terminal runs built-in views only. Type `help` or choose a shortcut to explore featured projects, skills, education and contact links. The Projects table and terminal feature the three résumé projects in source order. Show more expands the table with GitHub links for the full collection. The theme choice stays in the current browser. The sky and hover animations respect reduced motion settings.

- The 11 curated entries are in `frontend/js/projects.js`. The site checks [public GitHub repositories](https://github.com/avirajbhawrha?tab=repositories) on the first project request after an hour has elapsed. New public repositories appear as additional rows in the expanded table. GitHub failures preserve the saved results and allow a retry after five minutes.
- To customize a new project, add its exact repository name, title, summary, detail, category and tags to `frontend/js/projects.js`. The site removes duplicate repository names when importing. Curated entries remain visible until edited or removed, including if you later make a repository private.
- The optional `extra` array pairs a label with a URL-encoded file path in the main branch.
- Use `featuredTool` on résumé entries only. Keep those projects at the start of the list. The terminal displays the tool beside each project title. Both Skills views read from the same list in `frontend/index.html`.
- Edit the introduction, education and contact links in `frontend/index.html` and the theme in `frontend/css/styles.css`.

## Contact and inbox

The contact form stores a name, reply address, message, and submission time. It does not send an email or notification. Open the Inbox link in the footer when signed in as the owner and choose a sender’s email to reply using your email app. Messages persist until removed from the database. The separate direct email link opens the visitor’s mail app.


| Route | Purpose |
| --- | --- |
| GET /api/projects | Curated entries plus public GitHub additions, source and last refresh time |
| POST /api/contact | JSON with name, email and message. Returns 201 after storage, 422 for invalid fields and 429 for repeated requests |
| GET /inbox | Owner-only inbox page |
| GET /api/inbox | Owner-only messages, 20 per page. Pass the returned next value as the before query parameter |

## Publish to Cloudflare

The public portfolio is at [aviraj-portfolio.avirajj-portfolio.workers.dev](https://aviraj-portfolio.avirajj-portfolio.workers.dev/). Run the following from the directory containing `wrangler.toml`. On a new computer, first run `npm ci` and `npx wrangler login`.

Run the tests, then publish if they pass.

```powershell
npm.cmd test
if ($LASTEXITCODE -eq 0) { npx.cmd wrangler deploy }
```

Wrangler runs the build, deploys `backend/cloudflare.mjs` to the existing `aviraj-portfolio` Worker and binds `DB` to `portfolio-db`. Keep that entry point in `wrangler.toml`. It discards visitor-supplied identity headers and uses Cloudflare Access identity for the owner check. The website and contact form are public.

To read Cloudflare submissions, open [Cloudflare D1](https://dash.cloudflare.com/?to=/:account/workers/d1), select `portfolio-db` and view the `messages` table. The website inbox requires [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) to authenticate the owner on both `/inbox` and `/api/inbox`. Without that identity both routes return 403. The local preview and Sites have separate message stores.

Open the public URL and refresh at the top of the page to check the intro. The Cloudflare deployment stays online when the local server stops.

## Sites deployment

`backend/worker.js` implements the API, asset serving, and owner checks. `backend/build.mjs` embeds the allowlisted assets and project data into `dist/server/index.js`. Only the source files need editing. The Sites runtime supplies the authenticated identity headers and the DB binding. Do not deploy the Worker behind a server that accepts client-supplied identity headers. For a different owner, update the owner account in the handler and the local preview together.

Add new SQL migrations to `backend/db/migrations/` in order. Wrangler and SQLite read that folder directly. The build copies the same files to `dist/.openai/drizzle/` for Sites. Keep existing migration filenames and contents unchanged.
