/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟文件管理器的右键菜单：contextmenu 时上报签名并阻止系统菜单。
 *
 * 逆向要点：
 *  - 触发点是最不常被想到的 contextmenu，hook 属性名里会写 contextmenu；
 *  - 右键不会触发 click，很多人点半天没反应是因为用的左键；
 *  - 回调里调用了 event.preventDefault()，系统菜单不会弹出，容易误判"没绑定"。
 */

(function () {
    var CTX_SALT = 'ctx-salt';

    /**
     * ctx = sha256(文件编号 + '|' + 固定盐) 前 16 位
     */
    function buildContextSign(fileId) {
        return CryptoJS.SHA256(fileId + '|' + CTX_SALT).toString().substring(0, 16);
    }

    $(document).ready(function () {
        // 干扰项：左键点击只高亮文件
        $('#fileList').on('click', '.file-item', function () {
            $('.file-item').css('background', '');
            $(this).css('background', '#e8f0fe');
        });

        // 真实入口：右键菜单
        $('.file-item').on('contextmenu', function (event) {
            event.preventDefault();
            var fileId = $(this).attr('data-id');
            var ctx = buildContextSign(fileId);
            $('#ctxStatus').text('右键 ' + fileId + '，ctx=' + ctx);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    fileId: fileId,
                    ctx: ctx
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
