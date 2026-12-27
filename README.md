# GVMS (Group Visit Management System)

A system for managing museum group visits: visit requests, staff login, a dashboard, guide assignment, visitor records and monthly reports.

Built with Next.js, React, TypeScript, Payload CMS and SQLite.

## What you need

- [Node.js](https://nodejs.org) 24.22.3 or newer (26.13.1 or newer also works)
- [Git](https://git-scm.com)
- A terminal (Command Prompt on Windows) and a code editor such as VS Code

## Set up on your computer

1. Get the code and install it:

   ```
   git clone https://github.com/qurratulaini3010/gvms.git
   cd gvms
   npm install -g pnpm@10
   pnpm install
   ```

2. Create a file named `.env` in the project folder (next to `package.json`):

   ```
   PAYLOAD_SECRET=replace-with-a-long-random-text
   DATABASE_URL=file:./gvms.db
   ```

   To generate a secret:

   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Start the system:

   ```
   pnpm dev
   ```

4. Open http://localhost:3000/admin and create the **admin** account.
5. In the admin panel:
   - Under **GVMS staff accounts**, create a user with the role `staff`.
   - Under **Guides**, add your tour guides.
6. Open http://localhost:3000 and log in with the **staff** account. The admin account is only for `/admin`.

To stop the system, press `Ctrl + C`.

## Sample data (optional)

Stop the system, then run:

```
pnpm exec payload run seed.ts
```

This adds 100 bookings, visitors and 5 guides. Every run adds more bookings. If `staff@test.com` does not exist, it is created with the password `Staff12345!`. **Never leave that password on a live site.**

## Put it online (Render + Turso)

1. At [turso.tech](https://turso.tech), create an empty database. Copy its URL and create a database token.
2. In `.env`, set `DATABASE_URL` to the Turso URL and add `DATABASE_AUTH_TOKEN=your-token`.
3. Create the tables with `pnpm dev`, then open `/admin` and create your accounts. The first run can be slow.
4. Change `DATABASE_URL` in `.env` back to `file:./gvms.db` for daily work.
5. At [render.com](https://render.com), create a **Web Service** from your GitHub repository:

   | Setting | Value |
   |---|---|
   | Build Command | `pnpm install --prod=false && pnpm build` |
   | Start Command | `pnpm start` |
   | `NODE_VERSION` | `24.24.0` |
   | `DATABASE_URL` | your Turso URL |
   | `DATABASE_AUTH_TOKEN` | your Turso token |
   | `PAYLOAD_SECRET` | a long random text |

   The last four are environment variables.

A free Render service sleeps after 15 minutes without visitors, so the next visit is slow.

## Common problems

| Problem | What to do |
|---|---|
| `"dev" is not recognized` | Run the command inside the project folder. |
| `HTTP status 401` | Check the Turso URL and token. |
| `no such table` | Create the tables (step 3 of "Put it online"). |
| Hydration warning with `bis_skin_checked` | A browser extension causes it. Turn the extension off for this site. |

## Keep private

Never upload `.env` or `gvms.db` to GitHub.
