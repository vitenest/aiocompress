// Used by `npm run dev`. Port 3000 is often taken by another project, which would then
// receive its requests, so the development API has its own port (see vite.config.ts).
process.env.PORT = process.env.API_PORT || '3101';
await import('./index.js');
