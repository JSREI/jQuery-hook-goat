简体中文 | [English](README_en.md)

# 拖拽排序签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

按住工单卡片开始拖拽时会发出一次上报：

```
GET /verify?id=drag-7&y=193&dragTok=30350bd54f4c94752aaa
```

目标：还原 `dragTok` 的生成逻辑，并说明纵坐标是怎么参与计算的。

# 二、分析过程

## 2.1 触发点是 mousedown，不是 click

用 jQuery Hook 刷新后：

* 卡片本身：`cc11001100-jquery-mousedown-event-function`；
* 父容器 `#dragList`：`cc11001100-jquery-click-event-function`。

容器上的 click 是委托绑定，只负责“选中”样式，是干扰项。真正的上报来自卡片上的 `mousedown`。

## 2.2 跟随 mousedown 回调

把卡片上的属性值贴到控制台，跟进去：

```js
$('.drag-item').on('mousedown', function (event) {
    var id = $(this).attr('data-id');
    var pageY = event.pageY || 0;
    var dragTok = buildDragToken(id, pageY);
    // ...ajax
});

function buildDragToken(id, pageY) {
    return CryptoJS.HmacSHA256(id + '|' + pageY, 'drag-salt')
        .toString()
        .substring(0, 20);
}
```

关键在 `event.pageY`：它随点击位置变化，静态读代码猜不出具体值，必须在回调里实测。

# 三、答案速查

```
dragTok = HmacSHA256(cardId + "|" + event.pageY, "drag-salt").slice(0, 20)
```

所以同一个卡片在不同位置按下，`dragTok` 会不同；`y` 参数本身就是计算输入，可以直接用它复算。

# 四、训练点

1. 拖拽类交互的入口通常是 `mousedown` / `mousemove` / `mouseup`，而不是 click；
2. 把事件对象里的值（坐标、按键、时间戳）当输入是常见的防重放手段；
3. 容器上的委托 click 不一定是目标，先确认请求到底由哪个回调发出。
