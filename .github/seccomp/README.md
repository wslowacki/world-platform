# Seccomp profiles

`playwright.json` is Playwright's seccomp profile for running Chromium with its sandbox inside Docker. It is Docker's default profile plus `clone`, `setns` and `unshare` for creating user namespaces, which the Chromium sandbox needs.

- Source: [`utils/docker/seccomp_profile.json`](https://github.com/microsoft/playwright/blob/v1.66.0/utils/docker/seccomp_profile.json) in microsoft/playwright at tag `v1.66.0` (Apache License 2.0), copied without changes.
- Used by: `.github/workflows/pdf-sandbox.yml` (`docker run --security-opt seccomp=...`) and later by the Studio PDF worker container.
- Update: when Playwright is upgraded, compare with the file at the new tag and copy it again if it changed.
