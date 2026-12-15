简体中文 | English

# Change Event Signature Challenge Writeup

## 1. Objective

Changing the "target warehouse" select sends a preview immediately:

```
GET /verify?warehouse=WH-B&qty=24&tok=2d2bf86e67ba
```

Goal: find how `tok` is generated. It depends on more than the warehouse code.

## 2. Walkthrough

### 2.1 The trigger is `change`

Inspect `#warehouse` with jQuery Hook enabled:

```
cc11001100-jquery-change-event-function="cc11001100__change__1"
cc11001100-jquery-mousedown-event-function="cc11001100__mousedown__1"
```

Two attributes, but only one is the encryption entry:

* `change` runs when the value actually changes — this is the real signing path;
* `mousedown` only draws an outline, it is a decoy.

### 2.2 Recover the algorithm

```js
function buildTransferToken(warehouse, qty) {
    return CryptoJS.MD5(warehouse + '|' + qty + '|' + 'transfer-salt')
        .toString()
        .substring(0, 12);
}
```

String literals are encoded as `String.fromCodePoint(...)` after obfuscation, but concatenation order is unchanged.

## 3. Answer

```
tok = md5(warehouse + "|" + qty + "|transfer-salt").slice(0, 12)
```

For `WH-B` / `24`: `2d2bf86e67ba`.

## 4. What this teaches

* The trigger is not always a click; form-control `change` is a common entry.
* When an element carries several event attributes, follow each one and see which touches the request.
* Signatures often mix in a neighboring field (here `qty`) that looks unrelated.
