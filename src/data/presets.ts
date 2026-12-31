import type {
  LayoutVariantOption,
  MeetingPreset,
  ParsedMasterTemplate,
  SlideLogicType,
  ThemePreset
} from '@/types'

export const LOGIC_TYPE_META: Record<
  SlideLogicType,
  { label: string; shortDesc: string; badgeClass: string; variants: LayoutVariantOption[] }
> = {
  cover: {
    label: '封面页',
    shortDesc: '主题聚焦、汇报人与日期元信息',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    variants: [
      { id: 'cover_left', name: '左对齐现代封面', desc: '左侧大标题+右侧装饰色带，适配企业母版' },
      { id: 'cover_center', name: '居中极简封面', desc: '居中对称排布，适合学术答辩与正式汇报' }
    ]
  },
  key_points: {
    label: '总分论点',
    shortDesc: '顶部结论 + 3-4 组并列核心论点',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    variants: [
      { id: 'points_cards', name: '并列逻辑卡片', desc: '横向 3 列结构化卡片，层次清晰' },
      { id: 'points_split', name: '左主旨右清单', desc: '左侧提炼总观点，右侧编号条目展开' }
    ]
  },
  comparison: {
    label: '双栏对比',
    shortDesc: '新旧方案 / 优劣势 / A vs B 对比',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    variants: [
      { id: 'compare_columns', name: '左右对比双卡', desc: '双栏并排对照，直观突出方案差异' },
      { id: 'compare_matrix', name: '结构化对照表', desc: '按维度逐行对比，适合严谨决策评估' }
    ]
  },
  process: {
    label: '流程步骤',
    shortDesc: '技术链路 / 实施阶段 / 因果递进',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    variants: [
      { id: 'process_flow', name: '横向箭头步骤流', desc: '从左到右递进箭头，清晰表达链路顺序' },
      { id: 'process_ladder', name: '垂直阶梯架构', desc: '自上而下分层展示，适合技术架构拆解' }
    ]
  },
  timeline: {
    label: '时间轴/排期',
    shortDesc: '版本里程碑 / 季度路线图 / 排期计划',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    variants: [
      { id: 'timeline_axis', name: '横向里程碑轴', desc: '节点连线 + 关键交付物，一目了然' },
      { id: 'timeline_cards', name: '阶段排期泳道', desc: '按阶段分栏呈现目标与交付节点' }
    ]
  },
  metrics: {
    label: '核心指标/数据',
    shortDesc: 'KPI 大数字卡 + 趋势涨跌 + 对比柱图',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    variants: [
      { id: 'metrics_kpi_chart', name: 'KPI 卡片 + 对比柱图', desc: '上半区大数字高亮，下半区横向进度对比' },
      { id: 'metrics_grid', name: '四宫格核心指标墙', desc: '大字号数据聚焦，适合高管一页看懂成绩' }
    ]
  },
  problem_solution: {
    label: '痛点 → 方案',
    shortDesc: '问题诊断映射到对应突破方案',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    variants: [
      { id: 'ps_arrow', name: '左痛点 → 右方案映射', desc: '明确因果对应关系，说服力强' },
      { id: 'ps_banner', name: '上诊断下策略', desc: '顶部总结瓶颈，下方拆解 3 条应对策略' }
    ]
  },
  action_items: {
    label: '行动项/待办',
    shortDesc: '任务 / 负责人 / DDL / 优先级表格',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    variants: [
      { id: 'action_table', name: '标准会议落地表', desc: '含优先级徽章、负责人与截止时间' },
      { id: 'action_cards', name: '按优先级分组卡', desc: 'P0 紧急事项置顶高亮，适合周会对齐' }
    ]
  },
  image_text: {
    label: '图文阐述',
    shortDesc: '展示真实素材/架构图/实验图 + 核心解读',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    variants: [
      { id: 'img_left', name: '左图右文解读', desc: '左侧大图聚焦，右侧 3 条结构化要点' },
      { id: 'img_right', name: '左文右图聚焦', desc: '左侧结论引导，右侧呈现图表或素材' }
    ]
  }
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'deep-business',
    name: '深海商务',
    description: '冷静严谨，适合管理层复盘与企业汇报',
    bg: '#FFFFFF',
    surface: '#F1F5F9',
    primary: '#1E3A8A',
    accent: '#2563EB',
    text: '#0F172A',
    muted: '#64748B',
    palette: ['#1E3A8A', '#2563EB', '#60A5FA', '#0EA5E9', '#E2E8F0', '#0F172A'],
    fontHeading: 'PingFang SC',
    fontBody: 'PingFang SC'
  },
  {
    id: 'academic-minimal',
    name: '极简学术',
    description: '留白克制、深红点缀，适合开题答辩与研究评审',
    bg: '#FFFFFF',
    surface: '#FAF7F5',
    primary: '#7F1D1D',
    accent: '#B45309',
    text: '#1C1917',
    muted: '#78716C',
    palette: ['#7F1D1D', '#B45309', '#D97706', '#E7E5E4', '#57534E', '#1C1917'],
    fontHeading: 'PingFang SC',
    fontBody: 'PingFang SC'
  },
  {
    id: 'tech-midnight',
    name: '科技暗夜',
    description: '高对比暗底炫彩，适合产品发布与技术架构宣讲',
    bg: '#0F172A',
    surface: '#1E293B',
    primary: '#38BDF8',
    accent: '#818CF8',
    text: '#F8FAFC',
    muted: '#94A3B8',
    palette: ['#0F172A', '#38BDF8', '#818CF8', '#34D399', '#F472B6', '#F8FAFC'],
    fontHeading: 'Inter',
    fontBody: 'PingFang SC',
    isDark: true
  },
  {
    id: 'warm-editorial',
    name: '暖色创意',
    description: '温和明快，适合团队同步、营销策划与方案路演',
    bg: '#FFFBF7',
    surface: '#FEF3E7',
    primary: '#C2410C',
    accent: '#EA580C',
    text: '#292524',
    muted: '#78716C',
    palette: ['#C2410C', '#EA580C', '#FB923C', '#FDBA74', '#FEF3E7', '#292524'],
    fontHeading: 'PingFang SC',
    fontBody: 'PingFang SC'
  },
  {
    id: 'emerald-fresh',
    name: '清雅翡翠',
    description: '清新理性，适合增长分析、效率工具与季度复盘',
    bg: '#FFFFFF',
    surface: '#ECFDF5',
    primary: '#065F46',
    accent: '#10B981',
    text: '#0F172A',
    muted: '#64748B',
    palette: ['#065F46', '#059669', '#10B981', '#6EE7B7', '#D1FAE5', '#0F172A'],
    fontHeading: 'PingFang SC',
    fontBody: 'PingFang SC'
  }
]

