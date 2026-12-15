简体中文 | [English](README_en.md)

# 委托事件签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、启动靶场](#二、启动靶场)
* [三、分析过程](#三、分析过程)
* [四、答案速查](#四、答案速查)

# 一、靶场目标

打开页面是一个"待处理记录"列表，每行都有一个"校验"按钮：

点击任意一行的"校验"按钮，在 Network 面板里会看到发出的请求多了一个 `token` 参数：

```
GET /verify?code=C3072&token=59e1ebe006c1c0a1b824
```

目标：找出 `token` 参数的生成逻辑。

# 二、启动靶场

在线地址：

```
https://jsrei.github.io/jQuery-hook-goat/delegated-event/delegated-event.html
```

本地启动参见根目录 README。

# 三、分析过程

## 3.1 先看按钮本身

按老习惯，选中"校验"按钮，在 Elements 面板里查看它身上的事件：

这里看不到任何相关代码——因为**按钮上根本没有绑定任何事件**。

页面里有四行记录，如果每个按钮都单独绑一次事件，代码会很啰嗦，真实项目里这种列表几乎都是用**事件委托**：

- 事件其实绑在父容器 `#itemList` 上；
- 点击按钮时事件冒泡到容器，容器再用选择器判断是哪个子元素被点击了。

## 3.2 检查父容器

用 jQuery Hook 刷新页面后，检查父容器 `#itemList`：

可以看到容器上多了一个属性：

```
cc11001100-jquery-click-event-function="cc11001100__click__1"
```

这就是委托事件的标记。在 Console 里粘贴 `cc11001100__click__1` 回车，单击内存地址跟进去：

## 3.3 分析加密逻辑

去掉混淆后代码如下：

```js
$(document).ready(function () {
    $('#itemList').delegate('.item-btn', 'click', function () {
        var $btn = $(this);
        var code = $btn.attr('data-code');
        var token = buildToken(code);
        // ...发出请求
    });
});

function buildToken(code) {
    return CryptoJS.HmacSHA256(code, 'jq-goat-delegate-key').toString().substring(0, 20);
}
```

结论：`token = HmacSHA256(记录编号, 'jq-goat-delegate-key')` 的十六进制前 20 位。

## 3.4 这个靶场想训练什么

1. 事件不一定绑在你要点的元素上——**先往上找父容器**；
2. `delegate()` 本质上就是 `on(selector, ...)` 的糖，绑定位置永远在"被委托的容器"上；
3. Hook 的属性名里 `click` 是事件类型，说明这个容器负责的是 click 的委托分发。

# 四、答案速查

| 记录编号 | token（前 20 位） |
| --- | --- |
| C3072 | `59e1ebe006c1c0a1b824` |
| C4059 | 用同样的算法自行计算 |

验算：

```js
CryptoJS.HmacSHA256('C3072', 'jq-goat-delegate-key').toString().substring(0, 20)
// => "59e1ebe006c1c0a1b824"
```
