简体中文 | English

# Context Menu Signature Challenge Writeup

## 1. Objective

A **right click** on a file sends:

```
GET /verify?fileId=R-2048&ctx=7a546aefb111bd1b
```

A left click only highlights. Goal: recover `ctx` and explain why left click sends nothing.

## 2. Walkthrough

### 2.1 The left click is a decoy

The container `#fileList` has a delegated `click` that only applies selection styling. Left-clicking adds nothing to the Network panel.

### 2.2 The right click is the entry

With jQuery Hook enabled, inspect a file row:

```
cc11001100-jquery-contextmenu-event-function="cc11001100__contextmenu__1"
```

The handler calls `event.preventDefault()`, so the native context menu never appears — "right click did nothing" may simply mean the menu was suppressed.

```js
$('.file-item').on('contextmenu', function (event) {
    event.preventDefault();
    var ctx = CryptoJS.SHA256(fileId + '|' + 'ctx-salt').toString().substring(0, 16);
});
```

## 3. Answer

```
ctx = sha256(fileId + "|ctx-salt").slice(0, 16)
```

For `R-2048`: `7a546aefb111bd1b`.

## 4. What this teaches

* Do not only look at click / keydown; `contextmenu`, `mouseenter`, `paste` can all be entries.
* `preventDefault()` changes the observable behaviour — do not use "no menu appeared" as "no event fired".
* When a delegated click and a per-element contextmenu coexist, determine which one touches the signature.
