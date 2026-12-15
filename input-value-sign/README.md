简体中文 | [English](README_en.md)

# 输入框实时签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

往“用户名”输入框里打字时，页面会实时发出预检请求：

```
GET /verify?username=alice&fp=9582c46a47554236
```

目标：还原 `fp` 指纹的计算方式，并解释它为什么依赖密码框。

# 二、分析过程

## 2.1 找到 input 事件

用 jQuery Hook 刷新后检查两个输入框：

```
#username -> cc11001100-jquery-input-event-function
#password -> cc11001100-jquery-input-event-function
```

两个框都绑了 `input`，但只有一个会发请求。分别跟进：

* `#password` 的回调只是更新“密码长度”提示；
* `#username` 的回调里才在拼字符串、算哈希。

## 2.2 还原算法

```js
function buildFingerprint(username, password) {
    return CryptoJS.SHA256(username + ':' + password).toString().substring(0, 16);
}
```

在 `#username` 的 `input` 回调里单步，可以看到它读取了 `$('#password').val()`，并把密码拼接进了哈希输入：

```js
var password = $('#password').val() || 'goat2024';
```

这解释了为什么只看用户名算不出正确的 `fp`。

# 三、答案速查

```
fp = sha256(用户名 + ":" + 密码).slice(0, 16)
```

验算：

```js
CryptoJS.SHA256('alice:goat2024').toString().substring(0, 16)
// => "9582c46a47554236"
```

# 四、训练点

1. 事件类型不止 click / keydown，`input` 是实时校验类页面的主入口；
2. 同类型事件在多个元素上都存在时，要靠“哪个真的发了请求”来筛选；
3. 签名输入往往跨字段，务必在回调里看它读了哪些 DOM 值。
