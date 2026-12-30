(() => {
  "use strict";

  const libraryBenefit = "批量导入棋谱，一键分析";
  const goModels = "猪 A、牛 A 对弈模型";
  const plusModels = "猪 C、牛 C 对弈模型";
  const upcoming = ["动态主题", "Pro 专属表情和专属 CG"];
  const founderBenefits = ["永久 Go", "创始会员编号", "创始会员徽章", "首发限定灵宠表情"];
  const terms = ["month", "quarter", "half", "annual"];
  // 订阅价格均为整期总额，Go 只需买断一次。
  const period = (name, months, plus, pro) => ({name, months, plus, pro,
    unit: name.slice(0,-1), duration: months + " 个月"});
  const pricing = {
    // 未确定首发日期时只开放本地时段演示。填入北京时间 YYYY-MM-DD 后按日历自动到期。
    launchDate: null, go: 39, launch: 29, credit: 29,
    month: period("月卡", 1, 49, 79),
    quarter: period("季卡", 3, 119, 189),
    half: period("半年卡", 6, 199, 319),
    annual: period("年卡", 12, 299, 479)
  };

  // 首周和首月均从首发日零点起算。跨月时将不存在的日号截到当月最后一天。
  function launchWindow(date, now) {
    if (!date) return {stage:"week", demo:true};
    const [year, month, day] = date.split("-").map(Number);
    const midnight = (m,d) => Date.UTC(year,m,d) - 8*3600000;
    const start = midnight(month-1,day);
    const weekEnd = midnight(month-1,day+7);
    const lastDay = new Date(Date.UTC(year,month+1,0)).getUTCDate();
    const end = midnight(month,Math.min(day,lastDay));
    if (now < start) return {stage:"regular", next:start};
    if (now < weekEnd) return {stage:"week", next:weekEnd};
    if (now < end) return {stage:"month", next:end};
    return {stage:"regular"};
  }

  const goPrice = stage => stage === "week" ? pricing.launch : pricing.go;
  function offerFor(tier, term, stage) {
    const key = tier === 2 ? "plus" : "pro";
    const {name, months, unit, duration, [key]: amount} = pricing[term];
    const go = goPrice(stage);
    const founder = term === "annual" && stage !== "regular";
    return {term, stage, name, amount, go, unit, months, duration, founder,
      total: amount + go - (founder ? go : pricing.credit),
      savings: months * pricing.month[key] - amount};
  }

  // 仅用于本地收银台试算。每项减免均以负数列入明细，合计和提示使用同一份报价。
  function quote(tier, term, stage, profile = "none", remainingPercent = 50) {
    const lines = [];
    const result = note => ({lines, note, total: lines.reduce((sum, [,value]) => sum + value, 0)});
    if (tier === 1) {
      lines.push(["Go 永久买断", goPrice(stage)]);
      return result("首次订阅 Plus 或 Pro 可抵扣 " + pricing.credit + " 元。");
    }
    const p = offerFor(tier, term, stage);
    const name = plans[tier][0];
    if (tier === 3 && profile === "upgrade") {
      // 价格以整元标示，剩余百分比乘价格即可得到分。先用分计算差价，避免浮点误差。
      const pct = Math.min(100,Math.max(1,Math.round(remainingPercent)));
      const proCents = p.amount * pct, plusCents = pricing[term].plus * pct;
      lines.push(["Pro 剩余时长费用", proCents / 100], ["Plus 剩余时长抵扣", -plusCents / 100]);
      return {lines, total:(proCents - plusCents)/100, note:"按" + p.name + "剩余 " + pct + "% 试算，到期日不变。"};
    }
    lines.push([name + " " + (p.founder ? "创始年卡" : p.name), p.amount]);
    if (p.founder && (profile === "first29" || profile === "first39")) {
      const goPaid = profile === "first29" ? pricing.launch : pricing.go;
      // 首张月卡已用过 Go 抵扣，年卡只再扣实际付过的两笔款项。
      const monthPaid = offerFor(tier, "month", stage).amount - pricing.credit;
      lines.push(["Go 实付抵扣", -goPaid], ["首张月卡实付抵扣", -monthPaid]);
      return result("年卡从原月卡生效日算起，创始礼遇永久保留。");
    }
    if (profile === "none" || profile === "sale" || profile === "go") {
      const goPaid = profile === "none" ? p.go : profile === "sale" ? pricing.launch : pricing.go;
      if (profile === "none") lines.push(["Go 永久买断", goPaid]);
      if (p.founder) {
        lines.push(["创始年卡全额抵扣 Go", -goPaid]);
        return result("首发月专享，订阅到期后仍保留 Go 和创始礼遇。");
      }
      lines.push(["Go 首次订阅抵扣", -pricing.credit]);
      return result("首次订阅抵扣一次，订阅到期后保留 Go。");
    }
    return result("已使用首次订阅抵扣，续订无需重复购买 Go。");
  }

  // 每档依次为名称、定位、标语、权益说明和新增权益。
  const plans = [
    ["免费", "自由对弈", "随时免费体验", "基础功能", [
      "随机 1 个棋室场景", "随机 2 套可切换主题", "友好灵宠表情",
      "人机对弈与在线对弈", "单盘读谱与基础复盘", "棋友、棋社与自习室"
    ]],
    ["Go", "完整体验", "一次买断，永久使用", "含免费版全部功能", [
      "十二景与十二套主题", "全套经典表情", goModels,
      "慢棋训练与按谱陪练", libraryBenefit, "占有率与普通变化对比",
      "近 20 盘六维图滚动更新"
    ]],
    ["Plus", "系统训练", "冲击业6业7之选 😤🔥", "包含 Go 全部功能", [
      plusModels, "AI 扮演对弈", "六维图自选范围与详解", "棋力阶段对比",
      "比赛综合复盘报告", "实战中盘与官子训练", "Plus 专属表情和专属 CG"
    ]],
    ["Pro", "深度研究", "业7业8都在用 😎🍵", "包含 Plus 全部功能", [
      "布局多分支批量模拟", "AI 助手", ...upcoming
    ]]
  ];

  // 订阅周期不影响各档的功能继承。
  const no = "—", yes = "✓", basic = "基础", part = "部分", trial = "体验";
  const full = (name, free = yes, go = yes, plus = yes, pro = yes) =>
    [name, free, go, plus, pro];
  const fromGo = name => full(name, no);
  const fromPlus = name => full(name, no, no);
  const fromPro = name => full(name, no, no, no);
  function groupsFor(plus, pro) {
    const fee = plan => plan.amount + " 元 / " + plan.unit;
    const go = (plus.go === pricing.launch ? "首周 " : "") + plus.go + " 元";
    return [
    ["核心权益", [
      full("当前方案价格", "免费", go, fee(plus), fee(pro)),
      full("会员有效期", "长期免费", "永久", plus.duration, pro.duration),
      full("棋室场景（游戏本体）", "随机 1 个", "全部", "全部", "全部"),
      full("菜单与谱阁主题（游戏本体）", "随机 2 套", "全部", "全部", "全部"),
      fromGo(libraryBenefit),
      full("棋力六维图（持续更新）", no, "近 20 盘", "自选范围", "自选范围"),
      fromPlus("棋力阶段对比"),
      fromPro("布局多分支批量模拟"),
      full("AI 助手", no, no, "问棋体验", yes)
    ]],
    ["开通与计费", [
      ...terms.map(term => {
        const card = pricing[term];
        return full(card.name + "（" + card.duration + "）", no, no, card.plus + " 元", card.pro + " 元");
      }),
      full("Go 永久权益", no, "一次买断", "首购同单开通", "首购同单开通"),
      full("Go 首次订阅抵扣（两档共享一次）", no, no, pricing.credit + " 元", pricing.credit + " 元"),
      full("新用户月卡首购合计（含 Go）", "免费", go, plus.total + " 元", pro.total + " 元"),
      full("订阅到期后保留的会员等级", no, no, "Go", "Go"),
      fromPro("升级 Pro 按剩余时间补差"),
      ...(plus.stage !== "regular" ? [
        fromPlus("创始年卡 · Go 实付全额抵扣"),
        fromPlus("创始年卡 · 首张同档月卡实付抵扣"),
        ...founderBenefits.slice(1).map(name => fromPlus("创始年卡 · 永久保留" + name))
      ] : []),
      full("赠送 API 额度", no, no, no, "订阅期内赠送"),
      full("超出赠送额度的 API 用量", no, no, no, "另行计费")
    ]],
    ["棋室与灵宠", [
      fromGo("自由切换棋室场景"),
      full("昼夜动态变化"),
      full("环境音效设置", part),
      full("第一人称与俯视切换"),
      full("基础灵宠角色"),
      full("经典表情（友好表情、搞怪表情）", "仅限友好表情", "全套", "全套", "全套"),
      full("高级表情和极巨化表演", no, part),
      fromPlus("Plus 专属表情和专属 CG"),
      ...upcoming.map(name => full(name, no, no, no, "规划中"))
    ]],
    ["对弈与社交", [
      full("自由摆棋与基础人机对弈"),
      fromGo(goModels),
      fromPlus(plusModels),
      fromPlus("AI 扮演对弈"),
      full("在线对弈与对局记录"),
      full("段位认证与添加棋友"),
      full("弈友圈与棋社"),
      full("围棋自习室"),
      full("密友棋室", basic),
      full("共同复盘与研究", basic)
    ]],
    ["棋谱管理与复盘", [
      full("SGF 棋谱读取与松月谱阁读谱"),
      full("单手 AI 分析"),
      full("整盘棋分析", part),
      fromGo("自动识别本人执色"),
      fromGo("棋谱去重与分类归档"),
      full("胜率与目差曲线", basic),
      fromGo("单局复盘报告与关键失误定位"),
      full("棋谱笔记与研究存档", basic),
      fromGo("棋盘占有率"),
      fromGo("普通变化对比"),
      fromPlus("高级局面分析")
    ]],
    ["棋力档案", [
      fromGo("胜负记录与黑白胜率统计"),
      fromGo("六维图 · 最近 20 盘有效对局"),
      fromPlus("六维图 · 最近 50 盘或全部对局"),
      fromPlus("六维图 · 自定义统计范围"),
      fromPlus("六维图 · 详细解析"),
      fromPlus("布局、中盘、后段精度分析"),
      fromPlus("机会把握、优势保持与逆势反超分析"),
      fromPlus("比赛综合复盘报告")
    ]],
    ["围棋训练", [
      full("番茄钟"),
      fromGo("基础训练日历与时长统计"),
      full("下一手训练", trial, trial),
      fromGo("慢棋训练"),
      fromGo("按谱陪练"),
      fromPlus("连续读谱训练"),
      fromPlus("实战中盘与官子训练"),
      fromPlus("实战选题与错题重练"),
      fromPlus("分支变化练习"),
      fromPlus("训练总结与成长月历"),
      fromPlus("SAI 训练助手基础功能")
    ]],
    ["布局研究与 AI 助手", [
      fromPro("布局研究室 · 多盘模拟与断点续算"),
      fromPro("生成个人模拟棋谱库"),
      full("AI 问棋与局面讲解", no, no, trial, yes),
      fromPro("AI 变化图对比")
    ]]
    ];
  }

  window.YiyouMembership = { plans, groupsFor, pricing, terms, offerFor, quote, launchWindow, upcoming, founderBenefits };
})();
