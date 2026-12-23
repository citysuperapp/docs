# Endpoints & Permissions

|Method|Path|Required Cashier scope|
|---|---|---|
|GET|`/platform/authorize/oauth2/client_token`|Client credentials grant|
|POST|`/platform/cashier/qr/verify`|`verifyPaymentQrCode`|
|POST|`/platform/cashier/promotion`|`getPromotionInfo`|
|POST|`/platform/cashier/bill/pay`|`billPay`|
|GET|`/platform/cashier/check/order/status`|`checkOrderStatus`|
|POST|`/platform/cashier/promotion/submit`|`promotionSubmit`|
|GET|`/platform/cashier/allcards`|`getAllCards`|
|GET|`/platform/cashier/cardquery`|`cardQuery`|
|POST|`/platform/cashier/giftcard/activate`|`cardActivate`|
|POST|`/platform/cashier/card/deactivate`|`cardDeactivate`|

Next: [Payment Examples](/pos/examples.md)
