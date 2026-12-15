简体中文 | [English](README_en.md)

# 链式触发签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

你点击的是“完成”，但发出的请求却标着 `step=confirm`：

```
GET /verify?ticket=42&step=confirm&chain=abafaf479211845d0c
```

目标：还原 `chain`，并说明请求实际由哪个按钮发起。

# 二、分析过程

## 2.1 两个按钮都有 Hook 标记

```
#finishBtn  -> cc11001100-jquery-click-event-function
#confirmBtn -> cc11001100-jquery-click-event-function
```

`#confirmBtn` 是 `display:none` 的隐藏按钮，但依然被绑定了 click。

## 2.2 顺着第一个回调往下读

```js
$('#finishBtn').on('click', function () {
    $('#confirmBtn').trigger('click');       // 第一段：转发
});

$('#confirmBtn').on('click', function () {   // 第二段：真实签名
    var chain = CryptoJS.SHA256(ticket + '|' + 'trigger-salt').toString().substring(0, 18);
    // ...ajax
});
```

`trigger('click')` 会**同步**调用第二段回调，所以你看不到第二次点击，请求已经发出去了。

另一种定位方式：在 XHR 断点的调用栈里，栈顶会是 `#confirmBtn` 的回调，而不是你点的那个。

# 三、答案速查

```
chain = sha256(ticket + "|trigger-salt").slice(0, 18)
```

验算：

```js
CryptoJS.SHA256('42|trigger-salt').toString().substring(0, 18)
// => "abafaf479211845d0c"
```

# 四、训练点

1. 用户操作的元素 ≠ 发起请求的元素，`.trigger()` / `.click()` 主动触发很常见；
2. 隐藏元素也可能承载核心逻辑，别只看可见 DOM；
3. 顺着 Hook 属性读回调时，要留意它是否“继续调用”了另一个元素的事件。
