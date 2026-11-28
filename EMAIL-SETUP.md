The contact form submits to `/api/contact`, which sends through Resend to
`hello@trusted.com.ng`. The visitor's address is the Reply-To address.

Activation requires the production runtime secret `RESEND_API_KEY`. Use a
Resend sending-only key restricted to the verified `trusted.com.ng` domain.
Store it in Sites runtime environment variables as a secret, then redeploy.
Never put the key in HTML, browser JavaScript, hosting.json, or Git.

Build: `node prepare-site.cjs`, `node seo-check.cjs`,
`node --test worker/contact.test.mjs`, then `node build-worker.cjs`.

Live Server previews the design only. It cannot execute the server endpoint.
With no runtime key, the endpoint returns an explicit configuration message;
the form keeps the visitor's details and offers direct email/download options.

Success means Resend accepted the message; it does not prove mailbox delivery.
Verify the first real submission in Resend delivery logs and the mailbox.
Basic abuse controls include same-origin requests, input/body limits, a
honeypot, and per-isolate IP attempt limits. Rate limits are not globally durable.
