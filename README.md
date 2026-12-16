# Aviraj Bhawrha’s portfolio

The portfolio runs as a JavaScript Worker on Sites with a D1 database. The same handler runs locally with SQLite. Node.js 24 or later is sufficient for local development. No package installation is needed.

## Folder guide

| Location | What belongs here |
| --- | --- |
| `frontend/` | Homepage, styles, terminal, project list, landscape animation and résumé |
| `frontend/assets/` | Logo, font and font license |
| `frontend/inbox/` | Owner inbox interface, served through the protected inbox route |
| `frontend/archive/` | Previous project artwork, excluded from the deployed site |
| `backend/` | Worker, local server, SQLite adapter and build script |
| `backend/test/` | Automated tests for the website and API |
| [`git/`](git/README.md) | Git workflow guide and optional commit template |
| `drizzle/` | Database migrations that Sites reads from the project root |
| `.openai/` | Site identity and hosting configuration |
| `dist/` | Generated deployment files created by the build |

Git uses `.git/`, `.gitignore` and `.gitattributes` directly at the project root. Keep `package.json` there to run all npm commands from one location.

## Run on your computer

From the project directory, run `npm start` and open <http://127.0.0.1:53791/>. Stop with Ctrl+C. Use `npm start -- --owner` to see the local test inbox at <http://127.0.0.1:53791/inbox>. The local server only listens on loopback. The owner flag simulates the owner for everyone who can reach that local server. Do not forward it or expose it to a network.

Run `npm test` to rebuild and exercise the API against temporary databases. Restart the local server after edits to rebuild the site. The preview uses `.local/portfolio.sqlite`. This database and the hosted inbox are separate.

Opening `frontend/index.html` from disk still shows the curated portfolio and direct email link. Live updates and the message form require the server.

## Résumé

The Résumé navigation link opens the original PDF in a new tab. About also offers a download. Replace `frontend/Aviraj-Bhawrha-Resume.pdf` with your latest PDF and update the page count in `frontend/index.html` when needed. Rebuild and redeploy after changes. Everyone who has portfolio access can also open the PDF, including the contact details printed on it.

## Projects

The homepage terminal runs built-in views only. Type `help` or choose a shortcut to explore featured projects, skills, education and contact links. The Projects table and terminal feature the three résumé projects in source order. Show more expands the table with GitHub links for the full collection. The theme choice stays in the current browser. The sky and hover animations respect reduced motion settings.

- The 11 curated entries are in `frontend/projects.js`. The site checks [public GitHub repositories](https://github.com/avirajbhawrha?tab=repositories) on the first project request after an hour has elapsed. New public repositories appear as additional rows in the expanded table. GitHub failures preserve the saved results and allow a retry after five minutes.
- To customize a new project, add its exact repository name, title, summary, detail, category and tags to `frontend/projects.js`. The site removes duplicate repository names when importing. Curated entries remain visible until edited or removed, including if you later make a repository private.
- The optional `extra` array pairs a label with a URL-encoded file path in the main branch.
- Use `featuredTool` on résumé entries only. Keep those projects at the start of the list. The terminal displays the tool beside each project title. Both Skills views read from the same list in `frontend/index.html`.
- Edit the introduction, education and contact links in `frontend/index.html` and the theme in `frontend/styles.css`.

## Contact and inbox

The contact form stores a name, reply address, message, and submission time. It does not send an email or notification. Open the Inbox link in the footer when signed in as the owner and choose a sender’s email to reply using your email app. Messages persist until removed from the database. The separate direct email link opens the visitor’s mail app.

| Route | Purpose |
| --- | --- |
| GET /api/projects | Curated entries plus public GitHub additions, source and last refresh time |
| POST /api/contact | JSON with name, email and message. Returns 201 after storage, 422 for invalid fields and 429 for repeated requests |
| GET /inbox | Owner-only inbox page |
| GET /api/inbox | Owner-only messages, 20 per page. Pass the returned next value as the before query parameter |

## Deployment

`backend/worker.js` implements the API, asset serving, and owner checks. `backend/build.mjs` embeds the allowlisted assets and project data into `dist/server/index.js`. Only the source files need editing. The Sites runtime supplies the authenticated identity headers and the DB binding. Do not deploy the Worker behind a server that accepts client-supplied identity headers. For a different owner, update the owner account in the handler and the local preview together.

Keep database migrations under `drizzle/` in order. The hosted deployment applies these automatically. The local adapter tracks migrations separately. The private preview is accessible only to the current audience. Local changes require a fresh build and deployment.
