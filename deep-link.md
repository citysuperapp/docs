# Standalone App Payments

Use a **payment deep link** when customers shop in your own Android or iOS app and choose City Rewards X (CRX) at checkout. Your app opens CRX for payment, then receives a link back to the order. Your backend confirms the result with CRX.

Your app runs outside CRX. It needs neither a mini app package nor an H5 bridge. If customers already shop inside CRX, follow [Payment Integration](/pay.md) and call `transPay`.

## Payment flow

```mermaid
sequenceDiagram
    accTitle: Payment from a standalone merchant app
    accDescr: The merchant server creates an order. The app opens CRX and checks the order through its server after return or resume. A separate webhook also triggers reconciliation.
    participant A as Your app
    participant B as Your server
    participant C as CRX app
    participant P as CRX API
    A->>B: Pay with CRX
    B->>P: Create signed prepay order
    P-->>B: Signed prepayOrderNo
    B-->>A: App ID and prepayOrderNo
    A->>C: Open payment deep link
    C->>C: Customer confirms
    C->>P: Submit payment
    P-->>C: Payment result
    par App return
        C-->>A: /cityPayResult
        A->>B: Refresh saved order
    and Server notification
        P-->>B: Signed webhook
        B-->>P: success
    end
    B->>P: Query original order
    P-->>B: Order status and totals
    B-->>A: Verified status
```

The diagram shows a successful checkout. The return link and webhook can arrive in either order. Query on either signal and on app resume. Never wait for both.

## Set up both directions

Ask CRX to enable payment for your merchant App ID. Confirm the supported CRX versions, payment channels, credentials, keys and HTTPS webhook for each environment. Use the corresponding installed CRX build.

| Environment | CRX scheme | Launch URL prefix |
| --- | --- | --- |
| UAT | `citysuper` | `citysuper://platformapi/startapp` |
| Production | `citysupers` | `citysupers://platformapi/startapp` |

Production adds a final **s**. Select the scheme, API host, credentials and merchant App ID from the same environment. Never retry a UAT order against production.

Choose a unique return scheme and host for your app. For example, the base `merchantdemo://checkout` receives results at `merchantdemo://checkout/cityPayResult`. Replace this example with your own registered base. Keep the base free of paths, trailing slashes, queries and fragments.

- **Android** — register a browsable `VIEW` intent filter for the return scheme, host and exact path `/cityPayResult`. Handle the initial intent and subsequent intents. If you check for CRX with a package query, declare the target scheme in `<queries>`.
- **iOS** — register your return scheme in URL Types and handle incoming URLs on cold launch and while running. If using `canOpenURL`, add the CRX scheme to `LSApplicationQueriesSchemes`. CRX also checks your return scheme before opening it. Confirm with CRX that the target iOS build includes your scheme and forwards all payment parameters, including after sign-in.

The **webhook** is a separate HTTPS endpoint on your server. Never use it as the app return base.

## Create the order on your server

1. Authenticate the customer in your own app. Validate the basket, amount and currency on your server. Store a unique `merchOrderNo` against the customer and checkout before calling CRX.
2. Obtain a merchant `client_token` from `GET /platform/authorize/oauth2/client_token` with permission to create and query orders. Follow the [merchant token and signing instructions](/pay.md?id=payment-credentials-and-request-signature). The standalone app does not need to call `getSuperAuthCode`.
3. Send a signed `POST /platform/order/create` with `Authorization: Bearer <client_token>` and JSON content. The example assumes a merchant configured to accept orders without a CRX `openId`. If your configuration requires a bound user, supply a verified CRX `openId` before signing. Never substitute your local customer ID.

```json
{
  "version": "1.0",
  "timestamp": 1796100000000,
  "nonceStr": "REPLACE_WITH_FRESH_NONCE",
  "bizContent": {
    "appId": "YOUR_MERCHANT_APP_ID",
    "merchantCode": "YOUR_MERCHANT_CODE",
    "merchOrderNo": "SHOP-DEMO-0001",
    "title": "Lunch order",
    "totalAmount": "1050",
    "transCurrency": "MMK",
    "timeoutExpress": "15m"
  },
  "sign": "BASE64_MERCHANT_SIGNATURE"
}
```

