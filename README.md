# Daddy's Music Library

A small, mobile-first family music library. The administrator uploads MP3 files; anyone with the app link can browse, play and download the collection.

## Stack

- Next.js App Router, React and TypeScript
- Tailwind CSS
- Supabase Auth, Postgres and private Storage
- Vercel hosting

## Environment variables

Set these in Vercel (Production, Preview and Development):

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-publishable-key
```

The second variable name is retained for compatibility with the initial setup; its value should be the Supabase **Publishable key**. Both values are intended for browser use. Never put a Supabase secret/service-role key in a `NEXT_PUBLIC_` variable.

## Supabase setup

1. In Authentication > Users, create the administrator user with an email and password. Disable public sign-ups in Authentication settings.
2. Open the SQL Editor and run the complete `supabase/setup.sql` script.
3. Copy the administrator user's UUID from Authentication > Users.
4. Run this SQL separately, replacing the placeholder with the real UUID:

   ```sql
   insert into public.library_admins (user_id)
   values ('YOUR_ADMIN_AUTH_USER_UUID');
   ```

5. The setup script creates the private `music` Storage bucket, `tracks` table, and Row Level Security policies. It is safe to create the bucket through the script even if you already created it manually.

## Routes

- `/` — family music library
- `/admin` — administrator sign-in and MP3 management

## Local development

```bash
npm install
npm run dev
```

Only MP3 uploads up to 50 MB are accepted. The catalogue is readable to anyone with the app URL; only the Auth user added to `library_admins` can upload or delete music. The Storage bucket is private; the app creates short-lived signed links for playback and downloads.
