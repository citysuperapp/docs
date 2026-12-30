# Calling JSAPIs

A JSAPI lets your frontend ask the CRX client to perform a native action. The three options hosted inside CRX share the same action names. The runtime determines how you call them. A [standalone mobile app](/deep-link.md) uses a payment deep link instead.

| Task | Mini App (DSL) | H5 Online and H5 Offline |
| --- | --- | --- |
| Start native calls | From an initialized mini app page | Check `window.SuperJSBridge` or wait for `SuperJSBridgeReady` |
| Invoke a CRX action | `my.call(name, params, callback)` | `window.SuperJSBridge.call(name, params, callback)` |
| Contact your own server | `my.request` with an allowed domain | Browser `fetch` over HTTPS with the appropriate CORS policy |
| Refresh a pending order | When the page is shown again, for example in `onShow` | When the page becomes visible again or reopens |

## Mini App (DSL)

Use the mini app runtime's `my` object. The following example requests the customer's permission to share profile information. The [authorization guide](/auth.md) defines `handleAuth`.

```javascript
my.call('getSuperAuthCode', { scopes: 'userinfo,openid' }, handleAuth);
```

Use the [Mini App IDE](/miniappide.md) for the DSL project. Do not wait for an H5 document event in this runtime.

## H5 Online and H5 Offline

CRX injects the bridge into the page. It may already exist when your code runs, or it may arrive after your scripts load. Listen for `SuperJSBridgeReady` on **document** and immediately check whether the bridge is already callable. Repeat the check when a new document loads.

```javascript
function waitForCRX(timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    function cleanup() {
      clearTimeout(timer);
      document.removeEventListener('SuperJSBridgeReady', onReady);
    }
    function onReady() {
      const bridge = window.SuperJSBridge;
      if (bridge && typeof bridge.call === 'function') {
        cleanup();
        resolve(bridge);
      }
    }
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Open this page in City Rewards X and try again.'));
    }, timeoutMs);
    document.addEventListener('SuperJSBridgeReady', onReady);
    onReady();
  });
}
```

Call the helper when initializing the page or after a user action. Five seconds is an example UI timeout. If it expires, keep browsing available and let the user retry. Do not inject a substitute bridge into the page.

```javascript
async function requestH5Authorization() {
  try {
    await waitForCRX();
    window.SuperJSBridge.call(
      'getSuperAuthCode', { scopes: 'userinfo,openid' }, handleAuth
    );
  } catch (error) {
    showRetry(error.message);
  }
}
```

Here `showRetry` is your UI handler. Call the action by passing its name to `call`. A direct method such as `SuperJSBridge.getSuperAuthCode()` is not the CRX interface.

## Action parameters

| Action | Mini App (DSL) | H5 Online and H5 Offline |
| --- | --- | --- |
| [getSuperAuthCode](/auth.md) | `{ scopes: 'userinfo,openid' }` | Same explicit scope string |
| [getSuperUserInfo](/auth.md) | `{}` after authorizing `userinfo` | Same, within the authorized container |
| [transPay](/pay.md) | `{ transNo: prepayOrderNo }` | `{ transNo: prepayOrderNo, mAppId: appId }` |

**Check the launch context in UAT.** An online URL can open without the same app identity as a packaged app. Use the actual CRX entry your customers will use. Confirm that the registered app can authorize and open its own order on both platforms. If an action fails, record the platform, CRX version, environment, app ID, action name and result code. Never send the full bridge response or a customer's credentials in a support ticket.
