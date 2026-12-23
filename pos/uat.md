# Operations & UAT

For each API response, read the HTTP status and the JSON `success`, `code` and `message`. Treat codes as strings, since upstream card and promotions responses can pass through numeric-looking codes. Keep the paymentRef, requestNumber, payOrderNo when available, API code and timestamp for support.

|Signal|POS action|
|---|---|
|CLIENT_INFO_CHECK_ERROR or VERIFICATION_FAILED|Check the environment, client credential grant and scopes, app ID and key registration, clock, canonical path, and request field types. Use a fresh nonce on the next HTTP attempt.|
|PAYMENT_CODE_EXPIRED or CODE_EXPIRED|Ask the customer to refresh their code and scan again.|
|CARD_NOT_ACTIVATED, USER_NOT_ONLINE or PAYMENT_METHOD_ERROR|Ask the customer to activate the card or open the app where applicable. Offer an eligible payment method if the chosen tender is unavailable.|
|USER_NOT_ENOUGH_CASH or USER_NOT_ENOUGH_POINT|Confirm which tenders have already settled and resolve only the unpaid portion with the cashier.|
|PAY_AMOUNT_ERROR|Compare the final online tenders and amounts against the successful payments for the same paymentRef.|
|PAYMENT_REF_EXIST, REPEAT_REQUEST or ORDER_STATUS_ERROR|Query the original paymentRef. Avoid creating a new reference or issuing a second charge while the existing result is unresolved.|

Before rollout, verify a member cash sale with rewards, CityCash or CityPoint, an app payment moving from pending to success, and a split tender with a cancellation or lost response. Verify card lifecycle operations with designated test cards. Check that the POS records each settled tender once and that an uncertain payment or rewards result can be reconciled by its original reference. Exercise callback verification and delivery if enabled. Agree on polling cadence and timeout handling during UAT.

## API Reference

[Complete POS API reference](https://crx-posapi.apifox.cn)
