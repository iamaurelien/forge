import { defineCloudflareConfig } from '@opennextjs/cloudflare';

export default defineCloudflareConfig({
  // Uses the default dummy incremental cache; Forge API and page routes are dynamic.
  // See https://opennext.js.org/cloudflare/caching to add an R2 bucket if ISR is needed later.
});
