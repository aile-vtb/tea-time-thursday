export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname.endsWith('.workers.dev') && !url.pathname.startsWith('/ttt')) {
      if (url.pathname === '/') {
        url.pathname = '/ttt/';
        return Response.redirect(url.href, 308);
      }
      return new Response('Not found', {status: 404});
    }
    if (url.pathname === '/ttt') {
      url.pathname = '/ttt/';
      return Response.redirect(url.href, 308);
    }
    if (!url.pathname.startsWith('/ttt/')) {
      return fetch(request);
    }
    return env.ASSETS.fetch(request);
  }
};
