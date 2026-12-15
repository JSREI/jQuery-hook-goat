简体中文 | English

# Debounced Search Signature Challenge Writeup

## 1. Objective

Serial lookups are typed-triggered with a 300ms debounce:

```
GET /verify?serial=SN-8899&q=f975de46c1e2
```

Goal: recover `q` and explain how the debounce affects debugging.

## 2. Walkthrough

### 2.1 Right event, delayed request

With jQuery Hook enabled:

```
#serial -> cc11001100-jquery-keyup-event-function
```

The callback starts with `clearTimeout` / `setTimeout`:

```js
$('#serial').on('keyup', function () {
    var serial = $(this).val();
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
        var q = CryptoJS.MD5(serial + '|' + 'keyup-salt').toString().substring(0, 12);
        $.ajax({ url: 'verify', data: { serial: serial, q: q } });
    }, 300);
});
```

Stepping only inside the `keyup` breakpoint stops on the timer setup; the real request runs in another macrotask. Break on the `setTimeout` callback instead, or use an XHR breakpoint and read the timer frame. Note `serial` is captured by the closure at call time.

### 2.2 Bursts send one request

Rapid typing cancels earlier timers, so only the last input fires — "many keystrokes, one request" is expected.

## 3. Answer

```
q = md5(serial + "|keyup-salt").slice(0, 12)
```

For `SN-8899`: `f975de46c1e2`.

## 4. What this teaches

* The right event does not put the stack in front of you; debounce/throttle defers logic into timers.
* Breaking at the timer callback beats stepping blindly inside the event handler.
* Automation must wait out the debounce window and can assert "exactly one request".
