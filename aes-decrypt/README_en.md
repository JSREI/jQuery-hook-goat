简体中文 | [English](README_en.md)

# Response Decryption Challenge Writeup

## 1. Objective

Clicking "load report" renders three rows. The page contains a Base64-looking ciphertext but no plaintext — the data is decrypted client-side at runtime.

Goals: find the decrypt function, key and IV; decrypt the payload yourself and state the 2024-10-01 amount.

## 2. Walkthrough

### 2.1 Find the entry

Inspect `#loadBtn`:

```
cc11001100-jquery-click-event-function="cc11001100__click__1"
```

Follow `cc11001100__click__1`:

```js
$('#loadBtn').on('click', function () {
    var payload = decryptPayload(RESPONSE_CIPHERTEXT);
    renderRows(payload.rows);
});

function decryptPayload(ciphertext) {
    var decrypted = CryptoJS.AES.decrypt(ciphertext, AES_KEY, {
        iv: AES_IV,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    });
    return JSON.parse(decrypted.toString(CryptoJS.enc.Utf8));
}
```

### 2.2 Key and IV

```js
var AES_KEY = CryptoJS.enc.Utf8.parse('goat-report-key!');   // 16 bytes => AES-128
var AES_IV  = CryptoJS.enc.Utf8.parse('0123456789abcdef');   // 16 bytes => CBC
```

### 2.3 Reproduce offline

```js
var dec = CryptoJS.AES.decrypt(RESPONSE_CIPHERTEXT, CryptoJS.enc.Utf8.parse('goat-report-key!'), {
    iv: CryptoJS.enc.Utf8.parse('0123456789abcdef'),
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
});
JSON.parse(dec.toString(CryptoJS.enc.Utf8));
```

## 3. Answer

2024-10-01 => amount **12800** (item 广告投放).

Key `goat-report-key!`, IV `0123456789abcdef`, AES-128-CBC + PKCS#7.
