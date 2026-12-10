# Contributing

Thank you for your interest in Forge. The product name, license, and public releases are decided by the maintainer; please do not change the license or `Required Notice`.

## Development

- Node.js 24 is recommended.
- Run `npm install`, then `npm run dev:mock` for a local UI backed by synthetic fixture data.
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` must stay green.
- Never commit secrets, tokens, `.env` / `.env.local` files, database connection strings, or real personal health data. Use synthetic fixtures in tests, docs, and screenshots.

## Pull requests

- Work on a feature branch and open a pull request against `main`.
- Keep changes focused and small. Update tests and documentation alongside code changes.
- Code, comments, tests, and documentation are in English. UI locale and time zone are driven by configuration, not hard-coded.

## Releasing

This project follows [Semantic Versioning](https://semver.org/) and [Keep a Changelog](https://keepachangelog.com/).

1. On a release branch, bump `version` in `package.json` (and `package-lock.json`).
2. Move entries under `## [Unreleased]` in `CHANGELOG.md` into a new `## [X.Y.Z] - YYYY-MM-DD` section, leaving an empty `[Unreleased]` section above it. Update comparison links at the bottom of `CHANGELOG.md`.
3. Open a pull request, wait for CI, and merge into `main`.
4. Tag the merge commit as `vX.Y.Z` and push the tag:

   ```sh
   git tag -a vX.Y.Z <merge-sha> -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```

5. Pushing the tag triggers `.github/workflows/release.yml`, which extracts that version's section from `CHANGELOG.md` and creates the GitHub Release.

Do not tag a commit that has not been merged into `main`.

## Security

Please see [SECURITY.md](SECURITY.md) for vulnerability reporting instructions. Do not open public issues for undisclosed security vulnerabilities.
