简体中文 | [English](README_en.md)

# Object-Form Binding Blind Spot Challenge Writeup

## 1. Objective

An order form submits:

```
GET /verify?pid=ITEM-7788&qty=12&check=970282039F8AAEB5
```

Goal: find how `check` is computed — while jQuery Hook 0.4 **cannot** mark this form.

## 2. Why the hook misses it

This case uses object-form binding:

```js
$('#orderForm').on({
    submit: function (event) { ... }
});
```

The hook's `$.fn.on` wrapper only handles the form `on(eventName, handler)`:

```js
const eventName = arguments[0];
let eventFunction;
for (let x of arguments) {
    if (x instanceof Function) { eventFunction = x; break; }
}
if (eventFunction instanceof Function) {
    setEventFunctionNameToDomObjectAttribute(this, eventName, eventFunction);
}
```

With `on({...})`, the first argument is an object and no function argument exists, so nothing is marked. This is a known blind spot.

## 3. Working around it

* Set an XHR/fetch breakpoint, or inspect the request's Initiator stack — object binding does not change call stacks.
* Global search in Sources for `submit(`, `orderForm`, `check`, etc.
* Or patch the hook yourself: when `arguments[0]` is a plain object, iterate its `eventName -> handler` entries.

The de-obfuscated handler:

```js
$('#orderForm').on({
    submit: function (event) {
        event.preventDefault();
        var pid = $('#pid').val();
        var qty = $('#qty').val();
        var check = buildCheck(pid, qty);
        // ...ajax with pid / qty / check
    }
});

function buildCheck(pid, qty) {
    return CryptoJS.SHA256(pid + ':' + qty).toString().substring(0, 16).toUpperCase();
}
```

## 4. Answer

```
check = SHA256(pid + ':' + qty).slice(0, 16).toUpperCase()
```

For `ITEM-7788` / `12` => `970282039F8AAEB5`.