Replace the example values, use a fresh millisecond timestamp and nonce, and sign the final fields. Check HTTP status and JSON `success`. Verify `data.sign` over the returned `merchOrderNo`, `prepayOrderNo` and `nonceStr` with the CRX payment public key. Match the merchant order number before storing `prepayOrderNo`. If creation times out, query by the saved `merchOrderNo` before retrying.

Return the public merchant App ID and verified prepay number to your app as strings. Keep the merchant order reference for recovery. All examples below use fictitious values.

## Build and open the deep link

| Query key | Value |
| --- | --- |
| `appId` | Always `30000001` for the CRX payment entry. |
| `action` | Always `pay`. |
| `mAppId` | Your merchant App ID, exactly `bizContent.appId` from order creation. |
| `transNo` | The verified `data.prepayOrderNo`. Your `merchOrderNo` stays with your order. |
| `cbBaseUrl` | Your app's return base, percent-encoded once as a query value. |

Use a URL builder and pass raw values. This JavaScript example illustrates the encoding for any mobile framework. Keep long IDs as strings and take the return base from trusted app configuration.

```javascript
function buildPaymentLink(environment, merchantAppId, prepayOrderNo) {
  if (environment !== 'uat' && environment !== 'production') {
    throw new Error('Unknown CRX environment');
  }
  for (const id of [merchantAppId, prepayOrderNo]) {
    if (typeof id !== 'string' || !id.trim()) throw new Error('Missing payment ID');
  }
  const scheme = environment === 'uat' ? 'citysuper' : 'citysupers';
  const query = new URLSearchParams({
    appId: '30000001',
    action: 'pay',
    mAppId: merchantAppId,
    transNo: prepayOrderNo,
    cbBaseUrl: 'merchantdemo://checkout'
  });
  return scheme + '://platformapi/startapp?' + query.toString();
}
```

The call `buildPaymentLink('uat', '1234567890123456789', 'B1234567890')` produces this UAT link.

```text
citysuper://platformapi/startapp?appId=30000001&action=pay&mAppId=1234567890123456789&transNo=B1234567890&cbBaseUrl=merchantdemo%3A%2F%2Fcheckout
```

Save the pending order before leaving your app. On a customer tap, open the URL externally with Android `ACTION_VIEW` or iOS `UIApplication.open`. Disable repeat taps. If the matching CRX app cannot open, offer installation or a return to checkout. A successful launch only means the device accepted the URL. Keep tokens, keys, personal data and payment credentials out of links and logs.

## Handle the return and verify payment

CRX appends `/cityPayResult` and query parameters to your base. A successful checkout can return the following link.

```text
merchantdemo://checkout/cityPayResult?resultCode=1000&errorMsg=ok&transNo=B1234567890
```

1. Validate the scheme, host and exact path. Parse the query once. Reject duplicate keys and match `transNo` to the pending prepay number for the current customer. Ignore unrelated links. Treat all link fields as untrusted.
2. Use `resultCode` for an interim message. `1000` reports success, `1011` cancellation, `1012` processing and `1002` failure or unknown status. Treat `errorMsg` as diagnostic text only. A missing return, an unfamiliar result or a closed app still requires a status check.
3. Ask your server to look up the saved order for the authenticated customer. It calls `GET /platform/order/query` with the merchant `appId` and the stored `merchOrderNo` or `prepayOrderNo`, using the merchant bearer token. Confirm `data.orderStatus=SUCCESS` and match the references, amount and currency before issuing a receipt or fulfilling the order.
4. Independently [verify and acknowledge the webhook](/pay.md?id=payment-status-webhook). Handle repeated notifications and returns idempotently. Keep uncertain orders pending, retry with bounded backoff and refresh on resume or restart. Do not initiate another charge while the original can still settle.

## Test before release

On Android and iOS, test with CRX signed in and signed out, with each app closed and already running, and with CRX missing. Verify that the cashier receives the original `mAppId` and `transNo` and the result reaches your registered route. Test approval, cancellation, manual return, duplicate links and a delayed webhook. Confirm that each successful order produces one receipt even when no return link arrives.

[Payment API details](/pay.md) · [Complete CRX Open API reference](https://crx-openapi.apifox.cn)
