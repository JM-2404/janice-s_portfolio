# EZER Community Wall setup

The wall uses Upstash Redis so anonymous notes persist across visitors and deployments.

## 1. Create a Redis database

1. Create a free database at https://console.upstash.com/.
2. Open the database and find the REST API section.
3. Copy the REST URL and REST token.

## 2. Add the environment variables to Vercel

In the Vercel project, open **Settings → Environment Variables** and add:

- `UPSTASH_REDIS_REST_URL` — the database REST URL
- `UPSTASH_REDIS_REST_TOKEN` — the database REST token

Add them for Production and Preview if you want the wall enabled in both environments. Keep these values private; do not put them in client-side code or commit them to GitHub.

## 3. Redeploy

After saving the variables, redeploy the project. The wall will then load and save notes using the shared database.

## Behaviour and safeguards

- Visitors can post without entering a name or email address.
- Notes are limited to 280 characters.
- The API accepts only the five supported paper colours.
- Each network address is limited to five posts per ten-minute window; the address is hashed before it is used in the rate-limit key.
- The API keeps the latest 40 notes.
- Notes are rendered as text, not HTML.

The wall is not a fully moderated community platform. The rate limit helps with spam but cannot prevent every inappropriate submission. Review the wall periodically and remove abusive content from the Redis list if needed. Do not invite visitors to share private or sensitive information.
