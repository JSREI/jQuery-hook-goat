简体中文 | English

# Delegated Submit Challenge Writeup

## 1. Objective

Submitting any inbound form sends:

```
GET /verify?warehouse=WH-A&qty=12&sign=61878ad2b7c1f1f1
```

Goal: recover `sign` and explain why the form has no event attribute.

## 2. Walkthrough

### 2.1 The forms are generated at runtime

All three forms are injected inside `$(document).ready` via `$('#formHost').html(html)`, so binding each one individually is impractical — real projects delegate to a container.

### 2.2 The mark lands on the container

```
#formHost        -> cc11001100-jquery-submit-event-function
#formHost form   -> none
```

`on('submit', '.doc-form', fn)` always marks `this`, i.e. `#formHost`:

```js
$('#formHost').on('submit', '.doc-form', function (event) {
    event.preventDefault();
    var $form = $(this);   // the actual form inside a delegated handler
    var sign = CryptoJS.MD5(warehouse + '|' + qty + '|' + 'submit-salt').toString().substring(0, 16);
});
```

## 3. Answer

```
sign = md5(warehouse + "|" + qty + "|submit-salt").slice(0, 16)
```

For WH-A / 12: `61878ad2b7c1f1f1`.

## 4. What this teaches

* `submit` can be delegated too, and it only bubbles on forms.
* Dynamic content plus container delegation is a classic legacy pattern: find the container first.
* In a delegated handler `this` is the matched element; `event.target` may be a deeper child.
