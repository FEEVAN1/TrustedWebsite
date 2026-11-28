# Trusted Solutions Ltd

Corporate website for Trusted Solutions Ltd, with responsive company, services,
products, anti-counterfeit platform, contact, and privacy pages.

Website: https://trusted.com.ng

## Preview in VS Code

Open this folder in VS Code. Install the **Live Server** extension by Ritwick Dey,
then right-click `dist/index.html` and select **Open with Live Server**.
Use an HTTP server instead of opening HTML directly from the filesystem.

Live Server previews the design and browser interactions. It does not execute
the contact API or load `.env.local` into a server. Automatic email submission
requires the deployed Worker and its runtime secret.

## Build and check

Requires Node.js 22 or later. No third-party packages are required.

```sh
npm run build
npm test
```

`dist/` contains the rendered HTML, styles, browser scripts, and images.
`dist/server/index.js` is the generated Cloudflare Worker ES module, with the
static assets embedded. `worker/contact.mjs` contains the server-side Resend
integration; `build-worker.cjs` generates the deployable Worker.

Edit page templates in `dist/app.js` and `dist/anti-counterfeit.js`, styles in
`dist/style.css` and `dist/enhancements.css`, and SEO settings in `seo-config.json`.
Run the build after changes to refresh prerendered pages and the server bundle.

## Email and deployment

The deployed form sends to **hello@trusted.com.ng**, using the visitor's email
as Reply-To. Configure **RESEND_API_KEY** as a secret runtime variable in the
hosting platform; never add it to browser code, Git, or the hosting manifest.
See [EMAIL-SETUP.md](EMAIL-SETUP.md) for details.

### Railway

Create a Railway project from `FEEVAN1/TrustedWebsite`, branch `main`. Railway
detects the Dockerfile and uses `railway.json` for the startup command and
`/healthz` health check. The Node adapter listens on Railway's assigned `PORT`.
Set `RESEND_API_KEY` as a service variable before using the contact form.
Generate a Railway domain to verify the service before moving custom-domain DNS.

To run the same server locally after building:

```sh
node --env-file=.env.local server.mjs
```

Then open http://localhost:3000. You can run `npm start` without a local env file
to preview the website; sending will return a configuration message until a key
is supplied. Neither the Docker build nor generated browser files include secrets.

### Existing Sites deployment

`.openai/hosting.json` retains the existing Sites project identity. Its deployment
expects `dist/server/index.js`. A GitHub push alone does not deploy this website;
publication is managed separately through Sites. The domain's Go54 mailbox and
Cloudflare DNS are external services and are not configured by this repository.

`.env.example` documents the local variable name. A local `.env.local` file is
ignored by Git, and the current build scripts do not load it automatically.

## Checks

The SEO checks verify metadata, headings, canonicals, structured data, navigation
links, sitemap, and robots directives. Contact tests cover input rejection,
origin restrictions, rate limiting, provider success, and provider failure.
