简体中文 | [English](README_en.md)

# JSON 请求体签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

下单请求是 JSON body：

```json
{"user":"alice","qty":3,"sign":"8899d6bbf1bf4808"}
```

目标：还原 `sign` 与 JSON 字符串之间的精确关系。

# 二、分析过程

## 2.1 先看请求形态

请求头 `Content-Type: application/json`，body 是序列化后的 JSON。与查询串不同，这里没有 `a=1&b=2` 的天然顺序，**字段顺序由 `JSON.stringify` 决定**。

## 2.2 定位到签名函数

`#orderBtn` 上有 `cc11001100-jquery-click-event-function`，跟进：

```js
var payload = { user: user, qty: qty };
var sign = CryptoJS.SHA256(JSON.stringify(payload) + '|' + 'json-salt').toString().substring(0, 16);
payload.sign = sign;
$.ajax({ contentType: 'application/json', data: JSON.stringify(payload) });
```

两个容易踩的点：

1. 签名的输入是 `JSON.stringify(payload)` **在追加 sign 之前**的字符串；
2. `qty` 用的是 `Number()`，`"3"` 和 `3` 序列化结果不同。

## 2.3 复现时不要手拼

错误做法：

```js
'{"user":"alice","qty":3}'    // 手写字符串，容易和 stringify 的细节不一致
```

正确做法是**先用同样的对象、同样的顺序调用 `JSON.stringify`**，再拼盐和哈希。

# 三、答案速查

```
payload = { user, qty }                              // 顺序：user, qty
sign    = sha256(JSON.stringify(payload) + "|json-salt").slice(0, 16)
```

验算：

```js
CryptoJS.SHA256(JSON.stringify({user:'alice',qty:3}) + '|json-salt').toString().substring(0, 16)
// => "8899d6bbf1bf4808"
```

# 四、训练点

1. JSON body 的签名依赖序列化细节，字段顺序、类型、空格都会影响结果；
2. 先看清楚“对什么签名”：原始对象、序列化字符串、还是序列化后再拼盐；
3. 自动化验收里用 `bodyContains` 断言 sign 字段，比匹配整段 body 更稳。
