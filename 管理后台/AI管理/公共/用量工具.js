/**
 * AI 用量统计与格式化工具 (AI老师/后台/公共/用量工具.js)
 */
(function (global) {
    'use strict';

    function formatTokens(n) {
        const num = Number(n) || 0;
        if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
        if (num >= 10000) return (num / 1000).toFixed(1) + 'K';
        return num.toLocaleString();
    }

    function formatDuration(sec) {
        const s = Math.max(0, Math.round(Number(sec) || 0));
        if (s < 60) return `${s}秒`;
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const remS = s % 60;
        if (h > 0) return `${h}时${m}分`;
        return remS > 0 && m < 10 ? `${m}分${remS}秒` : `${m}分钟`;
    }

    global.AiUsageUtils = {
        formatTokens,
        formatDuration
    };
})(window);
