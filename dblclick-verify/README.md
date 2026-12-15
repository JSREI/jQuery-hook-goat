简体中文 | [English](README_en.md)

# 双击二次确认靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

双击“确认删除”才会真正提交：

```
GET /verify?name=alice&conf=2bd806c97f0e00af
```

目标：还原 `conf` 的算法，并解释为什么单击没有请求。

# 二、分析过程

## 2.1 单击为什么没反应

用 jQuery Hook 刷新后检查按钮：

```
cc11001100-jquery-click-event-function="cc11001100__click__1"
cc11001100-jquery-dblclick-event-function="cc11001100__dblclick__1"
```

两个属性说明按钮上绑了两个事件：

* `click` 只切换按钮高亮，不发请求；
* `dblclick` 才是加密与提交入口。

## 2.2 跟进去看算法

```js
$('.del-btn').dblclick(function () {
    var name = $(this).attr('data-name');
    var conf = CryptoJS.SHA256(name).toString().substring(0, 16);
    // ...ajax
});
```

`dblclick()` 是 `on('dblclick', ...)` 的简写，所以 Hook 照样能包装到并留下属性。

# 三、答案速查

```
conf = sha256(name).slice(0, 16)
```

验算：

```js
CryptoJS.SHA256('alice').toString().substring(0, 16)
// => "2bd806c97f0e00af"
```

# 四、训练点

1. 同元素多事件（click + dblclick）时，先看哪个真的触发了请求；
2. 双击、右键、长按等“非默认”交互同样要按事件类型去排查；
3. 简写方法（`.click()`、`.dblclick()`）本质仍是 `on`，Hook 属性名里会写事件类型。
