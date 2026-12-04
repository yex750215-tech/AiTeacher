/**
 * 科目配置与导航定义 (科目/公共/数据/科目配置.js)
 */
(function (global) {
  'use strict';
  const S = (global.__SubjectCtx = global.__SubjectCtx || {});

  S.SUBJECT_CONFIGS = {
    math: {
      name: '数学',
      navLeft: 417,
      cards: [
        { title: '函数与图像', desc: '图变拆解，函数筑基' },
        { title: '微积分', desc: '熟用求积，攻克压轴' },
        { title: '概率统计', desc: '样本分布，统计推理' },
        { title: '坐标几何', desc: '向量方程，破解几何' }
      ]
    },
    chinese: {
      name: '语文',
      navLeft: 543,
      cards: [
        { title: '现代文阅读', desc: '句段拆解，文意筑基' },
        { title: '古诗文', desc: '训诂品韵，攻克难点' },
        { title: '写作思辨', desc: '素材甄选，情理推求' },
        { title: '文学鉴赏', desc: '章法剖析，解构篇章' }
      ]
    },
    english: {
      name: '英语',
      navLeft: 671,
      cards: [
        { title: '阅读精读', desc: '语篇拆解，文意筑基', url: './阅读精读/index.html' },
        { title: '写作建构', desc: '谋篇构句，攻克长文' },
        { title: '综合聆听', desc: '信息撷取，逻辑推证', url: './综合聆听/index.html' },
        { title: '口语思辨', desc: '观点架构，破题表达', url: '../../AI老师/口语/index.html' }
      ]
    },
    economics: {
      name: '经济',
      navLeft: 799,
      cards: [
        { title: '微观经济', desc: '供需弹性，市场剖析' },
        { title: '宏观经济', desc: '国民收入，政策传导' },
        { title: '货币银行', desc: '利率调控，金融实务' },
        { title: '国际贸易', desc: '比较优势，汇率博弈' }
      ]
    },
    geography: {
      name: '地理',
      navLeft: 927,
      cards: [
        { title: '自然地理', desc: '地貌成因，动力拆解' },
        { title: '气候系统', desc: '大气环流，演变推演' },
        { title: '城市发展', desc: '空间规划，区位分析' },
        { title: '地图判读', desc: '等高读图，坐标实测' }
      ]
    }
  };;

  S.NAV_TABS = [
    { key: 'home', label: '首页', url: '../../首页/index.html', left: 132, isHome: true },
    { key: 'ai', label: 'Ai老师', url: '../../AI老师/index.html', left: 272, isAi: true },
    { key: 'math', label: '数学', url: '../数学/index.html', left: 417 },
    { key: 'chinese', label: '语文', url: '../语文/index.html', left: 543 },
    { key: 'english', label: '英语', url: '../英语/index.html', left: 671 },
    { key: 'economics', label: '经济', url: '../经济/index.html', left: 799 },
    { key: 'geography', label: '地理', url: '../地理/index.html', left: 927 }
  ];
})(window);
