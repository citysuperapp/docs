# User Authorization

The mini app requests consent in City Rewards X. Your backend exchanges the authorization code for a user access token and creates a merchant session.

[![Authorization sequence from the mini app to the merchant backend and CRX authorization server](_assets/authorization-flow.jpg)](_assets/authorization-flow.jpg ':ignore')

## Frontend Integration

Call `my.call('getSuperAuthCode', { scopes: 'userinfo,openid' }, callback)` from a page that is ready. In the example, the mini app starts authorization on the home page. Keep at most one authorization request in flight. City Rewards X presents its native consent sheet whenever consent is required. If the user cancels, keep browsing available and offer a retry when they next need the feature.

Only send a non-empty `authCode` after bridge result `1000`. Send it to your own backend over HTTPS, exchange it promptly, and request a fresh code if the exchange fails because the code expired or was already used. Keep authorization codes out of logs and page state.

```javascript
my.call('getSuperAuthCode', { scopes: 'userinfo,openid' }, result => {
  if (Number(result && result.resultCode) !== 1000 || !result.authCode) return;
  my.request({
    url: merchantBaseUrl + '/api/session',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    data: { authCode: result.authCode },
    success(response) {
      if (response.status >= 200 && response.status < 300) {
        startMerchantSession(response.data);
      } else {
        showAuthorizationError();
      }
    },
    fail: showAuthorizationError,
  });
});
```

The first request for user information opens the native consent sheet.

![CityFood consent sheet requesting phone number, nickname and profile photo](_assets/cityfood-uat-ios-consent.png)

## Backend Integration

1. Exchange the code with `GET /platform/authorize/oauth2/token`. Send `grant_type=authorization_code`, `client_id`, `client_secret`, and `code` as query parameters from the backend. Check the API response envelope and read `data.access_token`, `data.openid`, and `data.expires_in`.

2. Read the authorized profile with `GET /platform/authorize/userinfo?openId=...`. Use `Authorization: Bearer <access_token>` and pass the `openid` from the token response as the `openId` query value. Check that the returned `data.openId` matches. The response includes `nickname`, `phone`, and `countryCode` when available.

3. Bind your own merchant session to that OpenID. Return a merchant session token and only the profile fields your UI needs. Mini App displays the authorized nickname and phone in Profile. Keep CRX tokens and credentials on the backend, and redact sensitive query parameters in server and proxy logs.

Enable user authorization for the app in Open Platform. Mini App uses the `groupUser` grant configuration and requests `userinfo,openid` in the native bridge. The bridge scope string is separate from the `groupPay` scope used for merchant payment requests.

[CRX OpenAPI reference for authorization and user profile](https://crx-openapi.apifox.cn)



Next: [Payment Integration](/pay.md)
