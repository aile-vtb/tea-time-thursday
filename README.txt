木曜茶室網站
Public URL: https://otoge.live/ttt/

dist/ contains the standalone two-page public website. Open dist/index.html for offline preview.
Homepage: /ttt/ ; archive and analysis: /ttt/archive/ .
The homepage and archive share the same collected-episode dataset; building or checking does not deploy changes.

Content and rebuilds:
  content/site.json owns the show introduction, host profile, official links and curated topic selection.
  It also owns the weekly schedule and homepage-only topic_headlines keyed by video/topic ID.
  Follow content/EDITORIAL.md when composing new featured-topic headlines from the transcript; the renderer applies curated copy without inventing answers.
  profile_logo.png and ttt_logo.png are the supplied source images; preserve the originals and credits.
  templates/ owns the homepage and archive markup.
  scripts/build_pages.py renders both pages from dist/files/program-data.json using Python 3.10+ (standard library only).
  npm run build
  npm run check
Both commands are local. The analysis pipeline also invokes build_pages.py after refreshing shared data.
The homepage selects the latest collected edition by archive date; it does not fetch the latest YouTube stream.
Old homepage #episode-N, #discover, #archive and #numbers links redirect to the archive, preserving query and fragment.
Both pages also support direct file opening; navigation.js resolves directory links to index.html in file mode.

src/worker.js serves /ttt and /ttt/*; /ttt redirects to /ttt/, including query strings.
The /ttt* route also covers query strings on /ttt; other matching paths pass through to the existing origin.
scripts/stage.mjs copies the explicit public-file allowlist into .wrangler/public/ttt/.
wrangler.jsonc declares the two routes. Existing otoge.live Pages, API and other paths remain separate.

Development:
  npm ci
  npm run check
  npm run dev

Deploy from this repository:
  npm run deploy

If process-level CF_API_TOKEN or CLOUDFLARE_API_TOKEN belongs to a different service,
clear it for this process before using your existing Wrangler OAuth login.
Do not commit access tokens, .env, .wrangler, audio, ASR intermediates or node_modules.

GitHub -> Cloudflare automatic deployment can be enabled by connecting this repository
to tea-time-thursday in Cloudflare Workers Builds, with npm run stage as the build command
and npx wrangler deploy as the deploy command. Authentication is managed by Cloudflare.
GitHub Pages is not used for the otoge.live/ttt/ path deployment.

The content uses public stream archives and automatically generated transcripts.
Completed editions are compared together as one series, without processing-batch cohorts.
Topic summaries and metrics retain the limitations documented on the website.
