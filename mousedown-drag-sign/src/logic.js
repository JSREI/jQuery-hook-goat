/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟工单看板的拖拽开始：mousedown 时抓取卡片编号和鼠标纵坐标，生成拖拽令牌。
 *
 * 逆向要点：
 *  - 触发点是 mousedown，不是 click；hook 属性名是
 *    cc11001100-jquery-mousedown-event-function；
 *  - 令牌依赖 event.pageY，单看静态代码是猜不出取值的，必须在回调里观察；
 *  - 容器上还委托绑定了 click 用来选中，是干扰项。
 */

(function () {
    var DRAG_SALT = 'drag-salt';

    /**
     * dragTok = HmacSHA256(卡片编号 + '|' + 鼠标Y, 'drag-salt') 前 20 位
     */
    function buildDragToken(id, pageY) {
        return CryptoJS.HmacSHA256(id + '|' + pageY, DRAG_SALT).toString().substring(0, 20);
    }

    $(document).ready(function () {
        // 干扰项：容器委托的 click 只用于选中样式
        $('#dragList').on('click', '.drag-item', function () {
            $('.drag-item').removeClass('selected');
            $(this).addClass('selected');
        });

        // 真实入口：每张卡片单独的 mousedown
        $('.drag-item').on('mousedown', function (event) {
            var id = $(this).attr('data-id');
            var pageY = event.pageY || 0;
            var dragTok = buildDragToken(id, pageY);
            $('#dragStatus').text('开始拖拽 ' + id + '，dragTok=' + dragTok);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    id: id,
                    y: pageY,
                    dragTok: dragTok
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
