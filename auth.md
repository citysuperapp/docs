# User Authorization

Use authorization to sign a CRX customer in to your service. The frontend obtains a one-time code. Your backend exchanges it with CRX, checks the user's identity and issues a merchant session. This flow applies to Mini App (DSL), H5 Online and H5 Offline.

```mermaid
sequenceDiagram
    accTitle: User authorization inside CRX
    accDescr: CRX gives the frontend a one-time code. The merchant server exchanges it for a token and creates a customer session.
    participant U as Customer
    participant F as Mini App or H5
    participant C as CRX app
    participant B as Your server
    participant P as CRX Auth
    U->>F: Sign in
    F->>C: getSuperAuthCode
    opt Consent required
        C->>U: Request access
        U->>C: Approve
    end
    C->>P: Request code
    P-->>C: authCode
    C-->>F: authCode
    F->>B: Send one-time code
    B->>P: Exchange code
    P-->>B: access_token and openid
    opt Profile needed
        B->>P: Request userinfo
        P-->>B: Authorized profile
    end
    B->>B: Verify identity
    B-->>F: Merchant session
    F-->>U: Signed in
```

## Before you start

- Ask CRX to activate the app, bind the OAuth client and enable the scopes your feature needs. The example uses `userinfo,openid` for profile and identity. A platform scope group such as `groupUser` is an onboarding setting. Send the individual scope names in the bridge call.
- Start from the registered CRX entry with a signed-in test account. The native container supplies the app identity for authorization. Check this binding again when switching from a hosted URL to an offline package.
- Request consent at the point of use. If all requested scopes are already granted or configured for silent authorization, CRX can return a code without showing a sheet.

## Frontend Integration

Allow only one authorization attempt at a time. Pass `scopes` explicitly as a comma-separated **string** so the result does not depend on client defaults.

**Mini App (DSL)**

```javascript
my.call('getSuperAuthCode', { scopes: 'userinfo,openid' }, handleAuth);
```

**H5 Online and H5 Offline**

Use [waitForCRX](/jsapi.md) before calling the bridge. The helper handles both a bridge that is already available and a delayed ready event.

```javascript
waitForCRX().then(() => {
  window.SuperJSBridge.call(
    'getSuperAuthCode', { scopes: 'userinfo,openid' }, handleAuth
  );
}).catch(() => showRetry('Open this page in City Rewards X.'));
```

**Handle the result in either runtime**

A client can return `resultCode` as a number or a string. The following handler assumes that your app provides `showRetry`, `continueBrowsing`, `startMerchantSession` and `exchangeWithMerchant`. Release the sign-in button when the attempt finishes.

```javascript
async function handleAuth(result) {
  const status = Number(result && result.resultCode);
  if (status === 1011) return continueBrowsing();
  const code = result && result.authCode;
  if (status !== 1000 || typeof code !== 'string' || !code.trim()) {
    return showRetry('Authorization unavailable. Please try again.');
  }
  try {
    const session = await exchangeWithMerchant(code);
    startMerchantSession(session);
  } catch {
    showRetry('Sign in again to request a new code.');
  }
}
```

| Result | What your app should do |
| --- | --- |
| `1000` and a non-empty `authCode` | Send the code immediately to your backend. Some clients include `successScopes` and `errorScopes`. Treat them as optional. |
| `1011` | The user declined or closed the sheet. Leave the feature optional and let the user initiate a retry. |
| `1001`, missing code or unknown result | Stop the exchange. Check sign-in state, app binding and allowed scopes. Offer a fresh attempt without looping. |

CRX shows the app name and requested information when it needs consent.

![CityFood consent sheet requesting phone number, nickname and profile photo](_assets/cityfood-uat-ios-consent.png)

## Send the code to your backend

Implement an HTTPS endpoint such as `POST /api/session` on **your server**. The examples assume it accepts JSON `{ "authCode": "..." }`, returns a merchant session on success and uses a non-2xx status for failure. Replace the example host. Keep codes out of URLs, page state, logs and analytics.

**Mini App (DSL)** — allowlist the merchant domain for `my.request`.

```javascript
function exchangeWithMerchant(authCode) {
  return new Promise((resolve, reject) => {
    my.request({
      url: 'https://api.shop.example.com/api/session',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: { authCode },
      success(response) {
        if (response.status >= 200 && response.status < 300) {
          resolve(response.data);
        } else {
          reject(new Error('Session exchange failed'));
        }
      },
      fail: reject
    });
  });
}
```

**H5 Online and H5 Offline** — allow the intended web origin on the merchant server.

```javascript
async function exchangeWithMerchant(authCode) {
  const response = await fetch('https://api.shop.example.com/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ authCode })
  });
  if (!response.ok) throw new Error('Session exchange failed');
  return response.json();
}
```

## Backend Integration

1. **Exchange the code once.** From your server, call `GET /platform/authorize/oauth2/token` with URL-encoded query parameters `grant_type=authorization_code`, `client_id`, `client_secret` and `code` (the exact `authCode`). Use credentials bound to the launching app in the same environment. Exchange promptly. If the code expired, was consumed or the exchange result is uncertain, request a fresh code.
2. **Check the response.** Check HTTP status and JSON `success`. Require `data.access_token` and `data.openid` for this flow. Respect `data.expires_in`. Redact the token endpoint's query string in server and proxy logs.
3. **Fetch the authorized profile when needed.** Send `GET /platform/authorize/userinfo?openId={openid}` with `Authorization: Bearer {access_token}`. Use the exact `data.openid` from step 2. The query parameter is spelled `openId`. Require `userinfo` permission and check that the returned `data.openId` matches. Handle absent fields such as `phone`, `nickname` or `countryCode`.
4. **Create a merchant session.** Bind the verified OpenID to the correct application and customer. Return only your session and the profile fields the UI needs. Keep the client secret and CRX tokens on the server. For a signed-in payment, look up `openId` from this session.

## Optional profile display

After a successful `userinfo` authorization, you can request display data in the **same open CRX container**. Use the matching call below and read `result.data` only when `Number(result.resultCode) === 1000`. Fields can include `nickname`, `avatarUrl`, `phone` and `countryCode`.

```javascript
// Mini App (DSL)
my.call('getSuperUserInfo', {}, displayProfile);
```

```javascript
// H5 Online or Offline, after bridge readiness
window.SuperJSBridge.call('getSuperUserInfo', {}, displayProfile);
```

Use this data for display only. Your server establishes identity through the code exchange. After an account change, container restart or consent revocation, discard stale profile data and let the user authorize again.

[Authorization API reference](https://crx-openapi.apifox.cn) · [Payment Integration](/pay.md)
