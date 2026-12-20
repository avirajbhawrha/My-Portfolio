import portfolio from "../dist/server/index.js";

// The shared Worker expects identity from a trusted upstream. On a direct
// Cloudflare deployment, only the runtime's Access context can provide it.
export default {
  async fetch(request, env, ctx) {
    const forwarded = new Request(request);
    forwarded.headers.delete("oai-authenticated-user-id");
    forwarded.headers.delete("oai-authenticated-user-email");
    if (ctx?.access) {
      try {
        const identity = await ctx.access.getIdentity();
        if (identity?.email) {
          forwarded.headers.set("oai-authenticated-user-email", identity.email);
          forwarded.headers.set("oai-authenticated-user-id", "cloudflare-access");
        }
      } catch {
        // If identity lookup fails, continue with public access only.
      }
    }
    return portfolio.fetch(forwarded, env);
  }
};
