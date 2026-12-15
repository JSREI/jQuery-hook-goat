/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟入库登记：表单是运行时拼出来的，submit 用 on('submit', selector, fn)
 * 委托绑定在容器 #formHost 上。
 *
 * 逆向要点：
 *  - 表单和按钮都是后生成的，单个表单上没有可排查的事件；
 *  - hook 会把 submit 属性打在容器 #formHost 上；
 *  - 回调里通过 $(this) 拿到具体表单，再从 input 里读仓库与数量。
 */

(function () {
    var SUBMIT_SALT = 'submit-salt';

    /**
     * sign = md5(仓库 + '|' + 数量 + '|' + 固定盐) 前 16 位
     */
    function buildSubmitSign(warehouse, qty) {
        return CryptoJS.MD5(warehouse + '|' + qty + '|' + SUBMIT_SALT).toString().substring(0, 16);
    }

    function renderForms() {
        var html = '';
        for (var i = 1; i <= 3; i++) {
            var wh = 'WH-' + String.fromCharCode(64 + i);
            html += '<form class="doc-form" data-no="DOC-' + (1000 + i) + '">'
                + '<h3>入库单 DOC-' + (1000 + i) + '</h3>'
                + '<input type="hidden" name="warehouse" value="' + wh + '">'
                + '<input type="number" name="qty" value="' + (i * 12) + '">'
                + '<button type="submit">提交</button>'
                + '</form>';
        }
        $('#formHost').html(html);
    }

    $(document).ready(function () {
        renderForms();

        // 委托 submit：表单是动态生成的，只能绑在容器上
        $('#formHost').on('submit', '.doc-form', function (event) {
            event.preventDefault();
            var $form = $(this);
            var warehouse = $form.find('input[name=warehouse]').val();
            var qty = $form.find('input[name=qty]').val();
            var sign = buildSubmitSign(warehouse, qty);
            $('#subStatus').text('提交入库单：仓库=' + warehouse + '，数量=' + qty + '，sign=' + sign);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    warehouse: warehouse,
                    qty: qty,
                    sign: sign
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
