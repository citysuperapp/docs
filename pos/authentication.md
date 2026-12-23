# Authentication

## Get and cache a client token

Call `GET /platform/authorize/oauth2/client_token` with the four URL-encoded query parameters below. No City signature is needed for this call. Request a comma-separated list of the scopes granted to your client, or the scope group provided during onboarding. See [Endpoints & Permissions](/pos/endpoints.md) for the scope of each operation.

**Example token request parameters**

```text
GET /platform/authorize/oauth2/client_token
  grant_type=client_credentials
  client_id={oauth_client_id}
  client_secret={oauth_client_secret}
  scope=verifyPaymentQrCode,getPromotionInfo,billPay,checkOrderStatus,promotionSubmit
```

On success, cache `data.client_token` using `data.expires_in` in seconds. Renew it shortly before expiry and send it as `Authorization: Bearer {client_token}` on each Cashier call. If authorization fails, check that the token, credentials, environment and operation scope match.

Next: [Request Signing](/pos/signing.md)
