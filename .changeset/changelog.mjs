// Same output as the default `@changesets/cli/changelog`, but without the
// "Updated dependencies" lines for internal workspace packages.
import defaultChangelog from '@changesets/cli/changelog';

export default {
  getReleaseLine: defaultChangelog.getReleaseLine,
  getDependencyReleaseLine: async () => '',
};
