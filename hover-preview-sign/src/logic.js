/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟商品悬停预览：mouseenter 时上报预览签名。
 *
 * 逆向要点：
 *  - 触发点是 mouseenter（鼠标进入），没有点击动作；
 *  - jQuery 会把 mouseenter 归一到 mouseover 的事件通路，hook 属性名仍写 mouseenter；
 *  - 自动化或手动调试时，必须真的把鼠标移进去并稍作停留。
 */

(function () {
    var HOVER_SALT = 'hover-salt';

    /**
     * pv = md5(商品编号 + '|' + 固定盐) 前 14 位
     */
    function buildPreviewSign(sku) {
        return CryptoJS.MD5(sku + '|' + HOVER_SALT).toString().substring(0, 14);
    }

    $(document).ready(function () {
        $('.product-card').on('mouseenter', function () {
            var sku = $(this).attr('data-sku');
            var pv = buildPreviewSign(sku);
            $('#hoverStatus').text('预览 ' + sku + '，pv=' + pv);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    sku: sku,
                    pv: pv
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
