简体中文 | [English](README_en.md)

# 原生监听混用盲区靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

点击“登录”后，请求带一个 `sig`：

```
GET /verify?username=alice&sig=2a95f315c230e77d
```

目标：找到 `sig` 的真正来源。

# 二、分析过程

## 2.1 Hook 给了一个“看起来对”的答案

`#loginBtn` 上确实有属性：

```
cc11001100-jquery-click-event-function="cc11001100__click__1"
```

但把 `cc11001100__click__1` 贴到控制台跟进去，只有一句提示：

```js
$('#loginBtn').on('click', function () {
    $('#nativeStatus').text('正在校验登录信息…');
});
```

这里没有加密。**Hook 只覆盖 jQuery 的绑定，遇到原生监听就会把你引到错误方向。**

## 2.2 找原生监听

三种办法任选：

1. DevTools → Elements → 选中按钮 → 右侧 `Event Listeners` 面板，展开 `click` 看 `listener`；
2. 控制台里临时包一层 `EventTarget.prototype.addEventListener`，刷新后看谁注册了 click；
3. 在 XHR 断点上看调用栈，栈顶就是原生回调。

还原出的代码：

```js
document.querySelector('#loginBtn').addEventListener('click', function () {
    var username = document.querySelector('#username').value;
    var password = document.querySelector('#password').value;
    var sig = CryptoJS.SHA256(username + ':' + password + '|' + 'native-salt').toString().substring(0, 16);
    // ...ajax
});
```

# 三、答案速查

```
sig = sha256(username + ":" + password + "|native-salt").slice(0, 16)
```

验算：

```js
CryptoJS.SHA256('alice:goat2024|native-salt').toString().substring(0, 16)
// => "2a95f315c230e77d"
```

# 四、训练点

1. Hook 标记≠加密入口，跟进去确认它是否真的碰了请求参数；
2. jQuery 与原生混用的老项目，必须同时检查 `addEventListener`；
3. 一个元素上“只有一个 jQuery 属性但行为不止一个回调”时，要警惕原生监听。
