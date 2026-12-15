简体中文 | English

# Double-click Confirmation Challenge Writeup

## 1. Objective

A double-click on "confirm delete" finally submits:

```
GET /verify?name=alice&conf=2bd806c97f0e00af
```

Goal: recover `conf`, and explain why a single click sends nothing.

## 2. Walkthrough

### 2.1 Why a single click does nothing

With jQuery Hook enabled, inspect the button:

```
cc11001100-jquery-click-event-function="cc11001100__click__1"
cc11001100-jquery-dblclick-event-function="cc11001100__dblclick__1"
```

Two handlers live on the button:

* `click` only toggles highlighting;
* `dblclick` is the signing / submit path.

### 2.2 Read the algorithm

```js
$('.del-btn').dblclick(function () {
    var name = $(this).attr('data-name');
    var conf = CryptoJS.SHA256(name).toString().substring(0, 16);
});
```

`dblclick()` is shorthand for `on('dblclick', ...)`, so the hook still wraps it.

## 3. Answer

```
conf = sha256(name).slice(0, 16)
```

For `alice`: `2bd806c97f0e00af`.

## 4. What this teaches

* When an element carries several event types, see which one actually fires the request.
* Non-default interactions (double-click, context menu, long press) must be checked by event type.
* Shorthand methods are still `on`; the attribute name tells you the event type.
