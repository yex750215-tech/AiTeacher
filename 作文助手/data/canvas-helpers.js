/**
 * 仿手写作文稿纸公共 Canvas 绘制工具
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};

  function drawHandwritingLine(ctx, text, x, y, font, color = '#2a303a') {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.88;
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 0.22;
    ctx.fillText(text, x + 0.7, y + 0.5);
    ctx.restore();
  }

  function drawCuteDogDoodle(ctx, cx, cy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // 头部轮廓
    ctx.beginPath();
    ctx.ellipse(cx, cy - 28, 34, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    // 耳朵
    ctx.beginPath();
    ctx.ellipse(cx - 28, cy - 42, 10, 18, 0.35, 0, Math.PI * 2);
    ctx.ellipse(cx + 28, cy - 42, 10, 18, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    // 眼睛
    ctx.fillStyle = 'rgba(51, 65, 85, 0.8)';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 31, 4.2, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy - 31, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // 微笑嘴
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 6, 0.1, Math.PI - 0.1);
    ctx.stroke();
    // 身体与小爪
    ctx.beginPath();
    ctx.roundRect(cx - 22, cy + 2, 44, 48, 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 28, cy + 16, 8, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy + 16, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  Engine._canvas = {
    drawHandwritingLine,
    drawCuteDogDoodle
  };
})(window);
