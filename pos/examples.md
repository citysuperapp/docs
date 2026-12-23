# Payment Examples

## Worked example for a split-tender sale

In this example, the POS previews a 10,000 MMK basket with no discount, then takes 8,000 via City Rewards X and 2,000 via CityCash. The example assumes a verified City QR and uses synthetic data. Replace the merchant, device, card and product fields with provisioned TST or UAT values.

`POST /platform/cashier/promotion`

```json
{
  "cardNumber": "TEST_CARD_NUMBER",
  "requestValue": {
    "requestNumber": "REQ-DEMO-0001", "paymentRef": "POS-DEMO-0001", "merchantCode": "TEST_MERCHANT",
    "businessDate": "20261201", "staffID": "TEST_STAFF", "staffName": "Test Cashier",
    "brandName": "Demo Store", "shopName": "Demo Shop", "shopArea": "Demo Area",
    "terminalID": "01", "terminalName": "POS 01", "terminalGroup": "TEST",
    "terminalLocation": "Front counter", "terminalRegion": "Demo Region", "paymentType": "Cash",
    "paymentChannel": "Cash", "isMultiplePayment": true, "ref1": "",
    "ref2": ""
  },
  "posDevice": {
    "doType": "Online", "merchantCode": "TEST_MERCHANT",
    "tranCreateTime": "2026-12-01 10:00:00", "manufacturer": "Test",
    "model": "Test POS", "os": "Test OS",
    "deviceSN": "TEST-DEVICE-01", "deviceName": "POS 01",
    "data1": "-", "data2": "-",
    "data3": "-"
  },
  "orderValue": {
    "orderNumber": "SLIP-DEMO-0001",
    "orderItems": [{
      "itemListCode": "SLIP-DEMO-0001/1", "itemCode": "TEST-SKU",
      "itemType": "TEST_TYPE", "itemServiceType": "N",
      "itemTitle": "Demo item", "unitPrice": 10000,
      "unit": 1, "unitDiscountExt": 0,
      "unitDiscountInt": 0, "unitName": "PC",
      "totalPrice": 10000, "totalPriceDiscountExt": 0,
      "totalPriceDiscountInt": 0, "totalPriceDiscount": 0,
      "totalPriceAfterDiscount": 10000, "isAllowDiscount": true,
      "isAddServiceCharge": false, "isServiceChargeUsePriceAfterDiscount": false,
      "serviceChargeAmount": 0, "totalAmount": 10000,
      "isModified": false, "promotionItemTypeStatus": "None",
      "promotionCodeRef": "", "taxRate": 0,
      "taxAmount": 0, "totalPriceAfterTax": 10000,
      "serialNumber": ""
    }],
    "paymentValues": [{
      "totalBeforeBillDiscount": 10000, "totalBillDiscount": 0,
      "totalAmount": 10000, "tenders": []
    }],
    "promotionStatus": "check", "totalBeforeBillDiscount": 10000,
    "totalBillDiscount": 0, "totalAmount": 10000,
    "serviceChargeRate": 0, "serviceChargeAmount": 0,
    "isTotalAmountIncludeVAT": true, "vatRate": 0,
    "vatAmount": 0, "totalBillDiscountExtResult": 0,
    "totalBillDiscountIntResult": 0, "totalBillAmountResult": 10000
  }
}
```

If the preview confirms the example total, build the following bill-pay body and copy the entire requestValue object from the preview into it. Use the actual voucher list when one applies.

`POST /platform/cashier/bill/pay body before copying requestValue`

```json
{
  "cardNumber": "TEST_CARD_NUMBER",
  "brandName": "Demo Store",
  "paymentRef": "POS-DEMO-0001",
  "notifyUrl": "https://pos.example.com/payment-notify",
  "qrType": "city",
  "vouchers": [],
  "tenders": [
    {"tenderCode": "City Rewards X", "totalAmount": 8000,
     "tenderPaymentRef1": "", "tenderPaymentRef2": ""},
    {"tenderCode": "CITYCASH", "totalAmount": 2000,
     "tenderPaymentRef1": "", "tenderPaymentRef2": ""}
  ]
}
```

While the app tender is pending, query the following URL. In the JCS signing input, tenderCode is the decoded string City Rewards X. After the app tender settles, check the full sale with an unfiltered query.

**Status query for the app tender**

```text
GET /platform/cashier/check/order/status?paymentRef=POS-DEMO-0001&tenderCode=City%20Rewards%20X
```

For promotion submission, start from the preview body. Replace the basket totals and lines with the final values, add top-level totalAmount, qrType and vouchers, and put the two settled tenders in orderValue.paymentValues[0].tenders. In this example, totalAmount is 10000, qrType is city, and vouchers is an empty array.

The shared Apifox `Tender` enum currently lists CITYPOINT, KS and CITYCASH. The backend also matches City Rewards X as an online tender in the final submission.

Next: [Operations & UAT](/pos/uat.md)
