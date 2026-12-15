简体中文 | [English](README_en.md)

# 右键菜单签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

对文件点**右键**才会发请求：

```
GET /verify?fileId=R-2048&ctx=7a546aefb111bd1b
```

左键点击只做高亮。目标：还原 `ctx` 并解释为什么左键没有请求。

# 二、分析过程

## 2.1 左键是干扰

容器 `#fileList` 上有一个委托的 `click`，只负责选中样式。直接点左键，Network 面板什么都不会新增。

## 2.2 右键才是入口

用 jQuery Hook 刷新后检查文件行：

```
cc11001100-jquery-contextmenu-event-function="cc11001100__contextmenu__1"
```

注意：页面对 `contextmenu` 调用了 `event.preventDefault()`，所以浏览器右键菜单不会弹出来。**“右键没反应”可能只是系统菜单被拦了**，事件其实已经触发。

```js
$('.file-item').on('contextmenu', function (event) {
    event.preventDefault();
    var ctx = CryptoJS.SHA256(fileId + '|' + 'ctx-salt').toString().substring(0, 16);
    // ...ajax
});
```

# 三、答案速查

```
ctx = sha256(fileId + "|ctx-salt").slice(0, 16)
```

验算：

```js
CryptoJS.SHA256('R-2048|ctx-salt').toString().substring(0, 16)
// => "7a546aefb111bd1b"
```

# 四、训练点

1. 触发点集合里别只盯着 click / keydown，`contextmenu`、`mouseenter`、`paste` 都可能是入口；
2. `preventDefault()` 会改变交互表现，不要用“系统菜单没弹”判断“事件没触发”；
3. 容器委托 click 与元素自身 contextmenu 并存时，要分清哪个碰了签名。
