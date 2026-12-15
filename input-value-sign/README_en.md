简体中文 | English

# Input Event Signature Challenge Writeup

## 1. Objective

Typing into the username field triggers a live availability check:

```
GET /verify?username=alice&fp=9582c46a47554236
```

Goal: recover how the `fp` fingerprint is computed, and why it depends on the password field.

## 2. Walkthrough

### 2.1 Find the `input` handlers

With jQuery Hook enabled, inspect both inputs:

```
#username -> cc11001100-jquery-input-event-function
#password -> cc11001100-jquery-input-event-function
```

Both carry `input` handlers, but only one sends a request:

* the `#password` callback only updates a "password length" hint;
* the `#username` callback builds the string and hashes it.

### 2.2 Recover the algorithm

```js
function buildFingerprint(username, password) {
    return CryptoJS.SHA256(username + ':' + password).toString().substring(0, 16);
}
```

Stepping through the `#username` callback shows it reads `$('#password').val()` and mixes the password into the hash input — which is why hashing the username alone will not reproduce `fp`.

## 3. Answer

```
fp = sha256(username + ":" + password).slice(0, 16)
```

For `alice` / `goat2024`: `9582c46a47554236`.

## 4. What this teaches

* The trigger is not restricted to click / keydown; `input` drives live-validation pages.
* When the same event type exists on several elements, let the network requests tell you which one matters.
* Signature inputs often span fields — watch which DOM values the callback reads.
