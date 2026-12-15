/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟批量出库页：点击汇总后遍历勾选行，把每行的 "编号|数量" 拼起来再签名。
 *
 * 逆向要点：
 *  - 入口仍然是 #sumBtn 的 click，属性名是 click；
 *  - 真正难的是"数据流"：签名输入来自 $('.sku-check:checked').each(...)，
 *    在 hook 回调里下断点、单步 each，才能看到汇总串的拼装规则；
 *  - 勾选行顺序依赖 DOM 顺序，不是点击顺序。
 */

(function () {
    var EACH_SALT = 'each-salt';

    /**
     * 汇总串 = 每行 "编号|数量" 用 ";" 连接
     * sum = md5(汇总串 + '|' + 盐) 前 16 位
     */
    function buildSum($checks) {
        var parts = [];
        $checks.each(function () {
            parts.push($(this).attr('data-sku') + '|' + $(this).attr('data-qty'));
        });
        var raw = parts.join(';');
        return {
            raw: raw,
            sum: CryptoJS.MD5(raw + '|' + EACH_SALT).toString().substring(0, 16)
        };
    }

    $(document).ready(function () {
        $('#sumBtn').on('click', function () {
            var result = buildSum($('.sku-check:checked'));
            $('#sumStatus').text('汇总串：' + result.raw + ' → sum=' + result.sum);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    rows: result.raw,
                    sum: result.sum
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
