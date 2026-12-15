简体中文 | [English](README_en.md)

# Delegated Event Signature Challenge Writeup

## 1. Objective

The page is a "pending records" list. Each row has a "verify" button. Clicking it sends:

```
GET /verify?code=C3072&token=59e1ebe006c1c0a1b824
```

Goal: find how `token` is generated.

## 2. Walkthrough

### 2.1 The button itself has no handler

Inspecting the button shows no jQuery event attributes. That is expected: a list of rows is almost always handled by **event delegation** — the handler is bound on the parent container `#itemList`, and clicks bubble up.

### 2.2 Inspect the container

After enabling jQuery Hook, inspect `#itemList`:

```
cc11001100-jquery-click-event-function="cc11001100__click__1"
```

Paste `cc11001100__click__1` in the console and jump to the source:

```js
$('#itemList').delegate('.item-btn', 'click', function () {
    var code = $(this).attr('data-code');
    var token = buildToken(code);
    // ...ajax with code + token
});

function buildToken(code) {
    return CryptoJS.HmacSHA256(code, 'jq-goat-delegate-key').toString().substring(0, 20);
}
```

## 3. Answer

```
token = HmacSHA256(code, 'jq-goat-delegate-key').slice(0, 20)
```

For `C3072` => `59e1ebe006c1c0a1b824`.

## 4. What this teaches

* The handler is not necessarily on the element you click; check ancestors.
* `delegate()` is sugar for `on(selector, ...)`; the attribute lands on the container, never on the child.
