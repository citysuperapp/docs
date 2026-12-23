# Environments & Access

This guide is for POS engineers integrating City Rewards checkout. It covers customer identification, promotion preview, payment, payment reconciliation, rewards submission, and card operations. Start with credentials and an RSA key pair provisioned for your POS in TST or UAT.

## Checkout sequence

Get a client token → verify the customer QR → preview promotions → collect and verify all tenders → submit the final sale for rewards.

Keep one POS-generated `paymentRef` for the sale through preview, payment, status queries, and submission.

## Environments

|Apifox environment|Base URL|
|---|---|
|POS_API_TST|`https://tst-open-api.citydigital.dev`|
|POS_API_UAT|`https://open-api.citydigital.dev`|
|POS_API_PROD|`https://open-api.citydigital.io`|

Use HTTPS. Obtain the environment-specific OAuth client ID, client secret, granted scopes, and City app ID from the platform onboarding contact. Have your merchant RSA public key registered and obtain the platform public key for response verification. Configure the POS callback verification key if your integration uses payment notifications. Keep secrets and the merchant private key in the server-side integration layer and redact token URLs and customer data from logs.

Next: [Authentication](/pos/authentication.md)
