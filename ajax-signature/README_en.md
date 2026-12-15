简体中文 | [English](README_en.md)

# Ajax Global Signature Challenge Writeup

## 1. Objective

Select a city and click "query". The request carries a signature header:

```
GET /ajax-signature/api/weather.json?city=beijing
X-Sign: c0300b215e5f1d751bef3636
```

Goal: find how `X-Sign` is produced.

## 2. Walkthrough

The click handler only builds the `city` query and calls `$.ajax` — no signing code in it. The signature is added globally by `$.ajaxSetup`.

jQuery Hook detects `$.ajaxSetup` and stores the **settings object** in a global:

```
jQuery Hook: 检测到ajaxSetup全局拦截器设置请求参数，已经挂载到全局变量：cc11001100__ajaxSetup__1
```

So the signing code is `cc11001100__ajaxSetup__1.beforeSend`:

```js
$.ajaxSetup({
    beforeSend: function (xhr, settings) {
        var index = settings.url.indexOf('?');
        var queryString = index >= 0 ? settings.url.substring(index + 1) : '';
        xhr.setRequestHeader('X-Sign', signQuery(queryString));
    }
});

function signQuery(queryString) {
    return CryptoJS.HmacSHA256(queryString, 'ajax-secret').toString().substring(0, 24);
}
```

## 3. Answer

```
X-Sign = HmacSHA256(query-string of the final URL, 'ajax-secret').slice(0, 24)
```

For `city=beijing` => `c0300b215e5f1d751bef3636`.

## 4. What this teaches

* Signing/token logic can live in global hooks (`$.ajaxSetup`, `$.ajaxPrefilter`) rather than in the click handler.
* For `ajaxSetup` the global variable holds the config object; look inside `beforeSend`.
* The signed input is often the final wire format (query string), not the original data object.
