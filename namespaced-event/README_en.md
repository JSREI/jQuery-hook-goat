简体中文 | [English](README_en.md)

# Namespaced Event Signature Challenge Writeup

## 1. Objective

The page is a draft editor with an account input and a "temporary save" button. Clicking it sends an `account` parameter plus a `sign` parameter. The goal is to reproduce the `sign` algorithm — and to explain why the button carries **two** click-related hook attributes.

## 2. Launch

```
https://jsrei.github.io/jQuery-hook-goat/namespaced-event/namespaced-event.html
```

## 3. Walkthrough

### 3.1 Inspect the button with jQuery Hook

After enabling jQuery Hook and refreshing, inspect `#saveBtn`:

```
cc11001100-jquery-click_dot_goat-event-function="cc11001100__click_dot_goat__1"
cc11001100-jquery-click-event-function="cc11001100__click__1"
```

The hook escapes `.` to `_dot_`, so `click.goat` becomes `click_dot_goat`. Two attributes mean the element has two click handlers: one plain `click`, one namespaced `click.goat`.

### 3.2 Follow the callback

Paste `cc11001100__click_dot_goat__1` into the console and click the memory address to jump to the source:

```js
$('#saveBtn').on('click.goat', function (event) {
    var account = $('#account').val() || 'guest';
    var sign = signAccount(account, event.namespace || 'goat');
    // ...ajax with account + sign
});

function signAccount(account, namespace) {
    var raw = account + ':' + namespace + ':' + 'ns-secret';
    return CryptoJS.MD5(raw).toString().substring(0, 16);
}
```

So:

```
sign = MD5(account + ':' + event.namespace + ':' + 'ns-secret').slice(0, 16)
```

## 4. Answer

For `account = alice`:

```
MD5('alice:goat:ns-secret') = b73523c747c144bbab6b9d665ad8e81c
sign = b73523c747c144bb
```

## 5. What this teaches

* jQuery namespaces are part of the hook's attribute name — a good clue that there is more than one handler on the element.
* Two handlers on one element is normal; always check every attribute, not just the first one.
* `event.namespace` is readable in the handler, so encryption salts can depend on the binding namespace.
