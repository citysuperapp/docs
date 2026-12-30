# Mini App (DSL) & IDE

Choose this route when you want to build with mini app pages, components and lifecycle hooks. A DSL project uses the mini app runtime inside CRX. If you already have HTML, CSS and JavaScript, see [H5 Online](/h5-online.md) and [H5 Offline](/h5-offline.md).

## Install IDE

Download Mini App IDE for your operating system.

[Windows](https://static.getmya.io/pub/miniapp/ide/MiniProgramStudio-3.8.3-dev.1035-x64.exe)

[macOS (Apple)](https://static.getmya.io/pub/miniapp/ide/MiniProgramStudio-3.8.3-dev.1034-arm64.dmg)

[macOS (Intel)](https://static.getmya.io/pub/miniapp/ide/MiniProgramStudio-3.8.3-dev.1033-x64.dmg)

## Environment setup and release

1. Ask CRX to onboard the merchant and bind the Open Platform application to the Mini App ID. Confirm the API base URL, merchant code, OAuth client credentials, enabled scopes, payment channels and HTTPS callback URL for the intended environment.

2. Keep the OAuth client secret, CRX tokens, and merchant signing private key in the merchant backend. Register the merchant's public key for outbound payment requests and obtain the CRX payment notification public key from Open Platform.

3. Deploy the merchant backend over HTTPS and have CRX allowlist its domain for `my.request`. Keep UAT and production credentials, callback URLs, and app configuration separate.

4. Upload and release the Mini App package to UAT. Test from City Rewards X UAT with an account that can open the mini app. Verify authorization, native cashier, server-side payment confirmation, and receipt display before requesting a production release.

## Create your first mini app project

Select **mPaaS** as the target platform.

![ide-select-target](_assets/ide-select-target.png)

Choose a project template.

![ide-select-template](_assets/ide-select-template.png)

Enter the project name and choose a folder.

![ide-project-name](_assets/ide-project-name.png)

The IDE opens your new project.

![ide-main](_assets/ide-main.png)

Download the [UAT configuration file](https://static.getmya.io/pub/miniapp/ide/mini-ide-config-uat.json) and load it in the IDE.

![ide-load-config](_assets/ide-load-config.png)

Sign in with the IDE credentials provided by City.

![ide-login](_assets/ide-login.png)

Select your mini app from Open Platform.

![ide-select-mini](_assets/ide-select-mini.png)

To preview the mini app on your phone, add your City Rewards X username to **Whitelist settings**. Use the phone number you registered with City Rewards X in the format `959xxxxxx`.

![ide-whitelist](_assets/ide-whitelist.png)

Separate multiple usernames with commas and click **Confirmation**.

Click **Preview** to generate a QR code.

![ide-preview.](_assets/ide-preview.png)

Scan the QR code with City Rewards X on your phone.

When the preview is ready, click **Upload Version** to submit your mini app for Open Platform review.

![ide-upload](_assets/ide-upload.png)

## Call CRX from a page

Call CRX actions from an initialized page with `my.call`. This example opens consent when a customer chooses to sign in. Provide the session and error handlers described in [User Authorization](/auth.md).

```javascript
Page({
  signIn() {
    my.call('getSuperAuthCode', { scopes: 'userinfo,openid' }, handleAuth);
  }
});
```

Bind the sign-in button to `signIn`. Disable it while authorization is in progress. Use the page's `onShow` hook to refresh any pending payment from your backend when the customer returns.

## Write mini app code

Use these tutorials to build your first mini program.

[Understand the Mini Program File Structure](https://miniprogram.alipay.com/docs/miniprogram/mpdev/quick-start_understand-the-mini-program-file-structure)

[Learn to Write a Todo App Demo](https://miniprogram.alipay.com/docs/miniprogram/mpdev/quick-start_learn-more-about-todo-app-demo)

Use mPaaS or custom JSAPIs to access native capabilities. For example, `my.request` sends a network request.

```js
my.request({
  url: 'https://httpbin.org/post',
  method: 'POST',
  data: {
    from: 'Mini Program',
    production: 'JSAPI',
  },
  dataType: 'json',
  success: function(res) {
    my.alert({content: 'success'});
  },
  fail: function(res) {
    my.alert({content: 'fail'});
  },
  complete: function(res) {
    my.hideLoading();
    my.alert({content: 'complete'});
  }
});

const task = my.request({url: 'https://httpbin.org/post'})
task.abort()
```

The following properties control `my.request`.

| Property     | Type     | Required | Description                                                  |
| ------------ | -------- | -------- | ------------------------------------------------------------ |
| url          | String   | Yes      | Target server url.                                           |
| headers      | Object   | No       | Set the request HTTP header. The default value is {'content-type': 'application/json'}. |
| method       | String   | No       | The default value is GET. Both GET and POST are supported.   |
| data         | Object   | No       | Request parameter.                                           |
| timeout      | Number   | No       | Timeout period in ms. The default value is 30000.            |
| dataType     | String   | No       | Expected format of the returned data. Supported formats are `json` (default), `text` and `base64`. Error callbacks may return non-JSON data. |
| enableCookie | Boolean  | No       | Indicates whether the cookie request header is used. Use `true` to send the Cookie request header. With `false`, the client ignores that header and automatically uses unexpired cookies from earlier responses. |
| success      | Function | No       | The callback function for a successful API call.             |
| fail         | Function | No       | The callback function for a failed API call.                 |
| complete     | Function | No       | The callback function used when the API call is completed. This function is always executed no matter the call succeeds or fails. |

Call `my.scan` to scan a QR code.

```js
my.scan({
  type: 'qr',
  success: (res) => {
    my.alert({ title: res.code });
  },
});
```

For the full list, see the [JSAPI Reference](https://miniprogram.alipay.com/docs/miniprogram/mpdev/api_api-reference).



[Compare JSAPI calls](/jsapi.md) · [User Authorization](/auth.md) · [Payment Integration](/pay.md)
