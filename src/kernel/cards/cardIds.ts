export const CARD_IDS = {
  // 灵蕴技能 (4)
  zhuoZhuoTianYan: 'ly-zhuozhuotianyan',
  ningBingShuangHua: 'ly-ningbingshuanghua',
  qingWuFuSheng: 'ly-qingwufusheng',
  leiYouLingGuang: 'ly-leiyoulingguang',

  // 天火机巧石 (5)
  lieYanTuXi: 'ly-lieyantuxi',
  lieHuoLiaoYuan: 'ly-liehuoliaoyuan',
  baoYanRanKong: 'ly-baoyanrankong',
  chiYanTianHuan: 'ly-chiyantianhuan',
  shenHuoBengFa: 'ly-shenhuobengfa',

  // 玄冰机巧石 (5)
  shuangHanPoLie: 'ly-shuanghanpolie',
  linShuangHanYong: 'ly-linshuanghanyong',
  shuangCiHanYu: 'ly-shuangcihanyu',
  hanChaoBingYong: 'ly-hanchaobingyong',
  hanBingFengBao: 'ly-hanbingfengbao',

  // 苍木机巧石 (5)
  fuMuZhangFeng: 'ly-fumuzhangfeng',
  biTengFuLing: 'ly-bitengfuling',
  shenMuTou: 'ly-shenmutou',
  muYinQingLing: 'ly-muyinqingling',
  lieDiBeng: 'ly-liedibeng',

  // 神雷机巧石 (5)
  jiuXiaoLeiDong: 'ly-jiuxiaoleidong',
  wuLeiZhu: 'ly-wuleizhu',
  jingLeiJi: 'ly-jingleiji',
  leiTingZhenJi: 'ly-leitingzhenji',
  leiBaoYunYong: 'ly-leibaoyunyong',

  // 匠心石 (8)
  cuiHua: 'jx-cuihua',
  dongCha: 'jx-dongcha',
  huanLing: 'jx-huanling',
  gongMing: 'jx-gongming',
  rongHuo: 'jx-ronghuo',
  shuangXue: 'jx-shuangxue',
  zhanFang: 'jx-zhanfang',
  leiJue: 'jx-leijue',
} as const

export type CardId = (typeof CARD_IDS)[keyof typeof CARD_IDS]
