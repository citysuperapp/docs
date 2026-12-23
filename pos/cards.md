# Card Operations

- `GET /platform/cashier/cardquery` takes cardNumber in the query. The card lookup returns `data.cardValue`, `data.accountValue` and `data.resultValue`. Use it for card status and balance checks.

- `GET /platform/cashier/allcards` takes the primary cardNumber in the query and returns `data.cards` for the linked customer.

- `POST /platform/cashier/giftcard/activate` takes `requestValue`, `posDevice`, `serialNumber`, `productCode` and `cardActivateCommandCode`. Apifox’s example uses `Distribute`. Use the command and product code provisioned for the gift-card operation. Read `data.resultCardSerialValue` for the resulting serial and card status. This is a card lifecycle operation.

- `POST /platform/cashier/card/deactivate` takes `requestValue`, `posDevice` and `cardNumber`. Use it for an authorized one-time-card deactivation. A successful response returns `data` as **"success"**. The payment flow can auto-deactivate a one-time card after a successful CityCash deduction. Check card status before issuing a separate deactivation or retrying a timed-out card operation.

Next: [Endpoints & Permissions](/pos/endpoints.md)
