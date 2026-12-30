# Payment Integration

Mini App (DSL), H5 Online and H5 Offline open the cashier inside CRX with `transPay`. For an external Android or iOS app, follow [Standalone App Payments](/deep-link.md) to open CRX and return by deep link. Both flows use the order creation, signature verification and status checks below.

**Only a matching, successful server-side order query confirms payment.** A native callback, a redirect or a webhook tells you when to check.

```mermaid
sequenceDiagram
    accTitle: Checkout inside CRX
    accDescr: A mini app or H5 page opens the cashier with a prepay number. The merchant verifies the order through the API before issuing a receipt.
    participant U as Customer
    participant F as Mini App or H5
    participant C as CRX app
    participant B as Your server
    participant P as CRX API
    U->>F: Check out
    F->>B: Request prepay order
    B->>P: Sign and create order
    P-->>B: Signed response
    B-->>F: Verified prepayOrderNo
    F->>C: transPay
    C->>U: Show cashier
    U->>C: Confirm
    C->>P: Pay order
    P-->>C: Payment result
    par Native result
        C-->>F: resultCode
        F->>B: Refresh order
    and Notification
        P-->>B: Signed webhook
        B-->>P: success
    end
    B->>P: Query order
    P-->>B: Status and totals
    B-->>F: Verified status
    F-->>U: Show result
```

Refresh on either signal or when the customer returns. The webhook and native callback can arrive in any order.

| 1. Checkout | 2. Native cashier | 3. Paid order |
| --- | --- | --- |
| ![CityFood order summary](_assets/cityfood-payment-checkout-ios.png) | ![Payment method selection](_assets/cityfood-payment-cashier-ios.png) | ![CityFood paid receipt](_assets/cityfood-payment-receipt-ios.png) |
| Review the order and tap **Checkout**. | Select a payment method and tap **Pay Here**. | Display the receipt after the backend confirms payment. |

## Payment Credentials and Request Signature

Confirm the active app, merchant code, enabled payment channels, **Backend Callback URL** and payment public key with CRX. Use separate UAT and production configurations.

| Value | Purpose |
| --- | --- |
| `access_token` | User profile lookup after [authorization](/auth.md) |
| `client_token` | Merchant calls to create and query an order |
| Merchant private key | Sign outgoing requests on your backend. Register its public key with CRX. |
| CRX payment public key | Verify the signed prepay response and payment notifications |

### Get a merchant token

Request a merchant client token with `GET /platform/authorize/oauth2/client_token`. Send `grant_type=client_credentials`, `client_id`, `client_secret`, and the URL-encoded `scope` granted during onboarding. Creation requires `createPaymentOrder` and queries require `queryPaymentOrder`. Request `scope=createPaymentOrder,queryPaymentOrder` or the configured group `groupPay` if it includes both.

Check `success`, read `data.client_token`, and renew it before `data.expires_in` elapses. Use `Authorization: Bearer <client_token>` for prepay creation and order queries. Cache the token by environment, client and scopes on your server. Redact token URLs and authorization headers from logs.

### Sign the request

To sign a prepay request, combine `timestamp`, `nonceStr`, and `version` with the fields inside `bizContent`. Exclude `sign` and null or empty-string values. Sort fields by ASCII key and join the original string values as `key=value` with `&`. Sign the UTF-8 bytes using RSA PKCS#1 v1.5 with SHA-256 (`SHA256withRSA`). Base64-encode the signature and place it in `sign`. Use the same values in the signed string and the JSON request.

```javascript
const { sign, verify } = require('node:crypto');

function signingBytes(fields) {
  const source = Object.keys(fields).sort()
    .filter(key => key !== 'sign' && fields[key] != null && fields[key] !== '')
    .map(key => key + '=' + fields[key])
    .join('&');
  return Buffer.from(source, 'utf8');
}

function signPrepay({ timestamp, nonceStr, version, bizContent }, privateKey) {
  const bytes = signingBytes({ timestamp, nonceStr, version, ...bizContent });
  return sign('RSA-SHA256', bytes, privateKey).toString('base64');
}

function verifyPrepay(data, paymentPublicKey) {
  const { merchOrderNo, prepayOrderNo, nonceStr, sign } = data;
  if (!merchOrderNo || !prepayOrderNo || !nonceStr || !sign) return false;
  const bytes = signingBytes({ merchOrderNo, prepayOrderNo, nonceStr });
  return verify('RSA-SHA256', bytes, paymentPublicKey, Buffer.from(sign, 'base64'));
}
```

Load `privateKey` from your server's secret store. Keep separate key pairs for the merchant's outgoing signatures and CRX's incoming notification signatures.

## Create a Prepay Order

1. On the merchant backend, validate the session, basket, price and currency. Assign a unique `merchOrderNo` and persist it before sending the request. Use the same reference to investigate timeouts or duplicate-order errors.
2. Build `bizContent` using the App ID and merchant code for this entry. For a signed-in checkout, take `openId` from the verified session. Keep `totalAmount` as a decimal string and preserve its exact representation when signing. Generate a fresh nonce and a Unix timestamp in milliseconds.
3. Send `POST /platform/order/create` with the merchant bearer token and `Content-Type: application/json`. The example shows the request structure. Replace the placeholders and compute `sign` over the final values.

