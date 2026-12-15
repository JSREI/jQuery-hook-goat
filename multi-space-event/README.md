简体中文 | [English](README_en.md)

# 多事件共用盲区靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、Hook 0.4 的真实缺陷](#四、hook-04-的真实缺陷)

# 一、靶场目标

工号框对回车和失焦都会提交：

```
GET /verify?staffId=alice&from=keydown&code=833a534c5696eb
GET /verify?staffId=alice&from=blur&code=833a534c5696eb
```

目标：还原 `code` 的算法，并解释为什么失焦分支在属性面板里看不到。

# 二、分析过程

## 2.1 一个回调，两个事件

业务代码用的是空格分隔写法：

```js
$('#staffId').on('keydown blur', function (event) {
    if (event.type === 'keydown' && event.keyCode !== 13) {
        return;
    }
    var code = CryptoJS.MD5(staffId + '|' + 'multi-salt').toString().substring(0, 14);
});
```

同一个函数对象被同时注册到 `keydown` 和 `blur`。

## 2.2 Hook 只标记了第一个

检查 `#staffId`：

```
cc11001100-jquery-keydown-event-function="cc11001100__keydown__1"
（没有 blur 属性）
```

但实际按 `Tab` 让输入框失焦，请求照样会发，`from=blur`。

所以**“元素上没有属性”不等于“没有逻辑”**。这时候可以：

1. 用 XHR 断点，失焦触发后看调用栈，会落到同一个回调；
2. 全局搜索 `on('keydown` 或事件名常量；
3. 阅读 `keydown/1` 对应的函数源码，注意 `event.type` 分支——同一回调处理了两种事件。

# 三、答案速查

```
code = md5(staffId + "|multi-salt").slice(0, 14)
```

验算：

```js
CryptoJS.MD5('alice|multi-salt').toString().substring(0, 14)
// => "833a534c5696eb"
```

# 四、Hook 0.4 的真实缺陷

这不是本靶场故意造的坑，而是 hook 0.4 代码里的一个真实 bug。`storeToWindow()` 做了两件错事：

```js
// 1) Map 不能用 in 判断成员
if (eventFunc in eventFuncCacheMap) {          // 应为 eventFuncCacheMap.has(eventFunc)
    return eventFuncCacheMap[eventFunc];
}
// 2) 用函数当 Map 的 key 时会被强制转成源码字符串
eventFuncCacheMap[eventFunc] = eventFuncGlobalName;
```

后果：

* `on('keydown blur', sameFn)` 只有第一个事件得到属性；
* 两个**源码文本相同**但不同的回调，会命中同一个缓存项，属性指向错误的全局变量。

`tools/probe-hook.mjs` 把这条行为固化成探针断言，hook 一旦升级修复，探针会自动失败，提醒同步更新本靶场的预期。
