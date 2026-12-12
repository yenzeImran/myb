This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Tauri desktop and Android builds

This project includes a Tauri 2 shell for Windows and Android.

### Local Windows build

```bash
npm install
npm run tauri:build:windows
```

Unsigned NSIS and MSI artifacts are written below `src-tauri/target/debug/bundle/`.

### Local Android build

Install Android Studio / SDK command-line tools, set `ANDROID_HOME`, and add Android Rust targets:

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run tauri:android:init
npm run tauri:android:build
```

The unsigned debug APK is written below `src-tauri/gen/android/app/build/outputs/apk/`. The build produces separate ARMv7 and ARM64 APKs for Android 11 phones.

### Installing on Android 11

1. Enable **Install unknown apps** for the app used to open the APK (Files, Chrome, or email).
2. Download the APK matching the phone architecture: ARM64 APK for modern phones, ARMv7 APK for older 32-bit phones.
3. If an existing version is installed, uninstall it first; a conflicting debug signature or package is a common “App not installed” cause.
4. To inspect compatibility or ABI errors from a USB-connected phone:

```bash
adb install-multiple -r path/to/app.apk
adb logcat -d -s PackageInstaller
```

### Desktop development

```bash
npm run tauri:dev
```

Tauri starts the Next.js development server and opens the app in a native window.

### GitHub Actions

Workflow: `.github/workflows/tauri-mobile-desktop.yml`

Run it with **Actions → Tauri Android + Windows Debug Builds → Run workflow**. It uploads an unsigned Android APK plus unsigned Windows NSIS/MSI artifacts.

> This repository uses server-rendered Next.js routes, Server Actions, API routes, and a Turso database. Those features are not included by a plain static Next export and cannot be packaged as a standalone Tauri frontend. For a production desktop/mobile build, deploy the Next.js server, point Tauri at it, or migrate server/database features to a backend accessible by both platforms.
