简体中文 | English

# Trigger Chain Challenge Writeup

## 1. Objective

You click "finish", but the request says `step=confirm`:

```
GET /verify?ticket=42&step=confirm&chain=abafaf479211845d0c
```

Goal: recover `chain` and identify which button actually sends the request.

## 2. Walkthrough

### 2.1 Both buttons are marked

```
#finishBtn  -> cc11001100-jquery-click-event-function
#confirmBtn -> cc11001100-jquery-click-event-function
```

`#confirmBtn` is hidden with `display:none` but still has a click handler.

### 2.2 Read the first callback through

```js
$('#finishBtn').on('click', function () {
    $('#confirmBtn').trigger('click');       // stage 1: forward
});

$('#confirmBtn').on('click', function () {   // stage 2: the real signing
    var chain = CryptoJS.SHA256(ticket + '|' + 'trigger-salt').toString().substring(0, 18);
});
```

`trigger('click')` invokes stage 2 **synchronously**, so no second click is visible. An XHR breakpoint stack also lands on the `#confirmBtn` handler, not on the element you pressed.

## 3. Answer

```
chain = sha256(ticket + "|trigger-salt").slice(0, 18)
```

For `42`: `abafaf479211845d0c`.

## 4. What this teaches

* The element you interact with is not always the element that sends the request; `.trigger()` / `.click()` forwarding is common.
* Hidden elements can still carry core logic.
* When reading a handler, watch for it invoking another element's event.
