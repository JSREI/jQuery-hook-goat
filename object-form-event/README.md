简体中文 | [English](README_en.md)

# 对象式绑定盲区靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、为什么 hook 看不到](#二、为什么-hook 看不到)
* [三、绕过盲区](#三、绕过盲区)
* [四、答案速查](#四、答案速查)

# 一、靶场目标

页面是创建订单表单，提交后会发出：

```
GET /verify?pid=ITEM-7788&qty=12&check=970282039F8AAEB5
```

目标：找出 `check` 的计算方式。

# 二、为什么 hook 看不到

如果你用 jQuery Hook 去检查 `#orderForm`，会发现**它身上没有任何 hook 属性**。原因是本靶场用了对象式的绑定写法：

```js
$('#orderForm').on({
    submit: function (event) { ... }
});
```

而 jQuery Hook 0.4 的 `$.fn.on` 拦截逻辑只处理"第一个参数是字符串、后面跟函数"的写法：

```js
$.fn.on = function () {
    const eventName = arguments[0];
    let eventFunction;
    for (let x of arguments) {
        if (x instanceof Function) {
            eventFunction = x;
            break;
        }
    }
    if (eventFunction instanceof Function) {
        setEventFunctionNameToDomObjectAttribute(this, eventName, eventFunction);
    }
    return fnOnHolder.apply(this, arguments);
};
```

对象式写法里第一个参数是对象、事件名藏在对象 key 里，`for...of` 也遍历不到函数，所以不会被标记。这是**已知盲区**，不是靶场 bug。

# 三、绕过盲区

既然 hook 这条路断了，就换常规手段：

## 3.1 在请求上打断点

在 DevTools 的 Sources 面板里开启 XHR/fetch Breakpoints，或者直接在 Network 里找到 `verify` 请求，点 `Initiator` 的调用栈。对象式绑定不影响调用栈，照样能一路追到 `submit` 回调所在的匿名函数。

## 3.2 全局搜索

在 Sources 面板 Ctrl+Shift+F 全局搜索关键词，比如：

- `submit(`、`orderForm`；
- `check`、`buildCheck`；
- 页面上不可见但代码里存在的常量。

本靶场的回调去掉混淆后：

```js
$('#orderForm').on({
    submit: function (event) {
        event.preventDefault();
        var pid = $('#pid').val();
        var qty = $('#qty').val();
        var check = buildCheck(pid, qty);
        // ...ajax 带上 pid / qty / check
    }
});

function buildCheck(pid, qty) {
    return CryptoJS.SHA256(pid + ':' + qty).toString().substring(0, 16).toUpperCase();
}
```

## 3.3 给 hook 打补丁（进阶）

如果经常遇到对象式写法，可以自己给 hook 增加对 `on({...})` 的支持：当 `arguments[0]` 是纯对象时，遍历它的每个 `eventName -> handler`，逐个调用 `setEventFunctionNameToDomObjectAttribute`。

# 四、答案速查

`pid = ITEM-7788`、`qty = 12` 时：

```
SHA256('ITEM-7788:12') = 970282039f8aaeb5...
check = 970282039F8AAEB5（前 16 位大写）
```
