简体中文 | [English](README_en.md)

# 全局 Ajax 数据签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

登录请求的 body 里凭空多了一个 `sign`：

```
POST /verify
username=alice&password=goat2024&sign=4e8dca21e21e65eb
```

目标：找出 `sign` 在哪里被追加、怎么计算。

# 二、分析过程

## 2.1 Hook 指的方向是假的

`#loginBtn` 上确实有 `cc11001100-jquery-click-event-function`，但跟进回调里只有：

```js
$('#loginBtn').on('click', function () {
    $('#globalStatus').text('正在登录：' + username);
    $.ajax({ url: 'verify', type: 'POST', data: 'username=' + username + '&password=' + password });
});
```

没有任何加密代码——签名发生在请求真正发出之前的全局预处理器里。

## 2.2 换思路：从请求往上翻

在 DevTools 里对 `XMLHttpRequest` 或 fetch 打请求断点，等请求发出时看调用栈，会落到：

```js
$.ajaxPrefilter(function (options, originalOptions) {
    var data = options.data || '';
    var withSalt = data + '&global-ajax-salt';
    var sign = CryptoJS.MD5(withSalt).toString().substring(0, 16);
    options.data = data + '&sign=' + sign;
});
```

`$.ajaxPrefilter` 是 jQuery 的全局请求预处理器，对所有 `$.ajax` 生效。Hook 0.4 没有包装它，所以 DOM 上不会留下任何提示。

也可以在 Sources 全局搜索 `ajaxPrefilter` / `sign=` 直接命中。

# 三、答案速查

```
sign = md5(原始data + "&global-ajax-salt").slice(0, 16)
```

验算：

```js
CryptoJS.MD5('username=alice&password=goat2024&global-ajax-salt').toString().substring(0, 16)
// => "4e8dca21e21e65eb"
```

# 四、训练点

1. 业务回调里没有加密，不代表没有加密——全局拦截层是常见藏身处；
2. `$.ajaxSetup` / `$.ajaxPrefilter` / 全局 `ajaxSend` 是三类常见全局点，Hook 只覆盖了第一种；
3. “请求体多一个参数”优先去 XHR/fetch 断点看栈，而不是死磕按钮事件。
