# Payment Integration

Create a prepay order on your backend, open the City Rewards X cashier, then verify the order on your backend before displaying a paid receipt.

[![Payment sequence showing prepay creation, native confirmation, webhook and final status query](_assets/payment-flow.jpg)](_assets/payment-flow.jpg ':ignore')

| 1. Checkout | 2. Native cashier | 3. Paid order |
| --- | --- | --- |
| ![CityFood order summary](_assets/cityfood-payment-checkout-ios.png) | ![Payment method selection](_assets/cityfood-payment-cashier-ios.png) | ![CityFood paid receipt](_assets/cityfood-payment-receipt-ios.png) |
| Review the order and tap **Checkout**. | Select a payment method and tap **Pay Here**. | Display the receipt after the backend confirms payment. |

## Payment Credentials and Request Signature

Request a merchant client token with `GET /platform/authorize/oauth2/client_token`. Send `grant_type=client_credentials`, `client_id`, `client_secret`, and `scope=groupPay`. Check `success`, read `data.client_token`, and renew it before `data.expires_in` elapses. Use `Authorization: Bearer <client_token>` for prepay creation and order queries.

To sign a prepay request, combine `timestamp`, `nonceStr`, and `version` with the fields inside `bizContent`. Exclude `sign` and null or empty-string values. Sort fields by ASCII key and join the original string values as `key=value` with `&`. Sign the UTF-8 bytes using RSA PKCS#1 v1.5 with SHA-256 (`SHA256withRSA`). Base64-encode the signature and place it in `sign`. Use the same values in the signed string and the JSON request.

```javascript
const { sign } = require('node:crypto');

function signPrepay({ timestamp, nonceStr, version, bizContent }, privateKey) {
  const fields = { timestamp, nonceStr, version, ...bizContent };
  const source = Object.keys(fields).sort()
    .filter(key => fields[key] != null && fields[key] !== '')
    .map(key => key + '=' + fields[key])
    .join('&');
  return sign('RSA-SHA256', Buffer.from(source, 'utf8'), privateKey)
    .toString('base64');
}
```

Load `privateKey` from your server's secret store. Keep separate key pairs for the merchant's outgoing signatures and CRX's incoming notification signatures.

## Create a Prepay Order

1. Validate the authenticated user, order details, and total on the merchant backend. Assign a unique `merchOrderNo` and reuse it when recovering a request with an uncertain result.

2. Call `POST /platform/order/create` with the client token and a signed JSON request. Send `appId`, `merchantCode`, `merchOrderNo`, `title`, `totalAmount` as a decimal string, `transCurrency` such as `MMK`, and `timeoutExpress` such as `15m` in `bizContent`. The CityFood signed-in payment flow also includes the user's `openId` from authorization. Use the app, merchant and client credentials for the same environment.

3. Persist `data.prepayOrderNo` alongside your merchant order number after checking that the returned `data.merchOrderNo` matches. The prepay order is still awaiting payment.

## Open the Native Payment Confirmation

```javascript
my.call('transPay', { transNo: prepayOrderNo }, () => {
  // Refresh the same merchant order through your backend.
  refreshMerchantOrder();
});
```

Pass `prepayOrderNo` as `transNo`. The native cashier owns payment method selection, confirmation, and PIN entry. Treat its callback as a signal to refresh. The callback may arrive before the payment status changes or may never arrive. Refresh on return to the page and poll the same order for a bounded period while it remains pending.

## Confirm Payment and Display the Receipt

On the backend, call `GET /platform/order/query` with `appId` and the stored `merchOrderNo` or `prepayOrderNo`, using the merchant client token. Reconcile the order number, prepay number, amount and currency against your stored order. Mark the order paid only when matching data returns `data.orderStatus=SUCCESS`. Persist that result idempotently and then serve the receipt and paid-order history.

## Payment Status Webhook

Register your merchant HTTPS callback URL with CRX. CRX sends a JSON `POST`. The notification includes `merchantOrderNo`, `paymentOrderNo`, `totalAmount`, `transCurrency`, `tradeStatus`, `transEndTime`, `notifyTime`, `nonceStr`, and `sign`. Fields such as `callbackInfo` and `paymentMethod` can be absent. Notification timestamps are in milliseconds, and `paymentOrderNo` identifies a payment rather than the prepay order passed to the cashier.

Verify the notification signature with the CRX payment public key using the same canonical ordering and excluding `sign`. Keep processing idempotent because notifications can be delivered again. Use the merchant order number to trigger an authenticated order query before recording payment success. Return the plain-text body `success` once the notification has been processed or confirmed as a duplicate.

## API Reference

[Complete CRX Open API reference](https://crx-openapi.apifox.cn)
