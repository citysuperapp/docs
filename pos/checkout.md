# Checkout Flow

## Identify the customer and select a card

Send `POST /platform/cashier/qr/verify` with `qrCode` set to the unmodified scan value. On success, save `data.resultCardValue.cardValue.cardNumber` and `data.qrType` (`city` or `t2p`). Use the returned type in subsequent requests. Balances are under `data.resultCardValue.cardValue.cardBalances`. Ask the customer to refresh the QR and rescan if it expires or the payment response asks for another scan.

If the cashier needs to pick a linked card, pass the primary card number to `GET /platform/cashier/allcards` and use `data.cards`. Use `GET /platform/cashier/cardquery` with the chosen card number for card, balance and account details. These lookups are optional. Use the selected card only with the payment methods eligible for it. The backend can reject City Rewards X payment for a T2P QR even when verification returned supportAppPay as true.

## Preview promotions for the basket

Call `POST /platform/cashier/promotion` with the customer card, `requestValue`, `posDevice` and `orderValue`. The response supplies `data.total`, `data.vouchers` and `data.resultPromotionUseValue` with the promotion calculation and any coupon or rewards detail. Use the returned totals and eligible offers when preparing the final basket. An offer preview can create the City-side order record. Points are posted by the final submission.

|Object|What the POS sends|
|---|---|
|requestValue|POS transaction metadata including paymentRef, requestNumber, merchantCode, businessDate (YYYYMMDD), staff, store and terminal identifiers, plus payment context. Use the same paymentRef across the sale. Keep the original requestNumber when reconciling or retrying the same logical submission.|
|posDevice|Provisioned device data including merchantCode, deviceSN, deviceName, doType and tranCreateTime. The Apifox example uses Online and YYYY-MM-DD HH:mm:ss.|
|orderValue|POS receipt or order number in orderNumber, orderItems, paymentValues, and basket totals including discounts, service charge and VAT. Build the rows and exact field names from Apifox’s OrderValue, OrderItem and PaymentValue schemas.|

Use the nested request in Apifox for preview and submission. See the [split-tender example](/pos/examples.md). Recalculate the preview if the basket changes before collecting payment. Keep amounts in the MMK units used by the POS contract and reconcile with decimal arithmetic. Keep card numbers and transaction references as strings.

## Collect payment and track each tender

Call `POST /platform/cashier/bill/pay` for tenders handled or recorded by City. Send `cardNumber`, `brandName`, `paymentRef`, `notifyUrl`, `tenders`, `vouchers`, `qrType` and `requestValue` using the current nested schema. Match the top-level `paymentRef` to `requestValue.paymentRef`. Each tender contains `tenderCode`, `totalAmount`, `tenderPaymentRef1` and `tenderPaymentRef2`. Send an empty vouchers array when nothing is applied. Use the callback URL agreed during onboarding for app payments.

|tenderCode|POS behavior|
|---|---|
|City Rewards X|Starts an app payment. Keep the customer in the app and wait for payment confirmation before closing the sale. A T2P QR or a card without a linked City account can be ineligible.|
|CITYCASH|Deducts CityCash. Check the result for this tender and use the returned amount in reconciliation. If the backend requests a new scan, refresh the QR before proceeding.|
|CITYPOINT|Redeems CityPoint. Check the tender result and retain the settled amount. A card without a linked City account can be ineligible.|
|KS|Represents cash collected by the POS. The backend records the cash as settled when this tender is booked. For a cash-only rewards sale, the backend can record the KS tender during promotion submission when no cash payment record exists.|

Persist `data.paymentRef` and each returned `paymentList[]` item’s `tenderCode`, `amount`, `status` and `payOrderNo` when present. A successful HTTP response or top-level `success` confirms that the API returned a result. Determine settlement from the individual tender statuses and amounts. A mixed payment can contain both pending and successful tenders.

**Example payment result while the app tender is pending**

```json
{
  "code": "SUCCESS",
  "success": true,
  "message": "SUCCESS",
  "data": {
    "paymentRef": "POS-DEMO-0001",
    "totalAmount": 10000,
    "status": "PENDING",
    "paymentList": [
      {"tenderCode": "City Rewards X", "amount": 8000, "status": "PENDING", "payOrderNo": "PAY-DEMO-1"},
      {"tenderCode": "CITYCASH", "amount": 2000, "status": "SUCCESS", "payOrderNo": "PAY-DEMO-2"}
    ]
  },
  "sign": "BASE64_PLATFORM_SIGNATURE"
}
```

## Reconcile pending and uncertain payments

Call `GET /platform/cashier/check/order/status?paymentRef={paymentRef}` with the original reference. Optional query parameters `tenderCode` and `payOrderNo` narrow the payment list. Start with an unfiltered query when reconciling the whole sale. The top-level `data.status` describes the order, while `data.paymentList[].status` describes individual payments. `CREATED` or an empty payment list provides no evidence of settlement. A direct physical-card deduction can return a success result without a payOrderNo, so keep the original result for reconciliation.

- **PENDING or PAYING** means wait and query again within your checkout time limit. An AUTHORIZED tender also needs a settled result. Account for all requested City tenders before finalizing the POS sale.

- `SUCCESS` on a tender means that payment is settled. Compare its amount with the POS record. Preserve settled tenders when resolving a partial payment.

- **FAILED, CANCELLED or USER_CANCEL** calls for reconciliation before another payment attempt. On a timeout, disconnection or unclear result, query with the same paymentRef before taking further payment action. If payment remains uncertain, hold the sale for reconciliation.

When configured, City sends a JSON POST to the POS notifyUrl. The notification can report intermediate states. Correlate `paymentOrderNo` with `payOrderNo` saved by the POS, and use `tradeStatus` to track the event. The payload can also include merchantOrderNo, bizOrderNo, totalAmount, transCurrency, transEndTime, notifyTime, nonceStr, paymentMethod, callbackInfo and sign. Treat totalAmount as an order amount and use the status query for individual tender amounts.

Verify the callback with the provisioned callback public key. The sender uses standard Base64 SHA256withRSA over the non-empty fields other than `sign`, sorted by field name and joined as unescaped key=value pairs with ampersands. Handle duplicate or out-of-order notifications and confirm the current state by query. Use polling as the fallback. The standard bill-pay flow does not guarantee that notifyUrl is stored on the order. Verify end-to-end callback delivery in UAT before relying on it.

## Submit the final sale and confirm rewards

After all tenders have settled, or after the POS has collected the cash for a cash-only sale, call `POST /platform/cashier/promotion/submit`. Send `cardNumber`, `totalAmount`, `qrType`, `posDevice`, `requestValue`, `orderValue` and any applied `vouchers`. Preserve the sale’s paymentRef and include the final slip number, items, discounts, tax, and all final tenders in `orderValue.paymentValues[0].tenders`. Match the successful online tender amounts by code. Include KS for the collected cash portion.

Use `data.resultPromotionUseValue.rewards` for the final rewards result. The backend advances the order to `REWARDED` on successful submission. If the submission times out or a duplicate/order-state error occurs, query the original paymentRef and reconcile rewards before repeating the write. A successful payment can exist even when the final rewards call needs follow-up.

Next: [Card Operations](/pos/cards.md)
