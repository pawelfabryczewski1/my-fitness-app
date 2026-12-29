// Runs only for addresses without a file (D167). Files answer by themselves, and a page of the app opened in a
// browser gets index.html. A missing file must be a plain 404: with index.html in its place, a phone that was
// saving the app for offline use while a new version came out kept that page as a script, and stayed white.
export default {
  fetch(request, env) {
    const file = new URL(request.url).pathname.split('/').pop();
    if (file.includes('.')) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } });
    return env.ASSETS.fetch(request);
  },
};
