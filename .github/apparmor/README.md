# AppArmor profiles

Ubuntu 23.10 and later stop unconfined programs from creating unprivileged user namespaces (`kernel.apparmor_restrict_unprivileged_userns=1`). The Chromium sandbox needs them, so Chromium exits with "No usable sandbox!" on GitHub's Ubuntu runners and on Ubuntu desktops.

`playwright-chromium` allows user namespaces only for the Chromium binaries Playwright installs under `~/.cache/ms-playwright`, following the [Chromium guidance](https://chromium.googlesource.com/chromium/src/+/main/docs/security/apparmor-userns-restrictions.md). The restriction stays in place for every other program, and the sandbox stays on. The owner chose this over disabling the restriction system-wide or passing `--no-sandbox`.

Load it before rendering PDFs on Ubuntu:

```sh
sudo install -m 644 .github/apparmor/playwright-chromium /etc/apparmor.d/playwright-chromium
sudo apparmor_parser -r /etc/apparmor.d/playwright-chromium
```

Used by `.github/workflows/pdf-sandbox.yml`. Containers do not need it: the Playwright image runs Chromium as `pwuser` with the seccomp profile in [`../seccomp`](../seccomp/README.md).
