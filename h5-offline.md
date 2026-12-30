# H5 Offline

For a production website, submit a ZIP of the **built static files** to CRX. After installation, the web container can read the HTML, scripts, styles and images locally. User authorization, live data and payment still require a network connection.

## Build portable assets

Use relative paths from `index.html`. A leading slash resolves against the container root and can skip the package's `www` directory. A URL on your development host keeps the page dependent on that host.

```html
<link rel="stylesheet" href="./assets/app.css">
<img src="./images/logo.svg" alt="Shop">
<script type="module" src="./assets/app.js"></script>
```

Set the build tool's public base to a relative path, for example `base: './'` in Vite. Check the generated HTML and lazy-loaded chunks. In CSS, resolve fonts and images relative to the stylesheet. For example, `assets/app.css` can reference `url('../images/logo.svg')`. Avoid `<base href="/">` and root-relative URLs such as `/assets/app.js`.

For a single-page app, hash routes such as `./index.html#/orders` work without a server rewrite. Keep dynamic APIs on your merchant HTTPS backend. Check its allowed origins and session policy with the installed app.

## Assemble the ZIP

Confirm the **8-digit offline App ID** and **Main Entry URL** with CRX. The default entry is `/www/index.html`. In this example, replace `12345678` with the ID assigned to your offline app.

```text
12345678.zip
└── 12345678/
    └── www/
        ├── index.html
        ├── assets/
        │   ├── app.js
        │   └── app.css
        └── images/
            └── logo.svg
```

Copy the **contents** of your build output into `www/`. An extra `dist/` or project folder changes the entry path. Use simple ASCII paths and exact filename case. The upload form excludes Chinese characters in ZIP paths. Include only publishable resources. Exclude source maps with private source, development files, secrets and private keys.

For a build in `dist/`, run the following commands from the project directory on macOS or Linux with `zip` and `unzip` installed.

```bash
set -eu
APP_ID=12345678
STAGE=$(mktemp -d)
mkdir -p "$STAGE/$APP_ID/www"
cp -R dist/. "$STAGE/$APP_ID/www/"
cd "$STAGE"
test -s "$APP_ID/www/index.html"
zip -qrX "$APP_ID.zip" "$APP_ID" -x '*/.DS_Store' '*/__MACOSX/*'
unzip -Z1 "$APP_ID.zip"
echo "Submit $STAGE/$APP_ID.zip"
```

Check that the listing contains `12345678/www/index.html` and that every local asset exists where the page expects it. The initial slash in the configured entry URL belongs to the runtime path. ZIP entries start with the App ID.

## Release and verify

1. Send the ZIP, offline App ID, new package version, main entry path and intended Android and iOS client versions to the CRX release contact. Confirm the **H5 Offline** binding in Open Platform.
2. Test a fresh installation and an upgrade in UAT. Check images, fonts, lazy-loaded pages and navigation back from the cashier. A locally installed build may remain active until the next package downloads and installs.
3. When moving from Online, confirm the App ID and matching OAuth and payment credentials for the offline entry. Retest both platforms with that configuration. Keep the backend compatible with previously installed builds.
4. Request production release after UAT. Ship later static changes as a new package version.

[Call CRX JSAPIs](/jsapi.md) · [User Authorization](/auth.md) · [Payment Integration](/pay.md)
