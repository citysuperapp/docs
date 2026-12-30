# Choose an Integration

**Where does the customer shop?** If customers use your own mobile app, choose [Standalone App Payments](/deep-link.md). Your app opens CRX at checkout and receives a return link. The other three options run inside CRX and use its JavaScript APIs.

**Already have a website?** Start with [H5 Online](/h5-online.md) so you can deploy fixes to your own server while testing inside City Rewards X (CRX). For production, package the same web build as [H5 Offline](/h5-offline.md) so CRX can load installed files locally.

**Building with mini app components?** Choose [Mini App (DSL)](/miniappide.md). The Mini App IDE builds a project for the mini app runtime. An H5 app runs ordinary web pages in the CRX web container.

| Option | What you provide | How updates reach users | How to open checkout |
| --- | --- | --- | --- |
| [Mini App (DSL)](/miniappide.md) | A mini app project uploaded from the IDE | Release a mini app version | `my.call` |
| [H5 Online](/h5-online.md) | A hosted HTTPS entry URL | Deploy to your web server and refresh, subject to caching | `SuperJSBridge.call` |
| [H5 Offline](/h5-offline.md) | A ZIP of the compiled website | Release a package version for CRX to download and install | `SuperJSBridge.call` |
| [Standalone app](/deep-link.md) | A mobile app with a registered return route | Release your own app | Payment deep link |

H5 Online is easy to debug, but startup depends on your web host and the network. H5 Offline can start faster after installation. The first download and later updates still need connectivity. All four options use your backend to confirm payment.

## Register with CRX

For **standalone payments**, confirm merchant payment access and your return scheme with CRX. Follow the [standalone setup and test checklist](/deep-link.md). You can skip the runtime setup and JSAPI authorization steps below.

For **apps inside CRX**, give your CRX onboarding contact the merchant name, target environment, app name and icon. Agree on the **App Type** and how a customer will open the app inside CRX.

- **Mini App** — select the mini app created for your merchant. Confirm the 16-digit Mini App ID and the domains allowed for `my.request`.
- **H5 Online** — register the full HTTPS entry URL. Ask for the assigned Open Platform App ID and a launch entry for testing inside CRX. Choose **H5 Online** for this flow even if the same site also serves ordinary browsers.
- **H5 Offline** — select the registered offline app. Confirm its 8-digit ID, entry path and target CRX versions before building the ZIP.

Confirm that the app is active and that the intended test users can open it. Check visibility and any minimum user level with CRX if the entry is missing. Keep IDs as strings, including long numeric IDs.

## Collect the right credentials

| Task | Confirm with CRX | Where to use it |
| --- | --- | --- |
| Launch the app | Entry URL or package ID, Open Platform App ID and environment | Client configuration and order creation |
| Identify a user | OAuth client ID, client secret and approved scopes such as `userinfo,openid` | Exchange one-time codes on your server |
| Accept payments | Merchant code, enabled channels, order creation and query scopes, HTTPS backend callback URL | Merchant order service |
| Sign and verify payment data | Register your merchant public key and obtain the CRX payment public key | Sign with your private key and verify CRX signatures on your server |

Use the API base URL CRX supplies for each environment. Keep UAT and production settings separate. The App ID identifies an app, the OAuth client ID identifies its API client, and the merchant code identifies the business. Do not substitute one for another. Keep secrets, private keys and CRX tokens out of client code and ZIP files.

## Test an app inside CRX

1. Open the registered entry on Android and iOS. Check [bridge readiness](/jsapi.md) and confirm that the consent sheet names the expected app when consent is required.
2. [Authorize a test user](/auth.md). Try approval, cancellation and a returning user. Verify the session on your backend.
3. [Create a test order](/pay.md). Try a successful payment, cancellation and a lost callback. Confirm that the same order can be reconciled without a second charge.
4. If moving from H5 Online to Offline, repeat these checks with the installed package. Confirm the new binding, allowed web origin and payment settings before release.
