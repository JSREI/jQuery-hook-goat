简体中文 | English

# JSON Body Signature Challenge Writeup

## 1. Objective

The order request carries a JSON body:

```json
{"user":"alice","qty":3,"sign":"8899d6bbf1bf4808"}
```

Goal: recover the exact relationship between `sign` and the JSON string.

## 2. Walkthrough

### 2.1 Look at the request shape

`Content-Type: application/json`, body is serialized JSON. Unlike a query string there is no natural `a=1&b=2` order — **field order is decided by `JSON.stringify`**.

### 2.2 Locate the signing function

`#orderBtn` carries `cc11001100-jquery-click-event-function`:

```js
var payload = { user: user, qty: qty };
var sign = CryptoJS.SHA256(JSON.stringify(payload) + '|' + 'json-salt').toString().substring(0, 16);
payload.sign = sign;
$.ajax({ contentType: 'application/json', data: JSON.stringify(payload) });
```

Two easy traps: the input is the stringified payload **before** `sign` is added, and `qty` is a `Number`, so `"3"` and `3` stringify differently.

### 2.3 Do not hand-build the string

```js
'{"user":"alice","qty":3}'    // hand-written, easy to diverge from stringify
```

Instead build the same object in the same order and call `JSON.stringify` before hashing.

## 3. Answer

```
payload = { user, qty }                              // order: user, qty
sign    = sha256(JSON.stringify(payload) + "|json-salt").slice(0, 16)
```

For `alice` / `3`: `8899d6bbf1bf4808`.

## 4. What this teaches

* JSON-body signatures depend on serialization details: order, types, whitespace.
* Check what is signed: the raw object, the stringified string, or a salted string.
* In automation, asserting the `sign` field via `bodyContains` is more stable than matching the whole body.