```json
{
  "version": "1.0",
  "timestamp": 1796100000000,
  "nonceStr": "REPLACE_WITH_FRESH_NONCE",
  "bizContent": {
    "appId": "YOUR_CRX_APP_ID",
    "merchantCode": "YOUR_MERCHANT_CODE",
    "merchOrderNo": "SHOP-DEMO-0001",
    "openId": "VERIFIED_OPEN_ID",
    "title": "Lunch order",
    "totalAmount": "1050",
    "transCurrency": "MMK",
    "timeoutExpress": "15m"
  },
  "sign": "BASE64_MERCHANT_SIGNATURE"
}
```

Check the HTTP response and JSON `success`. Verify `data.sign` over **only** the returned `merchOrderNo`, `prepayOrderNo` and `nonceStr` using the CRX payment public key. Use the response nonce. Reject mismatched merchant order numbers or invalid signatures. Store both order numbers together. The order is still awaiting payment.

## Open the Native Payment Confirmation

Return the verified `prepayOrderNo` and the public App ID used to create the order to your frontend. Use strings for both. Open one cashier at a time and disable repeat taps until you have checked the order. In these examples, `refreshMerchantOrder` calls **your backend** for the current order.

**Mini App (DSL)** — the mini app runtime supplies its App ID.

```javascript
my.call('transPay', { transNo: prepayOrderNo }, () => refreshMerchantOrder());
```

**H5 Online and H5 Offline** — call [waitForCRX](/jsapi.md) and supply both fields. Android requires `mAppId` explicitly. On iOS the normal payment flow takes its identity from the running app, so a payload cannot correct an incorrectly launched container.

```javascript
async function openH5Cashier(appId, prepayOrderNo) {
  await waitForCRX();
  window.SuperJSBridge.call('transPay', {
    mAppId: appId,
    transNo: prepayOrderNo
  }, () => refreshMerchantOrder());
}
```

Handle a rejected `openH5Cashier` promise by checking the existing order and offering a retry when appropriate. CRX handles payment method selection, confirmation and PIN entry.

| Field | Use this value |
| --- | --- |
| `mAppId` | The Open Platform `appId` used for this prepay order. Keep it as a string. |
| `transNo` | The `data.prepayOrderNo` returned by order creation. |
| `merchOrderNo` | Your own order reference for creation and recovery. The webhook spells it `merchantOrderNo`. |
| `paymentOrderNo` | A payment reference from the notification. Keep it for reconciliation. |

### Interpret the native result

Normalize `resultCode` with `Number(result?.resultCode)`. Use the result to update the UI while you query your backend.

| Result | Next action |
| --- | --- |
| `1000` | The cashier reported success. Verify the order before showing a receipt. |
| `1012` | Processing. Show a pending state and query the same order. Block another purchase. |
| `1011` | The user closed or cancelled checkout. Check the order before offering another attempt. |
| `1002` or `2000` | Check the app binding, parameters and order status. Android H5 can return `2000` if `mAppId` or `transNo` is missing. |
| Missing or unknown result | Recover by querying the original order when the customer returns. |

## Confirm Payment and Display the Receipt

On the backend, call `GET /platform/order/query` with `appId` and the stored `merchOrderNo` or `prepayOrderNo`, using the merchant client token. Reconcile the order number, prepay number, amount and currency against your stored order. Mark the order paid only when matching data returns `data.orderStatus=SUCCESS`. Persist that result idempotently and then serve the receipt and paid-order history.

If the query returns `PENDING`, empty data or an uncertain result, keep the order open for reconciliation. Use bounded polling and refresh on page return or restart, even if the bridge never called back. A timeout or a duplicate-order response is not a reason to create another charge. Before offering a new payment, establish that the prior attempt cannot settle.

In UAT, test a lost create response, a cancelled checkout, a delayed success and duplicate notifications. Verify that your system issues one receipt and fulfills the order once.

## Payment Status Webhook

Register your merchant HTTPS callback URL with CRX. CRX sends a JSON `POST`. The notification includes `merchantOrderNo`, `paymentOrderNo`, `totalAmount`, `transCurrency`, `tradeStatus`, `transEndTime`, `notifyTime`, `nonceStr`, and `sign`. Fields such as `callbackInfo` and `paymentMethod` can be absent. Notification timestamps are in milliseconds. Store `paymentOrderNo` separately from the prepay order number passed to the cashier.

Verify the notification signature with the CRX payment public key using the same canonical ordering and excluding `sign`. Keep processing idempotent because notifications can be delivered again. Use the merchant order number to trigger an authenticated order query before recording payment success. Reject invalid signatures. After durably recording a verified event, acknowledge it with the exact plain-text body `success`, including for duplicates. Keep the order query and fulfillment retryable if your backend temporarily loses connectivity.

## API Reference

[Complete CRX Open API reference](https://crx-openapi.apifox.cn)
