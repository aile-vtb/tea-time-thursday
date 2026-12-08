export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ttt') {
      url.pathname = '/ttt/';
      return Response.redirect(url.href, 308);
    }
    if (!url.pathname.startsWith('/ttt/')) {
      return new Response('Not found', {status: 404});
    }
    return env.ASSETS.fetch(request);
  }
};
