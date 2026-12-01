# Browser end-to-end scripts (evidence only)

These Selenium scripts drove a **react-native-web build** of this exact source code in headless Firefox (390×844 viewport)
against a **real, running Velora backend + MongoDB 7**. They are included so the results in `docs/TEST-REPORT.md` can be
reproduced. They are **not needed to run the app** and they are **not an Android test** (see the report).

They contain sandbox paths (`/tmp/...`, a conda Firefox) that you would have to adapt. `react-native-web` is deliberately
**not** a dependency of the mobile app; it was installed with `--no-save` in a scratch copy only.
