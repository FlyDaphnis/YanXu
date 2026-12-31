import type { MeetingMinutes, PreferenceRound, UncertainItem } from '@/types'

export const GOAL_PRESETS = [
  { id: 'exec_decision', label: '管理层汇报与拍板决策' },
  { id: 'retro_plan', label: '项目复盘与下阶段排期' },
  { id: 'tech_defense', label: '学术开题 / 技术方案评审' },
  { id: 'client_pitch', label: '客户方案宣讲与提案' },
  { id: 'team_sync', label: '团队内部对齐与分工' }
]

/**
 * 根据「用户目的 + 会议摘要 + 已有追问轮次 + 存疑缺口」动态生成下一轮追问。
 * 最多 3 轮自动收敛，不陷入无休止对话。
 */
export function buildNextPreferenceRound(
  roundNumber: number,
  goalText: string,
  minutes: MeetingMinutes,
  uncertainItems: UncertainItem[],
  previousRounds: PreferenceRound[]
): PreferenceRound | null {
  const g = goalText.trim()
  const isAcademic =
    g.includes('学术') || g.includes('答辩') || g.includes('技术') || minutes.title.includes('激光雷达')
  const isClient = g.includes('客户') || g.includes('宣讲') || g.includes('提案')
  const isTeam = g.includes('团队') || g.includes('内部') || g.includes('对齐')

  const pendingUncertains = uncertainItems.filter((u) => u.status === 'pending')
  const topKeywords = minutes.keywords.slice(0, 3).join('、')

  if (roundNumber === 1) {
    if (isAcademic) {
      return {
        id: `pref-r1-${Date.now()}`,
        roundNumber: 1,
        aiReasoning: `结合会议摘要（已提取「${topKeywords}」）与「${g}」目标，先确认评审受众与重点篇幅分配：`,
        questions: [
          {
            id: 'pr1-audience',
            question: '评审或听众主要由哪类背景构成？',
            whyItMatters: '决定背景铺垫深浅、公式细节比例与专业术语密度。',
            options: ['同领域专家（侧重方法创新与实验严谨性）', '跨学科评审（侧重应用场景与问题价值）', '工程/行业专家（侧重车端实时性与落地）'],
            selected: [],
            customText: ''
          },
          {
            id: 'pr1-focus',
            question: '你最希望重点强化哪个核心环节？',
            whyItMatters: '决定各章节的页数权重和视觉重心。',
            options: ['核心防御/算法创新与受损恢复闭环', '公开数据集实验指标与消融对比', '研究动机与现有学术空白论证'],
            selected: [],
            customText: ''
          }
        ],
        attachedAssetIds: [],
        completed: false
      }
    }

    if (isClient) {
      return {
        id: `pref-r1-${Date.now()}`,
        roundNumber: 1,
        aiReasoning: `基于会议摘要与「${g}」目标，对外提案需要剥离内部试错细节、突出客户价值，先确认以下两项：`,
        questions: [
          {
            id: 'pr1-client-role',
            question: '本次面向客户哪一角色宣讲？',
            whyItMatters: '决定方案偏向商业 ROI 还是架构部署与安全性。',
            options: ['业务决策人（重效果指标、降本增效）', '技术/IT 评估团队（重架构安全与接入成本）', '双方联合项目组（重落地排期与交付保障）'],
            selected: [],
            customText: ''
          },
          {
            id: 'pr1-desensitize',
            question: '会议里的内部数字与备选废案如何处理？',
            whyItMatters: '避免对外宣讲暴露内部敏感预算或未公开争议。',
            options: ['脱敏处理，仅展示对外可用指标与最终方案', '保留完整前后对比数据增强说服力', '隐藏预算金额，保留百分比提效数据'],
            selected: [],
            customText: ''
          }
        ],
        attachedAssetIds: [],
        completed: false
      }
    }

    if (isTeam) {
      return {
        id: `pref-r1-${Date.now()}`,
        roundNumber: 1,
        aiReasoning: `基于会议摘要（${topKeywords}）与「${g}」目标，团队同步需聚焦共识与分工，先确认：`,
        questions: [
          {
            id: 'pr1-team-focus',
            question: '这份材料在团队内主要承担什么作用？',
            whyItMatters: '决定是偏向精炼行动清单还是详细方案拆解。',
            options: ['快速对齐结论与责任人/DDL', '拆解技术执行链路与接口依赖', '同步季度复盘教训与下阶段风险预案'],
            selected: [],
            customText: ''
          }
        ],
        attachedAssetIds: [],
        completed: false
      }
    }

    // Default: Management Report / Project Retro
    return {
      id: `pref-r1-${Date.now()}`,
      roundNumber: 1,
      aiReasoning: `结合会议摘要（已掌握「${topKeywords}」）与「${g}」目标，需先明确汇报受众重心与核心说服路径：`,
      questions: [
        {
          id: 'pr1-audience',
          question: '汇报对象最关心哪类信息？',
          whyItMatters: '决定开篇结论角度与技术细节的取舍。',
          options: ['ROI 与成本收益（为何选云端 API 放弃自研）', '业务核心成果（拦截率与满意度突破）', '下阶段执行确定性与风险兜底'],
          selected: [],
          customText: ''
        },
        {
          id: 'pr1-conflict',
          question: '会议中被否决的旧方案（私有自研微调）是否需要呈现在 PPT 中？',
          whyItMatters: '决定是否保留「双栏方案对比」页来论证决策合理性。',
          options: ['保留作为对比项，凸显最终方案的省钱与提速优势', '不展示废案，直接讲最终拍板方案'],
          selected: [],
          customText: ''
        }
      ],
      attachedAssetIds: [],
      completed: false
    }
  }

  if (roundNumber === 2) {
    const gapHint =
      pendingUncertains.length > 0
        ? `另外检测到录音中仍有 ${pendingUncertains.length} 处未定稿信息，可在下方补充或附带相关文档/数据表：`
        : '信息主线已基本清晰，最后确认汇报节奏与证据形式即可生成大纲：'

    const prevAnswerSummary = previousRounds[0]?.questions
      .map((q) => q.selected[0] || q.customText)
      .filter(Boolean)
      .join('；')

    return {
      id: `pref-r2-${Date.now()}`,
      roundNumber: 2,
      aiReasoning: `${prevAnswerSummary ? `已记录你的侧重点（${prevAnswerSummary.slice(0, 36)}）。` : ''}${gapHint}`,
      questions: [
        {
          id: 'pr2-duration',
          question: '预计汇报时长与目标页数范围？',
          whyItMatters: '决定信息压缩密度与拆分粒度。',
          options: ['3–5 分钟（精简 6 页左右）', '8–12 分钟（标准 7–12 页）', '15–25 分钟（详讲 15 页以上）'],
          selected: ['8–12 分钟（标准 7–12 页）'],
          customText: ''
        },
        {
          id: 'pr2-evidence',
          question: '希望优先用哪类视觉证据增强说服力？（可顺手上传对应图片或数据文件）',
          whyItMatters: '决定大纲中每页的逻辑类型分配与呈现方式建议。',
          multiSelect: true,
          options: ['大字号 KPI 指标卡与对比条图', '方案对比矩阵 / 痛点解法映射', '系统流程/架构图（可附真实图片）', '里程碑时间轴与待办责任表'],
          selected: ['大字号 KPI 指标卡与对比条图', '里程碑时间轴与待办责任表'],
          customText: ''
        }
      ],
      attachedAssetIds: [],
      completed: false
    }
  }

  // Round 3: Only if user still has unresolved missing info or explicitly wants deeper check
  if (roundNumber === 3 && pendingUncertains.length > 0) {
    return {
      id: `pref-r3-${Date.now()}`,
      roundNumber: 3,
      aiReasoning: `最后一轮查漏补缺：针对录音中尚未明确的细节「${pendingUncertains[0].title}」，希望如何写入大纲？`,
      questions: [
        {
          id: 'pr3-gap',
          question: pendingUncertains[0].title,
          whyItMatters: '避免大纲出现无依据数字或遗漏关键截止时间。',
          options: [...(pendingUncertains[0].options || []), '标记为 [TBD 待确认]，绝不脑补'],
          selected: [],
          customText: ''
        }
      ],
      attachedAssetIds: [],
      completed: false
    }
  }

  return null
}

