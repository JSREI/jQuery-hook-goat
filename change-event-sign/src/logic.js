/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟仓库调拨页面：仓库下拉框 change 时生成调拨校验码，并发请求预览。
 *
 * 逆向要点：
 *  - 触发点是 change，对应属性名是 cc11001100-jquery-change-event-function；
 *  - 下拉框上还有 mousedown 干扰事件，只有 change 的回调才碰加密；
 *  - 校验码混入了数量，所以在 hook 回调里要能看到它怎么读取 qty。
 */

(function () {
    var TRANSFER_SALT = 'transfer-salt';

    /**
     * tok = md5(仓库编号 + '|' + 数量 + '|' + 固定盐) 前 12 位
     */
    function buildTransferToken(warehouse, qty) {
        return CryptoJS.MD5(warehouse + '|' + qty + '|' + TRANSFER_SALT)
            .toString()
            .substring(0, 12);
    }

    $(document).ready(function () {
        // 干扰项：选中前改变边框，和加密无关
        $('#warehouse').on('mousedown', function () {
            $(this).css('outline', '2px solid #2d6cdf');
        });

        // 真实入口：下拉框 change 时计算调拨校验码
        $('#warehouse').on('change', function () {
            var warehouse = $(this).val();
            var qty = $('#qty').val() || '0';
            var tok = buildTransferToken(warehouse, qty);
            $('#changeStatus').text('目标仓库：' + warehouse + '，数量：' + qty);
            $('#previewBox').text('调拨校验码 tok=' + tok);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    warehouse: warehouse,
                    qty: qty,
                    tok: tok
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口，请求失败即可，参数已在 URL 上
            });
        });
    });
})();
