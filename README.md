# Daddy's Audio Converter

A minimal, mobile-first Next.js application for converting audio from media files the user has permission to download and process.

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run start` — start the production server
- `npm run lint` — run ESLint
- `npm run typecheck` — run TypeScript checks

## Media and YouTube

The application does not extract or download YouTube audio. YouTube's supported APIs do not provide arbitrary audio downloads. Audio conversion will be implemented for user-provided media files that they own or are authorized to process.
