/** Prints what people wrote, newest first. See infrastructure/README.md. */
import { loadConfig } from '../config.js';
import { Database } from '../database.js';

const db = new Database(loadConfig());
const rows = await db.feedback.findMany({ orderBy: { createdAt: 'desc' } });
for (const { createdAt, message, mayQuote, name } of rows) {
  const permission = mayQuote ? `may quote as ${name}` : 'do not quote';
  console.log(`${createdAt.toISOString()} (${permission})\n${message}\n`);
}
console.log(`${rows.length} in total`);
await db.$disconnect();
