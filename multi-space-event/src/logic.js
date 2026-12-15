/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟工号登记：一个回调同时绑定 keydown 和 blur。
 *
 * 逆向要点：
 *  - on('keydown blur', fn) 会让 hook 生成两个属性；
 *  - 两个属性名不同，但值是同一个全局变量——说明是同一个回调；
 *  - 回调里通过 event.type 判断当前是哪个事件，这一点在阅读代码时容易漏看。
 */

(function () {
    var MULTI_SALT = 'multi-salt';

    /**
     * code = md5(工号 + '|' + 固定盐) 前 14 位
     */
    function buildStaffCode(staffId) {
        return CryptoJS.MD5(staffId + '|' + MULTI_SALT).toString().substring(0, 14);
    }

    $(document).ready(function () {
        // 空格分隔多事件：两个事件共用同一回调
        $('#staffId').on('keydown blur', function (event) {
            if (event.type === 'keydown' && event.keyCode !== 13) {
                return;
            }
            var staffId = $(this).val() || 'alice';
            var code = buildStaffCode(staffId);
            $('#multiStatus').text('登记 ' + staffId + '（来自 ' + event.type + '），code=' + code);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    staffId: staffId,
                    from: event.type,
                    code: code
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
