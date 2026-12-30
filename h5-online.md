# H5 Online

Use H5 Online while developing an existing website. CRX opens your hosted page in its web container. You can update the page on your own server and retry a flow without uploading a ZIP for each change.

## Register the entry URL

1. Deploy your test build to a stable HTTPS URL accessible from the test phone, for example `https://shop.example.com/crx/index.html`. Check the final URL after redirects.
2. Give CRX that URL and request an **H5 Online** entry in UAT. Confirm the assigned App ID, linked OAuth client and any payment permissions.
3. Sign in to CRX with a test account and launch the registered entry. A browser is useful for testing layout and routing. Native consent and payment require the CRX container.

## Debug inside CRX

Use the [H5 bridge readiness helper](/jsapi.md) before enabling native actions. Both H5 delivery options call the same JSAPIs. You can reuse the same JavaScript when you package the site.

- **Page stays blank.** Check HTTPS, redirects and failed script or stylesheet requests. Display a build version in your test UI so you can tell whether a cached page loaded.
- **Bridge unavailable.** Test the registered entry in CRX. Check for `window.SuperJSBridge` and listen for `SuperJSBridgeReady` on `document`. An ordinary browser cannot supply this bridge.
- **Bridge ready, authorization fails.** The launch must also identify your registered app. Verify the launch entry, environment and enabled scopes with CRX. Adding an App ID to the authorization payload cannot fix a missing container identity.
- **Backend request blocked.** Check the web origin, HTTPS API URL and CORS policy. Allow the actual test origin on your backend. When switching to an offline package, recheck the origin and session handling.

## Prepare for the offline build

Use relative paths for bundled assets from the start. Use an explicit HTTPS URL for the merchant API so a call such as `fetch('/api/session')` does not accidentally target the offline container's origin. Avoid dependencies on a development proxy or server-side route rewrites.

[Package the site for production](/h5-offline.md) · [Call CRX JSAPIs](/jsapi.md)
