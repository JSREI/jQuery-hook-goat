简体中文 | [English](README_en.md)

# Ajax 全局签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)

# 一、靶场目标

页面是一个天气查询工具。选择城市并点击"查询天气"后，请求会带上一个 `X-Sign` 请求头：

```
GET /ajax-signature/api/weather.json?city=beijing
X-Sign: c0300b215e5f1d751bef3636
```

目标：找出 `X-Sign` 的生成算法。

# 二、分析过程

## 2.1 业务代码里找不到签名

按常规思路去找查询按钮的 click 回调，看完会发现回调只是拼了个 `city` 参数交给 `$.ajax`，**没有任何签名代码**。签名是在别处统一加的。

## 2.2 $.ajaxSetup 全局拦截器

jQuery 提供了一个全局配置入口 `$.ajaxSetup`，经常被用来统一给所有请求加 token/sign/请求头。jQuery Hook 对它有专门处理：检测到调用时会把它挂到一个全局变量上。

刷新页面后看控制台，会看到提示：

```
jQuery Hook: 检测到ajaxSetup全局拦截器设置请求参数，已经挂载到全局变量：cc11001100__ajaxSetup__1
```

注意：挂上去的是**配置对象**，不是函数本身。所以要看签名逻辑，应该看 `cc11001100__ajaxSetup__1.beforeSend`：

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

所以：

```
X-Sign = HmacSHA256(URL 中 ? 之后的查询串, 'ajax-secret') 的前 24 位
```

## 2.3 这个靶场想训练什么

- 签名、加密不一定在业务 click 回调里，`$.ajaxSetup`、`$.ajaxPrefilter` 都可能是入口；
- hook 对 `ajaxSetup` 有专门支持，属性是一个对象，要往下找 `beforeSend`；
- 算签名时的输入往往是"请求最终发出的形态"（比如带 `?city=beijing` 的查询串），而不是原始参数对象。

# 三、答案速查

`city=beijing` 时：

```
HmacSHA256('city=beijing', 'ajax-secret') = c0300b215e5f1d751bef3636... (前 24 位)
```
