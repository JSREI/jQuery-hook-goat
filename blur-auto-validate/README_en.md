简体中文 | English

# Blur Auto-validation Challenge Writeup

## 1. Objective

Losing focus on the email field sends:

```
GET /verify?email=bob@goat.dev&h=bc1b29dcccc6aa1d
```

There is no button. Goal: recover `h` and explain how to trigger it.

## 2. Walkthrough

### 2.1 Triggering without a button

Type the email, then click elsewhere or press `Tab` to blur the field.

### 2.2 Only one of the two inputs matters

With jQuery Hook enabled:

```
#email -> cc11001100-jquery-blur-event-function
#nick  -> cc11001100-jquery-focus-event-function
```

The nickname field uses `focus` (on gaining focus) merely to lowercase text — a decoy. The email field's `blur` sends the request.

```js
$('#email').on('blur', function () {
    var h = CryptoJS.SHA256(email + '|' + 'blur-salt').toString().substring(0, 16);
});
```

### 2.3 A blur caveat

Hook 0.4 has a blind spot for one handler bound to several events (see the [shared handler challenge](../multi-space-event/README.md)). This challenge binds `blur` alone, so the attribute appears; `on('focus blur', fn)` would hide `blur`.

## 3. Answer

```
h = sha256(email + "|blur-salt").slice(0, 16)
```

For `bob@goat.dev`: `bc1b29dcccc6aa1d`.

## 4. What this teaches

* On pages without buttons, check the inputs' `blur` / `focusout` / `change` first.
* When several controls share an event type, the one that actually fires a request is the entry.
* Automation must trigger blur by pressing Tab or clicking elsewhere; typing alone does not fire it.
