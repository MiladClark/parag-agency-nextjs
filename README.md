# Parag Agency

## Local development

```sh
pnpm install
pnpm dev
```

Open http://localhost:3602.

## Production

```sh
pnpm build
pnpm start
```

Next.js uses the `PORT` environment variable for the production port and defaults to `3000`.

For a Hostinger Web App, select the Next.js preset and pnpm, use `pnpm build` as the build command, and set the site's environment variables in the Hostinger dashboard. See `.env.example` for the available settings.
