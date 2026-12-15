简体中文 | English

# Hover Preview Challenge Writeup

## 1. Objective

Hovering a product card requests a preview:

```
GET /verify?sku=SKU-9&pv=f2d9339bb2a62f
```

No click is needed. Goal: recover `pv` and explain how to trigger it.

## 2. Walkthrough

### 2.1 No button, no click

With the Network panel open, move the mouse onto the first card — a request appears immediately.

With jQuery Hook enabled, inspect the card:

```
cc11001100-jquery-mouseenter-event-function="cc11001100__mouseenter__1"
```

### 2.2 Recover the algorithm

```js
$('.product-card').on('mouseenter', function () {
    var sku = $(this).attr('data-sku');
    var pv = CryptoJS.MD5(sku + '|' + 'hover-salt').toString().substring(0, 14);
});
```

jQuery internally normalizes `mouseenter` onto the `mouseover` event path, but the hook records the event name you wrote, so the attribute stays `mouseenter`.

## 3. Answer

```
pv = md5(sku + "|hover-salt").slice(0, 14)
```

For `SKU-9`: `f2d9339bb2a62f`.

## 4. What this teaches

* The trigger may have nothing to do with clicking: think `mouseenter`, `mouseover`, `scroll`, `paste`.
* To debug it, actually move the pointer in and let it settle; from a script, dispatch a `MouseEvent`.
* Automation uses the `hover` action and must finish moving before the request fires.