export const SAMPLE_CORPORATE_MASTER: ParsedMasterTemplate = {
  id: 'sample-corp-master',
  fileName: '星云科技_2026企业标准汇报母版.pptx',
  brandName: '星云科技 · 企业 VI 标准母版',
  colors: {
    primary: '#0F2C59',
    accent: '#00A8E8',
    bg: '#FFFFFF',
    surface: '#F0F6FC',
    text: '#102A43',
    muted: '#627D98',
    palette: ['#0F2C59', '#00A8E8', '#007EA7', '#D9E8F5', '#F0F6FC', '#102A43']
  },
  fonts: {
    heading: '微软雅黑 Bold',
    body: '微软雅黑'
  },
  detectedLayouts: [
    { name: 'Layout 1 · 品牌封面', role: '封面页', mapped: true },
    { name: 'Layout 2 · 章节过渡', role: '目录/过渡', mapped: true },
    { name: 'Layout 3 · 单栏正文', role: '总分论点 / 通用安全区', mapped: true },
    { name: 'Layout 4 · 双栏对比', role: '左右对比 / 痛点方案', mapped: true },
    { name: 'Layout 5 · 图表展示', role: '指标数据 / 图文阐述', mapped: true },
    { name: 'Layout 6 · 结束致谢', role: '结尾页', mapped: true }
  ],
  footerText: 'NEBULA TECH · CONFIDENTIAL | 2026 企业内部汇报母版',
  isSample: true
}

export const PHOTO_STYLE_PRESETS = [
  { id: 'pro', name: '专业商务', gradient: 'from-slate-700 to-blue-900' },
  { id: 'warm', name: '暖色自然', gradient: 'from-amber-600 to-orange-800' },
  { id: 'studio', name: '纯净影棚', gradient: 'from-zinc-300 to-slate-500' },
  { id: 'cinema', name: '电影质感', gradient: 'from-indigo-900 to-slate-900' }
]

export const ILLUSTRATION_STYLE_PRESETS = [
  { id: 'vector', name: '矢量扁平', gradient: 'from-blue-500 to-cyan-400' },
  { id: 'clay', name: '3D 黏土', gradient: 'from-pink-400 to-indigo-400' },
  { id: 'line', name: '极简线稿', gradient: 'from-slate-200 to-slate-400' },
  { id: 'poster', name: '现代海报', gradient: 'from-rose-500 to-amber-500' }
]

