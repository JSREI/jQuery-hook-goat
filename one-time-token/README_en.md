简体中文 | English

# One-time Token Challenge Writeup

## 1. Objective

First click on "claim coupon" sends:

```
GET /verify?account=alice&ott=c3022d01e24859
```

Goal: recover `ott` and explain why a second click sends nothing.

## 2. Walkthrough

### 2.1 No attribute on the button

After enabling jQuery Hook, `#claimBtn` has no `cc11001100-jquery-click-event-function`. The hook did not fail — it simply does not wrap `.one()`, only `on` and the shorthand methods.

### 2.2 Break on the request

Set an XHR breakpoint and click once. The stack lands in:

```js
$('#claimBtn').one('click', function () {
    var account = $('#account').val() || 'alice';
    claimCount += 1;
    var ott = CryptoJS.MD5(account + '|' + claimCount + '|' + 'one-salt').toString().substring(0, 14);
    $('#claimBtn').off('click');    // unbind after claiming
});
```

Two things happen together: `one` auto-unbinds after the first run, and the callback also explicitly calls `off('click')`.

## 3. Answer

```
ott = md5(account + "|" + claimCount + "|one-salt").slice(0, 14)
```

For the first claim (count = 1): `c3022d01e24859`.

## 4. What this teaches

* `.one()` / `.off()` are blind spots of Hook 0.4; switch to XHR breakpoints when attributes are absent.
* "Works once, then nothing" usually means one-time binding or an explicit unbind.
* One-time tokens often hash a counter / sequence, so trace where the value comes from.
