/** Prints what people wrote, newest first. See infrastructure/README.md. */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

// Not loadConfig(), because hosts do not hand out every secret again.
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Missing environment variable DATABASE_URL');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const rows = await db.feedback.findMany({ orderBy: { createdAt: 'desc' } });
for (const { createdAt, message, mayQuote, name } of rows) {
  const permission = mayQuote ? `may quote as ${name}` : 'do not quote';
  console.log(`${createdAt.toISOString()} (${permission})\n${message}\n`);
}
console.log(`${rows.length} in total`);
await db.$disconnect();