export const MEETING_PRESETS: MeetingPreset[] = [
  {
    id: 'preset-business',
    badge: '通用职场案例',
    name: 'Q4 智能客服升级项目复盘与 Q1 排期会',
    subtitle: '3 位发言人 · 18 分钟会议录音 · 含误听纠错、模糊数据与方案冲突演示',
    durationSec: 180,
    fileName: '20261230_Q4智能客服项目复盘会.m4a',
    hotwords: ['多轮对话', '大模型', '工单拦截率', 'RAG知识库', 'SLA'],
    speakers: [
      {
        id: 'sp-1',
        name: '发言人 1（陈晨）',
        originalLabel: '发言人 1',
        role: '汇报人',
        color: '#2563EB',
        avatarText: '陈'
      },
      {
        id: 'sp-2',
        name: '发言人 2（周明）',
        originalLabel: '发言人 2',
        role: '技术负责',
        color: '#0D9488',
        avatarText: '周'
      },
      {
        id: 'sp-3',
        name: '发言人 3（王总）',
        originalLabel: '发言人 3',
        role: '决策者',
        color: '#7C3AED',
        avatarText: '王'
      }
    ],
    turns: [
      {
        id: 'turn-1',
        speakerId: 'sp-1',
        startSec: 5,
        endSec: 28,
        bookmarked: true,
        bookmarkNote: 'Q4 核心数据总结，必放 PPT',
        tokens: [
          { id: 't1-1', text: '大家好，今天复盘一下 Q4 智能客服升级项目。', startSec: 5, endSec: 10 },
          { id: 't1-2', text: '本季度我们上线了新版', startSec: 10, endSec: 13 },
          {
            id: 't1-3',
            text: '多论对话',
            startSec: 13,
            endSec: 15,
            suspectedTypo: { suggested: '多轮对话', reason: '热词/上下文疑似同音误听' }
          },
          { id: 't1-4', text: '引擎和 RAG 知识库，工单自助拦截率从 42% 提升到了 68%，', startSec: 15, endSec: 22 },
          { id: 't1-5', text: '人工平均响应时长大概降了三成多，客户满意度涨到 4.6 分。', startSec: 22, endSec: 28 }
        ]
      },
      {
        id: 'turn-2',
        speakerId: 'sp-2',
        startSec: 32,
        endSec: 64,
        tokens: [
          { id: 't2-1', text: '技术侧补充一下目前的瓶颈。', startSec: 32, endSec: 36 },
          { id: 't2-2', text: '现在复杂售后退款场景下，', startSec: 36, endSec: 42 },
          {
            id: 't2-3',
            text: '大摸型',
            startSec: 42,
            endSec: 45,
            suspectedTypo: { suggested: '大模型', reason: '低置信度词，疑似“大模型”' }
          },
          { id: 't2-4', text: '偶尔会出现政策幻觉。我原本建议 Q1 我们自己买卡微调私有', startSec: 45, endSec: 54 },
          {
            id: 't2-5',
            text: '大摸型',
            startSec: 54,
            endSec: 56,
            suspectedTypo: { suggested: '大模型', reason: '低置信度词，疑似“大模型”' }
          },
          { id: 't2-6', text: '，大概需要投入 3 个月和 80 万算力预算。', startSec: 56, endSec: 64 }
        ]
      },
      {
        id: 'turn-3',
        speakerId: 'sp-3',
        startSec: 68,
        endSec: 105,
        bookmarked: true,
        bookmarkNote: '王总拍板：放弃重自研，改用云端 API + 规则护栏',
        tokens: [
          { id: 't3-1', text: '这个方案周期太长，算力成本太重了，我不建议自研微调。', startSec: 68, endSec: 76 },
          { id: 't3-2', text: 'Q1 我们直接拍板：继续走轻量云端 API 路由方案，', startSec: 76, endSec: 85 },
          { id: 't3-3', text: '核心是补齐“政策规则校验护栏”和人工一键接管机制，', startSec: 85, endSec: 94 },
          { id: 't3-4', text: '把重点放在把售后退款拦截率做到 78%，单次调用成本压低 40%。', startSec: 94, endSec: 105 }
        ]
      },
      {
        id: 'turn-4',
        speakerId: 'sp-1',
        startSec: 110,
        endSec: 148,
        tokens: [
          { id: 't4-1', text: '明白，那我们 Q1 拆成三个阶段推进：', startSec: 110, endSec: 116 },
          { id: 't4-2', text: '1 月份周明负责完成规则护栏和', startSec: 116, endSec: 122 },
          {
            id: 't4-3',
            text: '多论对话',
            startSec: 122,
            endSec: 125,
            suspectedTypo: { suggested: '多轮对话', reason: '热词/上下文疑似同音误听' }
          },
          { id: 't4-4', text: '状态机改造；2 月份产品侧完成 500 条售后高频知识库清洗；', startSec: 125, endSec: 136 },
          { id: 't4-5', text: '3 月份全量灰度上线并做 SLA 压测，不过具体的全量上线截止日期我们回头再对齐。', startSec: 136, endSec: 148 }
        ]
      },
      {
        id: 'turn-5',
        speakerId: 'sp-3',
        startSec: 152,
        endSec: 175,
        tokens: [
          { id: 't5-1', text: '好，下周一向管理层做季度汇报时，', startSec: 152, endSec: 160 },
          { id: 't5-2', text: 'PPT 别写太多底层算法细节，重点讲清 Q4 成果、为什么选云端 API 而不自研，', startSec: 160, endSec: 169 },
          { id: 't5-3', text: '以及 Q1 明确的执行计划和风险兜底。顺便今天中午食堂新上的酸菜鱼不错。', startSec: 169, endSec: 175 }
        ]
      }
    ],
    uncertainItems: [
      {
        id: 'unc-1',
        type: 'ambiguous_data',
        title: '模糊指标待确认：“人工响应时长大概降了三成多”',
        description: '发言人 1 在 00:22 口述为“三成多”，用于管理层汇报建议填写精确百分比。',
        timestampSec: 22,
        options: ['34%（后台实测值）', '35%', '保留“30%+”表述'],
        resolvedValue: '',
        status: 'pending'
      },
      {
        id: 'unc-2',
        type: 'decision_conflict',
        title: '方案冲突检测：私有自研微调 vs 云端 API + 规则护栏',
        description: '00:45 技术负责建议自研微调，01:08 王总（决策者）否决并拍板采用云端 API 路线。',
        timestampSec: 45,
        secondaryTimestampSec: 68,
        options: ['采纳王总拍板：云端 API + 规则护栏（并将自研作为对比备选说明）', '仅展示最终云端 API 方案'],
        resolvedValue: '',
        status: 'pending'
      },
      {
        id: 'unc-3',
        type: 'missing_info',
        title: '行动项缺少明确 DDL：3 月份全量灰度上线截止日期',
        description: '02:16 提到“具体全量上线截止日期回头对齐”，若放入汇报排期表建议补齐。',
        timestampSec: 136,
        options: ['2027-03-20', '2027-03-31', '暂标记为 [TBD 待确认]'],
        resolvedValue: '',
        status: 'pending'
      }
    ],
    defaultNotes: '汇报对象：公司管理层（VP 及业务线负责人）；汇报人：陈晨；会议日期：2026年12月30日。',
    minutes: {
      title: 'Q4 智能客服升级项目复盘与 Q1 排期会 · 会议纪要',
      summary:
        '会议复盘了 Q4 智能客服核心成果（自助拦截率升至 68%、满意度 4.6 分），明确了复杂售后场景下的政策幻觉痛点；王总否决了重算力自研微调提案，拍板 Q1 采用“云端 API 路由 + 规则护栏”轻量路线，并拆分了 1–3 月三阶段落地节奏。',
      keywords: ['自助拦截率 68%', '云端 API 路线', '政策规则护栏', '成本降低 40%', 'Q1 三阶段排期'],
      narrativeArc: 'Q4 成果亮点 → 痛点诊断 → 路线对比与决策 → Q1 排期与风险兜底',
      sections: [
        {
          id: 'sec-1',
          heading: '一、Q4 升级成果复盘',
          points: [
            { text: '上线多轮对话引擎与 RAG 知识库，工单自助拦截率由 42% 跃升至 68%（+26pp）。', timestampSec: 13 },
            { text: '人工平均响应时长下降 30%+，客户满意度达到 4.6 / 5.0 分。', timestampSec: 22 }
          ]
        },
        {
          id: 'sec-2',
          heading: '二、技术瓶颈与 Q1 架构决策',
          points: [
            { text: '痛点：复杂售后退款场景偶发政策幻觉，影响客诉风险。', timestampSec: 36 },
            { text: '最终决策（王总拍板）：放弃 3 个月/80 万预算的私有微调，采用“云端 API + 规则校验护栏 + 人工一键接管”。', timestampSec: 68 },
            { text: 'Q1 北极星目标：售后拦截率提升至 78%，单次调用成本压降 40%。', timestampSec: 94 }
          ]
        },
        {
          id: 'sec-3',
          heading: '三、Q1 落地节奏与汇报要求',
          points: [
            { text: '1 月规则护栏与状态机改造，2 月清洗 500 条高频售后知识，3 月灰度上线与 SLA 压测。', timestampSec: 116 },
            { text: '管理层汇报聚焦成果、路线选型依据与执行排期，弱化底层算法细节。', timestampSec: 160 }
          ]
        }
      ],
      consensus: [
        '放弃重资产自研微调，坚定轻量云端 API + 规则护栏方案',
        'Q1 目标锁定：拦截率 78%、成本降 40%、零严重政策误判客诉'
      ],
      actionItems: [
        { id: 'act-1', task: '完成政策规则校验护栏与多轮状态机改造', owner: '周明', ddl: '2027-01-31', priority: '高' },
        { id: 'act-2', task: '梳理并清洗 500 条复杂售后高频知识库', owner: '陈晨', ddl: '2027-02-28', priority: '高' },
        { id: 'act-3', task: '全量灰度上线与高并发 SLA 压力测试', owner: '周明 / 陈晨', ddl: '待确认 [TBD]', priority: '中' }
      ],
      extractedTopics: [
        { id: 'ext-1', title: 'Q4 核心业务成果与指标对比', summary: '拦截率 42%→68%、响应降 34%、满意度 4.6', timestampSec: 13, included: true, category: '数据' },
        { id: 'ext-2', title: '复杂售后政策幻觉痛点与应对', summary: '规则护栏 + 人工一键接管兜底机制', timestampSec: 36, included: true, category: '风险' },
        { id: 'ext-3', title: '技术路线对比：云端 API vs 私有自研', summary: '对比周期、80 万预算、灵活性与最终拍板依据', timestampSec: 68, included: true, category: '方案' },
        { id: 'ext-4', title: 'Q1 三阶段执行路线图与行动项', summary: '1–3 月里程碑、责任人及 Q1 北极星目标', timestampSec: 116, included: true, category: '结论' },
        { id: 'ext-5', title: '会后闲聊（食堂酸菜鱼）', summary: '非业务内容，系统已自动建议剔除', timestampSec: 170, included: false, category: '闲聊/废案' }
      ]
    },
    questions: [
      {
        id: 'q-audience',
        question: '本次汇报的核心受众构成如何？',
        whyItMatters: '决定了业务结果与技术细节的篇幅占比，以及表达语气。',
        options: ['公司管理层 / VP（重结论、ROI 与风险兜底）', '产研跨部门同步（重方案拆解与排期协同）', '外部客户/合作伙伴（重价值案例与稳定性）'],
        selected: ['公司管理层 / VP（重结论、ROI 与风险兜底）'],
        customText: ''
      },
      {
        id: 'q-focus',
        question: '在本次 Q4 复盘与 Q1 规划中，希望重点突出哪一环节？',
        whyItMatters: '决定了各章节在整套 PPT 中的页数权重与视觉聚焦度。',
        options: ['为何选择云端 API 放弃自研（ROI 决策依据）', 'Q4 指标跃升成果与用户满意度改善', 'Q1 规则护栏防幻觉架构与上线排期'],
        selected: ['为何选择云端 API 放弃自研（ROI 决策依据）'],
        customText: ''
      },
      {
        id: 'q-evidence',
        question: '哪类可视化呈现对本次听众最有说服力？',
        whyItMatters: '决定了系统优先选用 KPI 数据卡、对比矩阵还是架构流程图。',
        multiSelect: true,
        options: ['核心指标 KPI 卡片与前后对比柱图', '方案对比矩阵（云端 API vs 私有微调）', 'Q1 里程碑时间轴与待办责任表'],
        selected: ['核心指标 KPI 卡片与前后对比柱图', '方案对比矩阵（云端 API vs 私有微调）'],
        customText: ''
      }
    ],
    defaultSlides: [
      {
        id: 'slide-1',
        logicType: 'cover',
        layoutVariant: 'cover_left',
        title: 'Q4 智能客服升级复盘与 Q1 提效规划',
        subtitle: '以轻量云端 API + 规则护栏为核心，迈向 78% 拦截率与 40% 降本目标',
        outlineContent: '汇报主题聚焦 Q4 智能客服升级项目的核心业务复盘与 Q1 提效规划。汇报人：陈晨（产品团队）；汇报对象：公司管理层；日期：2026年12月30日。',
        bullets: ['汇报人：陈晨（产品团队）', '汇报对象：公司管理层', '日期：2026年12月30日'],
        visualHint: '采用非对称左对齐构图，左侧留足 40% 呼吸留白凸显主标题字重对比，底部以极细水平线收束汇报元信息，顶部贯穿 6px 品牌主色条确立视觉基准。',
        sourceTimestampSec: 5,
        speakerNotes: '各位领导好，今天用 10 分钟向大家复盘 Q4 智能客服的业务突破，并同步 Q1 放弃重资产自研、转向轻量云端 API + 规则护栏的执行规划。',
        editorMode: 'smart'
      },
      {
        id: 'slide-2',
        logicType: 'metrics',
        layoutVariant: 'metrics_kpi_chart',
        title: 'Q4 升级成效显著：工单拦截率跃升至 68%，满意度达 4.6',
        subtitle: '多轮对话引擎与 RAG 知识库全量上线，关键服务效率全面突破',
        outlineContent: '随着新版多轮对话引擎与 RAG 知识库在 Q4 全量上线，工单自助拦截率由 42% 跃升至 68%（净增 26 个百分点），人工平均响应时长下降 34%，高峰期排队积压显著缓解，客户综合满意度提升至 4.6 / 5.0 分，Q1 北极星拦截率目标定为 78%。',
        bullets: [
          '工单自助拦截率由 42% 提升至 68%（净增 +26 个百分点）',
          '人工平均响应时长下降 34%，高峰期排队积压显著缓解',
          '用户综合满意度提升至 4.6 / 5.0 分，验证 AI 服务体验成熟度'
        ],
        metrics: [
          { label: '工单自助拦截率', value: '68%', delta: '+26pp vs Q3', trend: 'up', barPercent: 68 },
          { label: '人工响应时长', value: '-34%', delta: '效率显著提升', trend: 'up', barPercent: 82 },
          { label: '客户满意度', value: '4.6/5', delta: '+0.5 vs Q3', trend: 'up', barPercent: 92 },
          { label: 'Q1 目标拦截率', value: '78%', delta: '下阶段北极星', trend: 'flat', barPercent: 78 }
        ],
        visualHint: '采用上下黄金比例分区：上半区以 4 列等宽大字号 KPI 卡片建立第一视觉锚点，数字采用品牌主色加粗；下半区左侧放置横向比例条形图，右侧以细竖线分隔对齐解读区，避免纯文字堆砌。',
        sourceTimestampSec: 13,
        speakerNotes: '对应录音 00:13-00:28：重点强调拦截率提升 26 个百分点，直接释放了一线人工客服近三分之一的高峰压力。',
        editorMode: 'smart'
      },
      {
        id: 'slide-3',
        logicType: 'problem_solution',
        layoutVariant: 'ps_arrow',
        title: '直面复杂售后“政策幻觉”瓶颈，构建双保险防错护栏',
        subtitle: '聚焦高客诉风险场景，用确定性规则兜底替代大模型盲目自由发挥',
        outlineContent: '当前复杂售后退款场景规则多变，纯大模型回答偶发政策幻觉，长尾过期知识也影响召回准确率。Q1 将通过确定性政策规则校验护栏拦截金额与赔付误判，专项清洗 500 条高频售后条款并建立时效标签，同时接入置信度与情绪双阈值触发人工一键接管。',
        bullets: [
          '高风险场景：退款与赔付条款复杂，大模型偶发幻觉导致误承诺',
          '规则校验护栏：关键金额与政策结论强制走确定性规则引擎复核',
          '人工一键接管：低置信度或情绪预警对话毫秒级转交人工坐席'
        ],
        leftTitle: '当前核心痛点与风险',
        leftPoints: [
          '复杂售后退款规则多变，纯大模型回答偶发“政策幻觉”',
          '长尾知识库存在过期条目，影响 RAG 召回准确率',
          '高敏感客诉缺少即时阻断与无缝转人工机制'
        ],
        rightTitle: 'Q1 针对性破局方案',
        rightPoints: [
          '上线「政策规则校验护栏」，金额/赔付口径零自由发挥',
          '专项清洗 500 条高频售后知识条目，建立版本时效标签',
          '接入情绪与置信度双阈值，触发人工坐席一键无缝接管'
        ],
        visualHint: '采用 5:1:5 左右映射构图：左栏使用低饱和度中性底色承托现状，右栏以 2px 主色边框确立视觉重心，中轴居中放置圆形单向箭头强化因果对应感，两栏条目保持水平行高对齐。',
        sourceTimestampSec: 36,
        speakerNotes: '对应录音 00:36 & 01:25：向管理层说明我们不仅看到成绩，也精准识别了退款误判风险，并已有明确工程护栏。',
        editorMode: 'smart'
      },
      {
        id: 'slide-4',
        logicType: 'comparison',
        layoutVariant: 'compare_columns',
        title: '路线决策：选择云端 API 轻量路由，节省 80 万算力投入',
        subtitle: '综合 ROI、交付周期与迭代弹性，否决重资产自研微调方案',
        outlineContent: '技术侧原估算私有自研微调需投入 80 万算力预算及 3 个月周期且维护成本高；管理层最终拍板采用云端 API 分层路由加规则护栏方案，零硬件采购投入，4 周即可上线，通过快慢模型路由将单次调用成本压低 40%，并保持基座模型平滑升级弹性。',
        bullets: [
          '云端 API 路线无需采购算力卡，交付周期由 3 个月缩短至 4 周',
          '通过分层模型路由（快模型处理常规+强模型处理复杂），单次成本压降 40%',
          '随时平滑升级最新旗舰云端模型，避免私有模型快速过时'
        ],
        leftTitle: '备选方案（已否决）：私有自研微调',
        leftPoints: [
          '前期需投入约 80 万算力采购与运维预算',
          '模型训练与调优周期长达 3 个月，错失 Q1 业务窗口',
          '基座模型演进快，私有权重维护边际成本高'
        ],
        rightTitle: '拍板方案（采用）：云端 API + 规则护栏',
        rightPoints: [
          '零重资产硬件投入，按量付费且路由优化降本 40%',
          '4 周即可上线护栏与状态机，快速冲击 78% 拦截率',
          '解耦业务规则与基座模型，可灵活切换最优云端 API'
        ],
        visualHint: '双栏强弱对比构图：左栏采用降饱和浅灰弱化视觉权重，右栏通过品牌主色边框、右上角紧凑标签与加粗字重形成清晰视觉压制，可选切换为三列结构化对照矩阵表。',
        sourceTimestampSec: 68,
        speakerNotes: '对应录音 00:45-01:45：完整呈现周明提出的自研估算与王总基于 ROI 拍板云端 API 的决策逻辑，让管理层直观看到省下的预算和时间。',
        editorMode: 'smart'
      },
      {
        id: 'slide-5',
        logicType: 'process',
        layoutVariant: 'process_flow',
        title: 'Q1 智能客服防幻觉执行链路：四步实现准确与降本兼得',
        subtitle: '轻量路由分发 + 知识库精准召回 + 规则护栏复核 + 人工兜底闭环',
        outlineContent: '整体执行链路分为四步闭环：第一步意图分级路由，常规咨询走轻量快模型、复杂售后走强推理模型以压降 40% 成本；第二步时效知识召回，仅检索带有效期标签的 500 条权威条款；第三步确定性规则校验护栏拦截越权表述；第四步低置信度携带摘要一键转交人工兜底。',
        bullets: [
          '意图分级路由：简单咨询走低成本快模型，复杂售后走强推理模型',
          '时效 RAG 检索：强制锚定已清洗的 500 条最新售后标准条款',
          '政策规则护栏：校验金额/时效/权限，拦截任何越权或无依据表述',
          '置信度兜底：触发阈值自动携带上下文摘要转交人工坐席'
        ],
        steps: [
          { label: '01 意图分级路由', detail: '常规问答走轻量快模型，复杂纠纷分发旗舰模型，降本 40%' },
          { label: '02 时效知识召回', detail: '仅检索带有效期标签的 500 条权威售后知识库' },
          { label: '03 规则校验护栏', detail: '确定性校验退款金额与条款，杜绝大模型政策幻觉' },
          { label: '04 人工无缝接管', detail: '低置信度自动汇总对话上下文，一键转接人工兜底' }
        ],
        visualHint: '采用 4 等分横向线性流式卡片，顶部以主辅色交替的步骤胶囊建立阅读节拍，卡片高度拉齐并保留充裕内边距，通过从左至右的顺序动线替代复杂技术框图。',
        sourceTimestampSec: 85,
        speakerNotes: '对应录音 01:25：遵循王总要求，用业务听得懂的四步流程讲清系统为什么既省钱又防错。',
        editorMode: 'smart'
      },
      {
        id: 'slide-6',
        logicType: 'timeline',
        layoutVariant: 'timeline_axis',
        title: 'Q1 三阶段推进路线图：月度里程碑清晰可控',
        subtitle: '1 月筑护栏、2 月清知识、3 月全量压测达成 78% 拦截率',
        outlineContent: 'Q1 按月拆分为三个清晰阶段：2027年1月由周明牵头完成规则引擎接入、分层路由与多轮对话状态机升级；2027年2月由陈晨牵头完成 500 条复杂售后条款清洗与时效标签上线；2027年3月双团队联合灰度放量并完成高并发 SLA 压测，验收 78% 拦截率与 40% 降本指标。',
        bullets: [
          '1 月（技术筑基）：完成政策规则护栏与多轮对话状态机改造',
          '2 月（数据提纯）：完成 500 条售后高频知识库清洗与标注验收',
          '3 月（全量冲刺）：灰度放量、高并发 SLA 压测并达成降本 40% 目标'
        ],
        steps: [
          { time: '2027年1月', label: '护栏与状态机改造', detail: '周明牵头完成规则引擎接入、分层路由与多轮状态机升级' },
          { time: '2027年2月', label: '高频知识库清洗', detail: '陈晨牵头完成 500 条复杂售后条款治理与时效标签上线' },
          { time: '2027年3月', label: '灰度放量与 SLA 压测', detail: '双团队联合全量发布，验收 78% 拦截率与 40% 降本指标' }
        ],
        visualHint: '以水平细轴线贯穿 3 个等宽里程碑容器，顶部深色时间胶囊形成清晰时间刻度，容器底部对齐留白，强化阶段递进节奏感。',
        sourceTimestampSec: 116,
        speakerNotes: '对应录音 01:56-02:28：清晰展示 1-3 月三步走节奏，会后需与技术确认 3 月份具体全量上线日期。',
        editorMode: 'smart'
      },
      {
        id: 'slide-7',
        logicType: 'action_items',
        layoutVariant: 'action_table',
        title: '下一步行动项与责任分工',
        subtitle: '明确近期核心交付责任人、优先级与待确认截止节点',
        outlineContent: '近期四项核心待办落地分工：周明负责 1 月 31 日前完成政策规则校验护栏与多轮状态机改造（高优），并于 3 月 10 日前完成分层路由灰度验证（中优）；陈晨负责 2 月 28 日前完成 500 条高频售后知识库清洗（高优）；双方联合推进全量灰度上线与 SLA 压测（DDL 待会后确认）。',
        bullets: [
          '规则护栏与多轮状态机改造（周明，1 月 31 日）',
          '500 条复杂售后高频知识库清洗（陈晨，2 月 28 日）',
          '全量灰度上线与高并发 SLA 压测（周明/陈晨，DDL 待确认）'
        ],
        actionRows: [
          { id: 'r1', task: '完成政策规则校验护栏与多轮状态机改造', owner: '周明', ddl: '2027-01-31', priority: '高' },
          { id: 'r2', task: '梳理清洗 500 条售后高频知识库并上线时效标签', owner: '陈晨', ddl: '2027-02-28', priority: '高' },
          { id: 'r3', task: '云端 API 分层路由灰度切换与成本压降验证', owner: '周明', ddl: '2027-03-10', priority: '中' },
          { id: 'r4', task: '全量灰度上线与高峰期 SLA 压力测试', owner: '周明 / 陈晨', ddl: '[TBD 待确认]', priority: '高' }
        ],
        visualHint: '采用高可读性四列斑马纹结构化表格，首行深色表头锁定视觉框架，日期列采用等宽字体居中对齐；仅对「高优」与缺失日期使用高饱和度警示色，其余单元格保持低饱和中性排版。',
        sourceTimestampSec: 136,
        speakerNotes: '对应录音 02:16：最后一张落到具体人和时间点，现场和领导确认第 4 项的具体上线日期。',
        editorMode: 'smart'
      }
    ]
  },
  {
    id: 'preset-academic',
    badge: '学术/技术研讨案例',
    name: '车载激光雷达物理欺骗攻击检测方案研讨会',
    subtitle: '3 位发言人 · 15 分钟组会录音 · 贴合科研答辩、专有名词纠错与图表展示',
    durationSec: 150,
    fileName: '20261231_激光雷达物理安全组会研讨.m4a',
    hotwords: ['激光雷达', 'LiDAR', 'HFR高频移除', '物理约束', '模糊测试', 'Fuzzing'],
    speakers: [
      {
        id: 'ac-1',
        name: '发言人 1（牛教授）',
        originalLabel: '发言人 1',
        role: '决策者',
        color: '#991B1B',
        avatarText: '牛'
      },
      {
        id: 'ac-2',
        name: '发言人 2（小付）',
        originalLabel: '发言人 2',
        role: '汇报人',
        color: '#1D4ED8',
        avatarText: '付'
      },
      {
        id: 'ac-3',
        name: '发言人 3（小李）',
        originalLabel: '发言人 3',
        role: '技术负责',
        color: '#047857',
        avatarText: '李'
      }
    ],
    turns: [
      {
        id: 'at-1',
        speakerId: 'ac-2',
        startSec: 4,
        endSec: 36,
        bookmarked: true,
        bookmarkNote: '研究动机与核心痛点',
        tokens: [
          { id: 'at1-1', text: '牛老师好，今天汇报一下我开题答辩的核心框架。', startSec: 4, endSec: 10 },
          { id: 'at1-2', text: '目前自动驾驶强依赖车载', startSec: 10, endSec: 15 },
          {
            id: 'at1-3',
            text: '极光雷达',
            startSec: 15,
            endSec: 18,
            suspectedTypo: { suggested: '激光雷达', reason: '领域热词疑似误听（LiDAR）' }
          },
          { id: 'at1-4', text: '，但物理域的 HFR 高频移除攻击会导致障碍物点云消失、目标漏检。', startSec: 18, endSec: 28 },
          { id: 'at1-5', text: '现有防御在车端很难区分正常雨雾遮挡和恶意攻击。', startSec: 28, endSec: 36 }
        ]
      },
      {
        id: 'at-2',
        speakerId: 'ac-3',
        startSec: 40,
        endSec: 78,
        tokens: [
          { id: 'at2-1', text: '实验侧我们融合了物理约束的', startSec: 40, endSec: 46 },
          {
            id: 'at2-2',
            text: '模糊册试',
            startSec: 46,
            endSec: 49,
            suspectedTypo: { suggested: '模糊测试', reason: '热词疑似同音错词（Fuzzing）' }
          },
          { id: 'at2-3', text: '与多目标贝叶斯优化，自动生成对抗威胁场景。', startSec: 49, endSec: 59 },
          { id: 'at2-4', text: '在 KITTI 与 nuScenes 数据集上，检测召回率达到 96.4%，误报率压低到 1.8%，', startSec: 59, endSec: 70 },
          { id: 'at2-5', text: '单帧推理耗时大约十几毫秒，满足车端实时要求。', startSec: 70, endSec: 78 }
        ]
      },
      {
        id: 'at-3',
        speakerId: 'ac-1',
        startSec: 84,
        endSec: 132,
        bookmarked: true,
        bookmarkNote: '导师核心建议：突出物理约束创新与受损区域恢复',
        tokens: [
          { id: 'at3-1', text: '整体路线扎实，但开题答辩 PPT 一定要开门见山回答“为什么该课题值得做”。', startSec: 84, endSec: 96 },
          { id: 'at3-2', text: '不要把重点全放在攻击演示上，评委最关心你的防御算法创新，', startSec: 96, endSec: 108 },
          { id: 'at3-3', text: '尤其是', startSec: 108, endSec: 111 },
          {
            id: 'at3-4',
            text: '极光雷达',
            startSec: 111,
            endSec: 114,
            suspectedTypo: { suggested: '激光雷达', reason: '领域热词疑似误听（LiDAR）' }
          },
          { id: 'at3-5', text: '点云在检测出欺骗攻击后，如何对受损区域做轻量化几何恢复。', startSec: 114, endSec: 132 }
        ]
      }
    ],
    uncertainItems: [
      {
        id: 'aunc-1',
        type: 'ambiguous_data',
        title: '模糊性能数据待确认：“单帧推理耗时大约十几毫秒”',
        description: '01:10 工程同学口述为“十几毫秒”，答辩 PPT 建议写明具体硬件平台与精确毫秒数。',
        timestampSec: 70,
        options: ['11.4 ms（Orin-X 车端实测）', '14.2 ms（RTX 4090）', '保留 “< 15 ms”'],
        resolvedValue: '',
        status: 'pending'
      },
      {
        id: 'aunc-2',
        type: 'missing_info',
        title: '补充答辩评审构成与开题日期',
        description: '会议未提及具体开题答辩日期与评审专家背景，建议补充用于封面与深浅度控制。',
        timestampSec: 4,
        options: ['本院同领域专家 · 2027年1月15日', '跨学科交叉评审 · 2027年1月15日'],
        resolvedValue: '',
        status: 'pending'
      }
    ],
    defaultNotes: '汇报场景：研究生开题答辩；汇报人：小付（软件工程）；指导教师：牛教授。',
    minutes: {
      title: '车载激光雷达物理欺骗攻击检测方案研讨会 · 会议纪要',
      summary:
        '研讨会明确了车载激光雷达（LiDAR）抗物理欺骗攻击的开题汇报主线：针对 HFR 高频移除攻击与车端误判痛点，展示物理约束模糊测试与多目标贝叶斯优化方案（召回率 96.4%、误报率 1.8%），并按导师建议强化“防御算法创新 + 受损点云恢复”的学术空白论证。',
      keywords: ['车载激光雷达 LiDAR', 'HFR 高频移除攻击', '物理约束模糊测试', '召回率 96.4%', '受损区域恢复'],
      narrativeArc: '研究背景与痛点 → 核心学术空白 → 物理约束检测与恢复框架 → 实验性能对比',
      sections: [
        {
          id: 'asec-1',
          heading: '一、研究背景与核心痛点',
          points: [
            { text: 'HFR 高频移除攻击可致激光雷达目标点云消失，引发致命漏检。', timestampSec: 18 },
            { text: '现有车端防御难以区分正常遮挡/雨雾与恶意物理欺骗。', timestampSec: 28 }
          ]
        },
        {
          id: 'asec-2',
          heading: '二、关键技术路线与实验结果',
          points: [
            { text: '融合基于物理约束的模糊测试（Fuzzing）与多目标贝叶斯优化自动生成威胁场景。', timestampSec: 40 },
            { text: 'KITTI / nuScenes 上检测召回率 96.4%，误报率 1.8%，单帧推理 < 15 ms。', timestampSec: 59 }
          ]
        },
        {
          id: 'asec-3',
          heading: '三、导师答辩指导意见',
          points: [
            { text: '开篇强化“为何该课题值得做”的价值论证，减少纯攻击演示占比。', timestampSec: 84 },
            { text: '重点突出防御算法创新与检测后的“受损点云轻量化恢复”机制。', timestampSec: 114 }
          ]
        }
      ],
      consensus: ['开题汇报以“防御创新 + 实时性能 + 受损点云恢复”为绝对主线'],
      actionItems: [
        { id: 'aact-1', task: '补充车端 Orin-X 精确单帧耗时与消融实验对比曲线', owner: '小李', ddl: '2027-01-08', priority: '高' },
        { id: 'aact-2', task: '完善“受损区域几何恢复”模块示意图与答辩演练', owner: '小付', ddl: '2027-01-12', priority: '高' }
      ],
      extractedTopics: [
        { id: 'aext-1', title: '研究背景与车载 LiDAR 物理安全痛点', summary: 'HFR 移除攻击与正常遮挡难以区分', timestampSec: 18, included: true, category: '结论' },
        { id: 'aext-2', title: '核心问题与现有研究空白', summary: '缺乏车端实时检测与受损区域恢复闭环', timestampSec: 84, included: true, category: '方案' },
        { id: 'aext-3', title: '物理约束模糊测试与防御检测架构', summary: 'Fuzzing + 多目标贝叶斯优化 + 几何恢复', timestampSec: 40, included: true, category: '方案' },
        { id: 'aext-4', title: '公开数据集实验指标与实时性评估', summary: '召回率 96.4%、误报率 1.8%、实时推理', timestampSec: 59, included: true, category: '数据' }
      ]
    },
    questions: [
      {
        id: 'aq-committee',
        question: '本次开题答辩的评审委员会构成如何？',
        whyItMatters: '决定了学术背景的深入程度及对研究意义的阐述重心。',
        options: ['本院同领域专家（侧重技术难点与公式创新）', '跨学科交叉评审（侧重应用场景与安全价值）', '校外行业专家（侧重车端实用性与实时性）'],
        selected: ['本院同领域专家（侧重技术难点与公式创新）'],
        customText: ''
      },
      {
        id: 'aq-focus',
        question: '您希望答辩时重点突出哪一核心环节？',
        whyItMatters: '决定了研究方法、实验验证与后续规划在 PPT 中的占比。',
        options: ['防御算法的创新性改进（含受损区域恢复）', '物理对抗场景的自动化生成（Fuzzing）', '多数据集对比实验与车端实时性评估'],
        selected: ['防御算法的创新性改进（含受损区域恢复）'],
        customText: ''
      },
      {
        id: 'aq-data',
        question: '您目前的研究成果中，哪类数据的展示对评审更有说服力？',
        whyItMatters: '决定了 PPT 是侧重系统架构流程图还是实验对比指标图。',
        multiSelect: true,
        options: ['模型架构图与物理约束逻辑流程图', '实验对比指标卡与消融数据', '车端真实延迟与鲁棒性对比表'],
        selected: ['模型架构图与物理约束逻辑流程图', '实验对比指标卡与消融数据'],
        customText: ''
      }
    ],
    defaultSlides: [
      {
        id: 'aslide-1',
        logicType: 'cover',
        layoutVariant: 'cover_center',
        title: '车载激光雷达物理欺骗攻击检测与恢复方法研究',
        subtitle: '硕士研究生开题答辩汇报 · 基于物理约束的感知自动化安全防御',
        outlineContent: '硕士研究生开题答辩封面页。汇报人：小付（软件工程）；指导教师：牛教授；日期：2027年1月。',
        bullets: ['汇报人：小付（软件工程）', '指导教师：牛教授', '日期：2027年1月'],
        visualHint: '中轴对称学术极简构图，四周大面积纯白留白营造庄重感，主副标题通过字号与灰度形成 2.2:1 视觉层次，顶部以细深红线点题。',
        sourceTimestampSec: 4,
        speakerNotes: '各位评审老师好，我汇报的题目是车载激光雷达物理欺骗攻击检测与恢复方法研究。',
        editorMode: 'smart'
      },
      {
        id: 'aslide-2',
        logicType: 'key_points',
        layoutVariant: 'points_cards',
        title: '核心动机：物理域欺骗攻击正成为高阶智驾落地的关键盲区',
        subtitle: '高安全性需求与现有车端防御空白构成核心研究价值',
        outlineContent: '从三个层面论证课题必要性：首先，HFR 高频移除攻击可在物理域抹除障碍物点云导致致命漏检；其次，现有防御在车端难以区分自然雨雾遮挡与恶意激光欺骗；最后，既有学术工作重检测轻修复，缺乏受损点云区域的轻量化几何恢复闭环。',
        bullets: [
          '安全紧迫性：HFR 高频移除攻击可在物理域抹除障碍物点云导致致命漏检',
          '鉴别痛点：现有方法在车端难以区分自然雨雾遮挡与恶意激光欺骗',
          '学术空白：既有工作重检测轻修复，缺乏“受损点云区域轻量化恢复”闭环'
        ],
        visualHint: '三列等宽卡片均分画布宽度，每张卡片顶部以大号序数锚定视线起点，内部采用统一 20px 内边距与浅灰底面，无多余装饰线条干扰学术阅读。',
        sourceTimestampSec: 18,
        speakerNotes: '对应导师建议（01:24）：开篇直接讲清安全性、鉴别痛点与学术空白三个层次。',
        editorMode: 'smart'
      },
      {
        id: 'aslide-3',
        logicType: 'process',
        layoutVariant: 'process_flow',
        title: '技术路线：物理约束威胁生成 → 实时异常检测 → 受损区域恢复',
        subtitle: '构建面向物理域威胁的端到端感知安全闭环框架',
        outlineContent: '方法框架分三阶段闭环推进：先融合基于物理约束的模糊测试（Fuzzing）与多目标贝叶斯优化自动挖掘高危对抗场景；再提取点云时空与光强物理一致性特征剥离自然遮挡与恶意欺骗；最后对检出的缺失点云执行轻量化几何重建以维持安全感知输出。',
        bullets: [
          '物理约束模糊测试（Fuzzing）结合多目标贝叶斯优化，系统挖掘边界攻击场景',
          '基于激光反射物理一致性特征，精准区分自然遮挡与恶意欺骗',
          '针对检出的异常/缺失区域执行轻量化几何补全，保障下游规划不失控'
        ],
        steps: [
          { label: '01 物理威胁建模', detail: '融合 Fuzzing 与多目标贝叶斯优化，自动生成高危物理攻击场景' },
          { label: '02 物理一致性检测', detail: '提取点云时空与光强物理约束，剥离自然遮挡与恶意欺骗' },
          { label: '03 受损区域恢复', detail: '对被移除/欺骗点云执行轻量化几何重建，维持安全感知输出' }
        ],
        visualHint: '三阶段横向流程卡片布局，通过深红与暖金胶囊色交替区分递进模块，横向留白充裕，视觉动线严格遵循从左至右的因果演进逻辑。',
        sourceTimestampSec: 40,
        speakerNotes: '对应录音 00:40 & 01:54：重点突出物理一致性判别和受损点云恢复两个核心创新点。',
        editorMode: 'smart'
      },
      {
        id: 'aslide-4',
        logicType: 'metrics',
        layoutVariant: 'metrics_kpi_chart',
        title: '初步实验验证：检测召回率达 96.4%，满足车端毫秒级实时约束',
        subtitle: '在 KITTI 与 nuScenes 公开自动驾驶数据集上的综合评估表现',
        outlineContent: '在 KITTI 与 nuScenes 两套公开数据集的初步验证显示：物理欺骗攻击检测召回率达到 96.4%（较基线提升 11.2%），自然雨雾与遮挡场景下的误报率压低至 1.8%，单帧推理延迟低于 15 ms，可满足 10Hz 车端边缘算力实时部署要求。',
        bullets: [
          '物理欺骗攻击检测召回率达 96.4%，较基线方法显著降低漏检风险',
          '正常雨雾与遮挡场景下的误报率压低至 1.8%',
          '单帧推理延迟低于 15 ms，可部署于车端边缘算力平台'
        ],
        metrics: [
          { label: '攻击检测召回率', value: '96.4%', delta: '+11.2% vs Baseline', trend: 'up', barPercent: 96 },
          { label: '自然遮挡误报率', value: '1.8%', delta: '-4.7% 显著压低', trend: 'up', barPercent: 18 },
          { label: '车端单帧延迟', value: '<15ms', delta: '满足 10Hz 实时性', trend: 'flat', barPercent: 85 },
          { label: '验证数据集', value: '2 套', delta: 'KITTI & nuScenes', trend: 'flat', barPercent: 100 }
        ],
        visualHint: '上下复合数据版式：上方 4 列大字号指标卡集中放大核心实验数值，下方左半区配横向比例进度条直观看清量级差，右半区以细竖线分隔排布结论摘要。',
        sourceTimestampSec: 59,
        speakerNotes: '对应录音 00:59-01:18：展示当前已验证的核心指标，正式答辩前补入 Orin-X 精确毫秒数据。',
        editorMode: 'smart'
      },
      {
        id: 'aslide-5',
        logicType: 'action_items',
        layoutVariant: 'action_table',
        title: '开题前冲刺计划与任务清单',
        subtitle: '补齐车端实测与受损恢复模块验证，确保答辩论据完备',
        outlineContent: '答辩前两项冲刺任务：小李于 2027年1月8日前补测车端 Orin-X 精确单帧耗时与消融实验曲线；小付于 2027年1月12日前完成受损点云几何恢复对比可视化图与全流程答辩演练。',
        bullets: [
          '补测 Orin-X 车端精确单帧延迟与消融实验对比曲线',
          '完善受损区域几何恢复架构示意图与开题模拟演练'
        ],
        actionRows: [
          { id: 'ar1', task: '补充车端 Orin-X 精确单帧耗时与消融实验曲线', owner: '小李', ddl: '2027-01-08', priority: '高' },
          { id: 'ar2', task: '完成受损点云几何恢复对比可视化图与演练', owner: '小付', ddl: '2027-01-12', priority: '高' }
        ],
        visualHint: '极简四列高留白任务表格，深红表头压住版面上沿，表格下方保留充裕留白作为汇报收尾呼吸空间。',
        sourceTimestampSec: 114,
        speakerNotes: '汇报结束，请各位评审老师批评指正。',
        editorMode: 'smart'
      }
    ]
  }
]
