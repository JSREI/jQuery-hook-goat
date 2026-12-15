/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟 JSON 下单：对 JSON.stringify 之后的字符串签名，再塞进 body。
 *
 * 逆向要点：
 *  - 请求 Content-Type 是 application/json，body 不是查询串；
 *  - sign 是对"序列化后的 JSON 字符串"做哈希，字段顺序和空格都会影响结果；
 *  - 还原时要严格复刻 JSON.stringify 的输出，而不是自己手拼对象。
 */

(function () {
    var JSON_SALT = 'json-salt';

    /**
     * sign = sha256(JSON.stringify(payload) + '|' + 固定盐) 前 16 位
     */
    function buildJsonSign(payload) {
        return CryptoJS.SHA256(JSON.stringify(payload) + '|' + JSON_SALT).toString().substring(0, 16);
    }

    $(document).ready(function () {
        $('#orderBtn').on('click', function () {
            var user = $('#user').val() || 'alice';
            var qty = Number($('#qty').val() || 0);
            var payload = {
                user: user,
                qty: qty
            };
            var sign = buildJsonSign(payload);
            payload.sign = sign;
            $('#jsonStatus').text('提交订单：' + JSON.stringify(payload));
            $.ajax({
                url: 'verify',
                type: 'POST',
                contentType: 'application/json',
                data: JSON.stringify(payload),
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
