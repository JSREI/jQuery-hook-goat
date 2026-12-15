简体中文 | [English](README_en.md)

# Keyboard Shortcut Login Challenge Writeup

## 1. Objective

A "terminal login" page with **no login button**. Enter `alice` / `goat2024`, press Enter in the password field, and a POST is sent:

```json
{"username": "alice", "digest": "9582c46a47554236c6552682"}
```

Goal: find how `digest` is computed.

## 2. Walkthrough

With jQuery Hook enabled, inspect `#password`:

```
cc11001100-jquery-keydown-event-function="cc11001100__keydown__1"
cc11001100-jquery-focus-event-function="cc11001100__focus__1"
```

The interesting one is `keydown` (the `focus` handler only changes the border color). Follow `cc11001100__keydown__1`:

```js
$('#password').on('keydown', function (event) {
    if (event.keyCode !== 13) return;
    event.preventDefault();
    var username = $('#username').val() || 'alice';
    var password = $('#password').val() || '';
    var digest = CryptoJS.SHA256(username + ':' + password).toString().substring(0, 24);
    // ...POST username + digest
});
```

## 3. Answer

```
digest = SHA256(username + ':' + password).slice(0, 24)
```

For `alice` / `goat2024` => `9582c46a47554236c6552682`.

## 4. What this teaches

* The hook covers `keydown`, `keyup`, `focus`, `change`, etc. — not just clicks.
* A page without buttons is a hint to look at keyboard events.
* When an element has several attributes, use the event type to spot the one you need.
