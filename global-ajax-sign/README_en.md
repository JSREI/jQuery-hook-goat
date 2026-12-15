简体中文 | English

# Global Ajax Data Signature Challenge Writeup

## 1. Objective

The login body gains an unexpected `sign`:

```
POST /verify
username=alice&password=goat2024&sign=4e8dca21e21e65eb
```

Goal: find where `sign` is appended and how it is computed.

## 2. Walkthrough

### 2.1 The hook points the wrong way

`#loginBtn` does carry `cc11001100-jquery-click-event-function`, but following it shows only a status line and a plain `$.ajax` call — no crypto.

### 2.2 Follow the request instead

Set an XHR / fetch breakpoint and follow the call stack when the request fires. It lands in:

```js
$.ajaxPrefilter(function (options, originalOptions) {
    var data = options.data || '';
    var withSalt = data + '&global-ajax-salt';
    var sign = CryptoJS.MD5(withSalt).toString().substring(0, 16);
    options.data = data + '&sign=' + sign;
});
```

`$.ajaxPrefilter` is jQuery's global request preprocessor. Hook 0.4 does not wrap it, so no DOM attribute appears. Searching sources for `ajaxPrefilter` / `sign=` also finds it.

## 3. Answer

```
sign = md5(originalData + "&global-ajax-salt").slice(0, 16)
```

For `username=alice&password=goat2024`: `4e8dca21e21e65eb`.

## 4. What this teaches

* No crypto in the business callback does not mean no crypto — the global interception layer is a common hiding place.
* `$.ajaxSetup`, `$.ajaxPrefilter` and a global `ajaxSend` are the three usual global points; Hook 0.4 only covers the first.
* For "an extra parameter in the request", go to an XHR/fetch breakpoint instead of hammering the button events.
