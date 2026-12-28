# Multiplayer

`npm run dev` uses a local SQLite file. To deploy on Vercel, connect a Turso database to production and set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` there. The first request creates the tables. Keep credentials out of preview builds and the client.

The game shares positions, avatar styles and ball kicks. Inactive players disappear after 6.5 seconds. If the server is unavailable, the game still works offline after loading.

A random browser ID distinguishes repeat visits. Reloading counts as another visit. To see totals, run this in the database console.

```sql
SELECT visits, browsers FROM visits WHERE site = 'campus';
```
