简体中文 | English

# Batch Selection Signature Challenge Writeup

## 1. Objective

Selecting rows and pressing "sum" sends:

```
GET /verify?rows=SKU-1|5;SKU-3|99&sum=e9d6d177ac6aeaf5
```

Goal: recover how the `rows` aggregate string is built and how `sum` is computed.

## 2. Walkthrough

### 2.1 The entry is ordinary; the data flow is the challenge

`#sumBtn` carries `cc11001100-jquery-click-event-function`:

```js
$('#sumBtn').on('click', function () {
    var result = buildSum($('.sku-check:checked'));
});

function buildSum($checks) {
    var parts = [];
    $checks.each(function () {
        parts.push($(this).attr('data-sku') + '|' + $(this).attr('data-qty'));
    });
    var raw = parts.join(';');
    return { raw: raw, sum: CryptoJS.MD5(raw + '|' + 'each-salt').toString().substring(0, 16) };
}
```

The hook locates the callback; the real work is reading its data flow: which rows, in what order, joined how.

### 2.2 Order comes from the DOM, not clicks

`$('.sku-check:checked')` returns elements in document order, so selecting SKU-3 before SKU-1 still puts SKU-1 first in the aggregate string.

## 3. Answer

```
rows = rows joined as "sku|qty" with ";" in DOM order
sum  = md5(rows + "|each-salt").slice(0, 16)
```

For SKU-1 / SKU-3: `e9d6d177ac6aeaf5`.

## 4. What this teaches

* The hook finds the callback; the data flow is still yours to step through.
* With `:checked` / `each`, confirm ordering and filtering rules.
* Aggregate signatures can recover several fields at once.
