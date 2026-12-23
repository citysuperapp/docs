# Request Signing

## Sign every Cashier request

1. Set `City-App-Id` to the registered City app ID. Set `City-Timestamp` to the current Unix time in milliseconds as a 13-digit string. Use a fresh `City-Nonce` for each HTTP attempt. Keep the POS clock synchronized. The verifier allows up to five minutes of clock skew.

2. Build a JSON object with string fields `method`, `path`, `timestamp` and `nonce`. Use the uppercase method and public path beginning with /platform, without the origin or query string. Include `params` for query parameters, using decoded strings as values. Use a JSON object as `body` for JSON POST requests and send it with Content-Type application/json. For a bodyless GET, omit body and send the parameters in the URL. Omit params when the query is empty.

3. Use the documented JSON fields and types. Omit null fields and preserve meaningful empty strings, zeroes and false values. The Cashier verifier signs the JSON body after binding it to the request type, so extra fields or type coercion can change the signature. Finalize the payload before signing.

4. Canonicalize the object with JCS, sign the UTF-8 bytes with SHA256withRSA (RSA PKCS#1 v1.5), and put the standard Base64 result in `City-Sign`. Use the same timestamp and nonce in the headers and signed object. [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785)

**Canonical signing input for QR verification**

```json
{"body":{"qrCode":"SCAN_VALUE"},"method":"POST","nonce":"demo-001","path":"/platform/cashier/qr/verify","timestamp":"1796100000000"}
```

**Canonical signing input for a status query**

```json
{"method":"GET","nonce":"demo-002","params":{"paymentRef":"POS-DEMO-0001","tenderCode":"City Rewards X"},"path":"/platform/cashier/check/order/status","timestamp":"1796100000000"}
```

These are signing inputs. Send only the QR object as the POST body, or the query fields in the GET URL. Replace the illustrative nonce and timestamp before sending. When a successful Cashier response includes `sign`, verify it using the platform public key over the JCS object containing the response `data` and the original request `nonce`. The response signature covers those two fields.

Next: [Checkout Flow](/pos/checkout.md)
