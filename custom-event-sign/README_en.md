简体中文 | English

# Custom Event Challenge Writeup

## 1. Objective

Clicking "submit" sends a request with `sig`:

```
GET /verify?serial=SN-42&sig=80096fc3b9554a4c
```

Goal: recover `sig` and explain why the signing code is not in the button handler.

## 2. Walkthrough

### 2.1 The button handler only forwards

`#submitBtn` carries `cc11001100-jquery-click-event-function`, but following it shows only validation and dispatch:

```js
$('#submitBtn').on('click', function () {
    $(this).trigger('app:submit', [{serial: serial}]);
});
```

No hash here. `sig` lives in a `$(document)` listener:

```js
$(document).on('app:submit', function (event, payload) {
    var sig = CryptoJS.MD5(payload.serial + '|' + 'appsubmit-salt').toString().substring(0, 16);
});
```

### 2.2 Why the attribute panel shows nothing

Checking `html` / `body` attributes finds **nothing**, because:

* `$(document)` resolves to a Document node (nodeType 9), not an element;
* jQuery's `attr` setter silently skips non-element nodes;
* the hook still computes a global variable, but `domObject.attr(...)` never lands.

Also, the event name `app:submit` passes through the hook's `safeSymbol()`, which keeps only
alphanumerics — the colon is **dropped**, not replaced, so the global is `cc11001100__appsubmit__1`.

Fallback leads: search the console for `cc11001100__appsubmit`, set an XHR breakpoint, or grep for `trigger('app:submit'`.

## 3. Answer

```
sig = md5(serial + "|appsubmit-salt").slice(0, 16)
```

For `SN-42`: `80096fc3b9554a4c`.

## 4. The document-level blind spot

A rule worth remembering: **delegating to `document` / `window` means no attribute can be written**.

* `$(document)` and `$(window)` are not element nodes, so `attr` fails silently.

Fall back to the global variable name (`cc11001100__<event>__<n>`) or breakpoints. `tools/probe-hook.mjs`
pins this behaviour, so an upstream fix will fail the probe first.
