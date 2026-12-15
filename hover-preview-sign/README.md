简体中文 | [English](README_en.md)

# 悬停预览签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

鼠标移入商品卡片就请求预览：

```
GET /verify?sku=SKU-9&pv=f2d9339bb2a62f
```

不需要任何点击。目标：还原 `pv`，并说明怎么触发。

# 二、分析过程

## 2.1 没有按钮，也没有点击

打开 Network 面板后，把鼠标从空白处移到第一张卡片上，立刻就能看到请求。

用 jQuery Hook 刷新后检查卡片：

```
cc11001100-jquery-mouseenter-event-function="cc11001100__mouseenter__1"
```

## 2.2 还原算法

```js
$('.product-card').on('mouseenter', function () {
    var sku = $(this).attr('data-sku');
    var pv = CryptoJS.MD5(sku + '|' + 'hover-salt').toString().substring(0, 14);
});
```

注意 jQuery 内部会把 `mouseenter` 归一到 `mouseover` 的事件通路，但 hook 记录的是你写的那个事件名，所以属性名仍然是 `mouseenter`。

# 三、答案速查

```
pv = md5(sku + "|hover-salt").slice(0, 14)
```

验算：

```js
CryptoJS.MD5('SKU-9|hover-salt').toString().substring(0, 14)
// => "f2d9339bb2a62f"
```

# 四、训练点

1. 触发点可能完全与点击无关：`mouseenter`、`mouseover`、`scroll`、`paste` 都可能；
2. 调试这类逻辑要“真的把鼠标移进去并停留”，脚本里可以用 `element.dispatchEvent(new MouseEvent('mouseenter'))`；
3. 自动化验收用 `hover` 动作即可，但必须在请求发出前完成移动。
