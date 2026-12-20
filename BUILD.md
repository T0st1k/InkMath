# Build InkMath 0.5.2

Use Node.js 24 and npm. From the project root run

```sh
npm ci --ignore-scripts
npm run assets
npm test
npm run build
```

The asset step downloads the original ink2latex R3 archive over HTTPS, verifies its SHA-256 and copies the runtime and fonts from the pinned dependencies. Building requires curl and either unzip (macOS/Linux) or the built-in tar.exe (Windows 10 version 1803 or later). Once packaged, recognition works offline.

The build script creates an unsigned Windows x64 folder in `dist/InkMath`. Move the existing output before rebuilding. To run locally with Electron 45.8.2 on macOS, use `npx --yes electron@45.8.2 ./src` after the asset step.

The tests cover the math parser, mock cloud requests, stroke grouping, high exponents and synthetic formulas. They do not predict accuracy on other handwriting.

[Model terms](NOTICE.md)
