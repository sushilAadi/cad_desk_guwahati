// Runs a .sql file against SUPABASE_DB_URL without ever printing the URL (it holds the password).
// Usage: node --env-file=.env.local scripts/db-run.mjs file.sql
import { spawnSync } from "node:child_process"
const url = process.env.SUPABASE_DB_URL
if (!url) { console.error("SUPABASE_DB_URL is not set"); process.exit(1) }
// spawnSync never throws, and stderr is scrubbed below, so the URL can't end up in output.
const r = spawnSync("/opt/homebrew/opt/libpq/bin/psql", ["-d", url, "-v", "ON_ERROR_STOP=1", "-q", "-f", process.argv[2]], {
  stdio: ["ignore", "inherit", "pipe"],
})
const err = String(r.stderr || "").replaceAll(url, "<db-url>").replace(/:\/\/[^@\s]+@/g, "://***@")
if (err) process.stderr.write(err)
process.exit(r.status ?? 1)