/**
 * 生成一张内置的高清矢量 SVG 示例架构图 Data URL，
 * 方便原型评审时即使手头没有本地图片也能一键体验绑定进大纲和 PPT 画布。
 */
export function createSampleDiagramDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">
    <rect width="800" height="480" fill="#F8FAFC" rx="16"/>
    <text x="40" y="54" font-family="PingFang SC, sans-serif" font-size="22" font-weight="700" fill="#0F172A">智能客服分层路由与防幻觉护栏架构图</text>
    <text x="40" y="80" font-family="PingFang SC, sans-serif" font-size="13" fill="#64748B">Cloud API Routing + Deterministic Policy Guardrail</text>
    <rect x="40" y="120" width="150" height="96" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
    <text x="115" y="162" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="15" font-weight="700" fill="#0F172A">用户多轮对话</text>
    <text x="115" y="188" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="12" fill="#64748B">意图识别 &amp; 状态机</text>
    <path d="M190 168 L238 168" stroke="#2563EB" stroke-width="2.5" fill="none"/>
    <polygon points="238,162 250,168 238,174" fill="#2563EB"/>
    <rect x="252" y="108" width="190" height="54" rx="10" fill="#EFF6FF" stroke="#3B82F6" stroke-width="2"/>
    <text x="347" y="139" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="14" font-weight="700" fill="#1D4ED8">快模型 API（常规咨询）</text>
    <rect x="252" y="176" width="190" height="54" rx="10" fill="#EEF2FF" stroke="#4F46E5" stroke-width="2"/>
    <text x="347" y="207" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="14" font-weight="700" fill="#3730A3">强推理 API（复杂售后）</text>
    <path d="M442 135 L492 168" stroke="#2563EB" stroke-width="2" fill="none"/>
    <path d="M442 203 L492 168" stroke="#4F46E5" stroke-width="2" fill="none"/>
    <rect x="496" y="114" width="264" height="112" rx="12" fill="#0F2C59"/>
    <text x="628" y="154" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="16" font-weight="700" fill="#FFFFFF">确定性政策规则护栏</text>
    <text x="628" y="182" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="12" fill="#93C5FD">校验退款金额 / 时效 / 权限口径</text>
    <text x="628" y="204" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="12" fill="#38BDF8">拦截幻觉 · 低置信度转人工</text>
    <rect x="40" y="280" width="720" height="140" rx="14" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
    <text x="72" y="318" font-family="PingFang SC, sans-serif" font-size="15" font-weight="700" fill="#0F172A">核心指标对比（Q4 实测 vs Q1 目标）</text>
    <text x="72" y="356" font-family="PingFang SC, sans-serif" font-size="13" fill="#475569">工单自助拦截率</text>
    <rect x="200" y="343" width="340" height="16" rx="8" fill="#E2E8F0"/>
    <rect x="200" y="343" width="265" height="16" rx="8" fill="#2563EB"/>
    <text x="556" y="356" font-family="PingFang SC, sans-serif" font-size="13" font-weight="700" fill="#1E3A8A">68% → 78%</text>
    <text x="72" y="394" font-family="PingFang SC, sans-serif" font-size="13" fill="#475569">单次模型调用成本</text>
    <rect x="200" y="381" width="340" height="16" rx="8" fill="#E2E8F0"/>
    <rect x="200" y="381" width="204" height="16" rx="8" fill="#0EA5E9"/>
    <text x="556" y="394" font-family="PingFang SC, sans-serif" font-size="13" font-weight="700" fill="#0369A1">压降 40%</text>
  </svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
