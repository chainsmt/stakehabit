import { after } from 'next/server';

// Used on Vercel, where the API runs inside the web app. Elsewhere the
// rewrite in next.config.ts sends /api to a separate API server.

export const maxDuration = 300;

let server: Promise<string> | undefined;

/** Starts the API once per function instance. */
function getServer(): Promise<string> {
  server ??= import('@stakehabit/api')
    .then(({ startServer }) => startServer(0))
    .then((port) => `http://127.0.0.1:${port}`)
    .catch((error: unknown) => {
      server = undefined;
      throw error;
    });
  return server;
}

async function handle(request: Request): Promise<Response> {
  const origin = await getServer();
  const { pathname, search } = new URL(request.url);
  const path = pathname.replace(/^\/api/, '');
  const headers = new Headers(request.headers);
  for (const name of ['host', 'connection', 'content-length', 'transfer-encoding']) {
    headers.delete(name);
  }
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const response = await fetch(origin + path + search, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: 'manual',
    cache: 'no-store',
  });
  // Cron runs only a few times a day, so visits keep the results current.
  if (path !== '/jobs/run') after(() => runJobs(origin));
  return new Response(response.body, {
    status: response.status,
    headers: response.headers,
  });
}

async function runJobs(origin: string): Promise<void> {
  try {
    const { status } = await fetch(`${origin}/jobs/run`, {
      headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
      cache: 'no-store',
    });
    if (status !== 204) console.error(`Jobs answered ${status}`);
  } catch (error) {
    console.error('Jobs failed', error);
  }
}

export {
  handle as DELETE,
  handle as GET,
  handle as PATCH,
  handle as POST,
  handle as PUT,
};
