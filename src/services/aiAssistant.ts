import { LOGIC_TYPE_META } from '@/data/presets'
import type { ApiConfig, FreeformBlock, SlideIR, SlideLogicType } from '@/types'

export interface AiEditResult {
  reply: string
  updatedSlides: SlideIR[]
  affectedSlideIds: string[]
}

/**
 * 将语义化的智能卡片 SlideIR 编译为 PPTist 自由画布坐标块，
 * 支持用户随时按页解锁进入自由画布微调并可一键恢复智能版式。
 */
export function compileSlideToFreeformBlocks(slide: SlideIR): FreeformBlock[] {
  const blocks: FreeformBlock[] = [
    {
      id: `fb-title-${slide.id}`,
      kind: 'title',
      label: '主标题框',
      content: slide.title,
      x: 4,
      y: 10,
      w: 92,
      h: 16,
      zIndex: 2
    }
  ]

  if (slide.subtitle) {
    blocks.push({
      id: `fb-sub-${slide.id}`,
      kind: 'text',
      label: '副标题说明',
      content: slide.subtitle,
      x: 4,
      y: 28,
      w: 92,
      h: 14,
      zIndex: 2
    })
  }

  if (slide.logicType === 'comparison' || slide.logicType === 'problem_solution') {
    blocks.push(
      {
        id: `fb-left-${slide.id}`,
        kind: 'card',
        label: slide.leftTitle || '左栏区块',
        content: (slide.leftPoints || slide.bullets).map((p) => `• ${p}`).join('\n'),
        x: 4,
        y: 44,
        w: 44,
        h: 50,
        zIndex: 1
      },
      {
        id: `fb-right-${slide.id}`,
        kind: 'card',
        label: slide.rightTitle || '右栏区块',
        content: (slide.rightPoints || slide.bullets).map((p) => `• ${p}`).join('\n'),
        x: 52,
        y: 44,
        w: 44,
        h: 50,
        zIndex: 1
      }
    )
  } else if (slide.logicType === 'metrics' && slide.metrics?.length) {
    const count = Math.min(slide.metrics.length, 4)
    const width = Math.floor(88 / count) - 2
    slide.metrics.slice(0, count).forEach((m, i) => {
      blocks.push({
        id: `fb-m-${i}-${slide.id}`,
        kind: 'card',
        label: m.label,
        content: `${m.value}\n${m.delta || ''}`,
        x: 4 + i * (width + 2),
        y: 44,
        w: width,
        h: 24,
        zIndex: 1
      })
    })
    blocks.push({
      id: `fb-bullets-${slide.id}`,
      kind: 'text',
      label: '核心洞察摘要',
      content: slide.bullets.map((b) => `• ${b}`).join('\n'),
      x: 4,
      y: 70,
      w: 92,
      h: 24,
      zIndex: 1
    })
  } else if ((slide.logicType === 'process' || slide.logicType === 'timeline') && slide.steps?.length) {
    const count = Math.min(slide.steps.length, 4)
    const width = Math.floor(88 / count) - 2
    slide.steps.slice(0, count).forEach((st, i) => {
      blocks.push({
        id: `fb-st-${i}-${slide.id}`,
        kind: 'card',
        label: st.time ? `${st.time} · ${st.label}` : st.label,
        content: st.detail,
        x: 4 + i * (width + 2),
        y: 44,
        w: width,
        h: 49,
        zIndex: 1
      })
    })
  } else {
    slide.bullets.slice(0, 3).forEach((b, i) => {
      const count = Math.min(slide.bullets.length, 3)
      const width = count === 1 ? 92 : Math.floor(88 / count) - 2
      blocks.push({
        id: `fb-b-${i}-${slide.id}`,
        kind: 'card',
        label: `核心要点 0${i + 1}`,
        content: b,
        x: 4 + i * (width + 2),
        y: 44,
        w: width,
        h: 49,
        zIndex: 1
      })
    })
  }

  return blocks
}

function cloneSlides(slides: SlideIR[]): SlideIR[] {
  return JSON.parse(JSON.stringify(slides))
}

/**
 * 大纲页自然对话改纲引擎（支持 Mock 实时规则执行 + 云端 OpenAI 兼容接口预留）
 */
export async function runOutlineChatCommand(
  prompt: string,
  slides: SlideIR[],
  strictFaithful: boolean,
  apiConfig: ApiConfig
): Promise<AiEditResult> {
  // Cloud mode hook (when user supplies real OpenAI-compatible API Key)
  if (apiConfig.mode === 'cloud' && apiConfig.llmApiKey && apiConfig.llmBaseUrl) {
    try {
      const resp = await fetch(`${apiConfig.llmBaseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiConfig.llmApiKey}`
        },
        body: JSON.stringify({
          model: apiConfig.llmFastModel || 'qwen-plus',
          messages: [
            {
              role: 'system',
              content: `你是专业的 PPT 大纲精修助手。严格忠实原文模式=${strictFaithful}。请简明回复你对大纲的修改建议。`
            },
            {
              role: 'user',
              content: `当前大纲标题：${slides.map((s, i) => `P${i + 1}:${s.title}`).join('；')}\n用户要求：${prompt}`
            }
          ]
        })
      })
      if (resp.ok) {
        const json = await resp.json()
        const cloudReply = json.choices?.[0]?.message?.content
        if (cloudReply) {
          // Still apply local structural helper if matched, plus cloud reply
          const local = applyMockOutlineIntent(prompt, slides, strictFaithful)
          return {
            reply: `[云端 API · ${apiConfig.llmFastModel}] ${cloudReply}`,
            updatedSlides: local.updatedSlides,
            affectedSlideIds: local.affectedSlideIds
          }
        }
      }
    } catch {
      // Fallback gracefully to mock engine so prototype never breaks
    }
  }

  await new Promise((r) => setTimeout(r, 420))
  return applyMockOutlineIntent(prompt, slides, strictFaithful)
}

function applyMockOutlineIntent(
  prompt: string,
  slides: SlideIR[],
  strictFaithful: boolean
): AiEditResult {
  const next = cloneSlides(slides)
  const p = prompt.trim()

  // 1. Merge two slides e.g. "合并第3和第4页" or "合并"
  const mergeNums = p.match(/第?\s*(\d+)\s*[、,和与跟-]\s*第?\s*(\d+)\s*页?/)
  if (p.includes('合并') && next.length >= 3) {
    const i1 = mergeNums ? Math.max(1, Math.min(next.length - 1, parseInt(mergeNums[1], 10) - 1)) : 2
    const i2 = mergeNums ? Math.max(1, Math.min(next.length - 1, parseInt(mergeNums[2], 10) - 1)) : Math.min(3, next.length - 1)
    const first = Math.min(i1, i2)
    const second = Math.max(i1, i2)
    if (first !== second && next[first] && next[second]) {
      const a = next[first]
      const b = next[second]
      a.title = `${a.title.slice(0, 12)}与${b.title.slice(0, 10)}`
      a.bullets = [...a.bullets.slice(0, 2), ...b.bullets.slice(0, 2)]
      a.outlineContent = [a.outlineContent || a.bullets.join('；'), b.outlineContent || b.bullets.join('；')].join('\n')
      a.speakerNotes = `${a.speakerNotes}\n${b.speakerNotes}`
      next.splice(second, 1)
      return {
        reply: `已将第 ${first + 1} 页与第 ${second + 1} 页合并为新的 P${first + 1}，并压缩保留了 4 条核心要点，左侧大纲已同步更新。`,
        updatedSlides: next,
        affectedSlideIds: [a.id]
      }
    }
  }

  // 2. Add a risk / Q&A / summary / budget slide
  if (p.includes('增加') || p.includes('新增') || p.includes('加一页') || p.includes('补充')) {
    const isRisk = p.includes('风险') || p.includes('兜底')
    const isSummary = p.includes('总结') || p.includes('致谢')
    const newSlide: SlideIR = {
      id: `slide-ai-${Date.now()}`,
      logicType: isRisk ? 'problem_solution' : isSummary ? 'key_points' : 'timeline',
      layoutVariant: isRisk ? 'ps_arrow' : isSummary ? 'points_cards' : 'timeline_axis',
      title: isRisk
        ? '关键风险识别与应急兜底预案'
        : isSummary
          ? '核心结论回顾与管理层决策请求'
          : '补充议题：阶段重点交付与协同机制',
      subtitle: strictFaithful
        ? '已开启严格忠实原文：仅引用会议已提及风险点，缺失项标为 [TBD]'
        : '基于会议上下文补充的完整风险闭环结构',
      outlineContent: isRisk
        ? '梳理上线前的关键风险与对应兜底预案：通过确定性规则护栏拦截高敏金额误判；3 月全量发布前执行高并发 SLA 压力测试与限流降级；同步明确值班响应与人工坐席快速接管机制。'
        : '收束本次汇报三大核心共识：坚定云端 API 轻量路由加规则护栏路线以控本提效；按 1 至 3 月三阶段验收锁定 78% 拦截率目标；现场确认 3 月灰度窗口与跨团队知识库清洗支持。',
      bullets: isRisk
        ? [
            '政策误判风险：通过确定性规则护栏强制拦截高敏金额表述',
            '高并发响应波动：3 月全量前执行 SLA 压力测试与限流降级',
            strictFaithful ? '应急响应值班表：[TBD 待会后确认]' : '建立首月双周复盘与人工坐席 10 秒快速接管机制'
          ]
        : [
            '结论一：延续轻量云端 API + 规则护栏路线，控本提效',
            '结论二：1–3 月分三阶段验收，锁定 78% 自助拦截率目标',
            '决策请求：确认 3 月全量灰度窗口及跨团队知识库清洗支持'
          ],
      leftTitle: '潜在风险点',
      leftPoints: ['售后复杂条款更新滞后导致召回偏差', '高峰流量冲击导致接口响应超时'],
      rightTitle: '工程与运营兜底预案',
      rightPoints: ['建立 500 条高频条款周度审核与失效自动告警', '多模型 API 故障切换 + 人工坐席一键接管'],
      visualHint: isRisk
        ? '左右 5:1:5 因果映射双栏构图，左侧低饱和灰底呈示风险，右侧主色边框强调应对预案，中轴箭头指引阅读流向。'
        : '三列等宽总结卡片布局，顶部以大号序数建立节奏，卡片四周保持充裕留白收束全局视觉。',
      speakerNotes: '由右侧自然对话助手根据用户指令新增的页面，已同步写入大纲。',
      editorMode: 'smart'
    }
    const insertAt = Math.max(1, next.length - 1)
    next.splice(insertAt, 0, newSlide)
    return {
      reply: `已在第 ${insertAt + 1} 页插入《${newSlide.title}》${strictFaithful ? '（已遵循「严格忠实原文」开关，未脑补无依据数字）' : ''}，你可以继续微调或拖动顺序。`,
      updatedSlides: next,
      affectedSlideIds: [newSlide.id]
    }
  }

  // 3. Condense / shorten text across slides
  if (p.includes('精简') || p.includes('压缩') || p.includes('缩短') || p.includes('字数')) {
    const ids: string[] = []
    next.forEach((s) => {
      if (s.logicType === 'cover') return
      s.bullets = s.bullets.slice(0, 3).map((b) => (b.length > 30 ? `${b.slice(0, 28)}…` : b))
      s.outlineContent = s.bullets.join('；')
      if (s.title.length > 22) s.title = s.title.slice(0, 22)
      ids.push(s.id)
    })
    return {
      reply: `已对全部 ${ids.length} 个内容页执行“高管速览级”精简：每页压缩至 ≤ 3 条核心要点、标题控制在 22 字以内，彻底消除大段文字墙风险。`,
      updatedSlides: next,
      affectedSlideIds: ids
    }
  }

  // 4. Delete a slide
  const delNum = p.match(/删[除去]?\s*第?\s*(\d+)\s*页?/)
  if (p.includes('删') && next.length > 2) {
    const targetIdx = delNum ? Math.max(1, Math.min(next.length - 1, parseInt(delNum[1], 10) - 1)) : next.length - 1
    const removed = next.splice(targetIdx, 1)[0]
    return {
      reply: `已删除原第 ${targetIdx + 1} 页《${removed.title}》，剩余 ${next.length} 页大纲已重新编号。`,
      updatedSlides: next,
      affectedSlideIds: []
    }
  }

  // 5. Convert titles to Action Titles / optimize phrasing
  if (p.includes('标题') || p.includes('结论') || p.includes('优化') || p.includes('高管')) {
    const ids: string[] = []
    next.forEach((s) => {
      if (s.logicType === 'cover') return
      if (!s.title.includes('：') && s.title.length < 18) {
        s.title = `核心结论：${s.title}`
      }
      ids.push(s.id)
    })
    return {
      reply: `已按“结论先行（Action Title）”原则润色全部内容页标题，强化高管一眼看懂重点的阅读节奏。`,
      updatedSlides: next,
      affectedSlideIds: ids
    }
  }

  // Default fallback: refine second slide with user hint
  const target = next[1] || next[0]
  target.bullets = [...target.bullets.slice(0, 3), `已按指令补充聚焦：${p.slice(0, 28)}`]
  return {
    reply: `已理解你的要求「${p}」，并在 P${next.indexOf(target) + 1}《${target.title}》中补充了对应表达。你也可以试试说“合并第3和第4页”、“增加一页风险与兜底”或“精简所有页字数”。`,
    updatedSlides: next,
    affectedSlideIds: [target.id]
  }
}

/**
 * 步骤 6：单页实时 AI 微调指令（支持精简、换逻辑版式、转指标/对比等）
 */
export async function runSingleSlideAiCommand(
  prompt: string,
  slide: SlideIR
): Promise<{ reply: string; updatedSlide: SlideIR }> {
  await new Promise((r) => setTimeout(r, 340))
  const copy: SlideIR = JSON.parse(JSON.stringify(slide))
  const p = prompt.trim()

  if (p.includes('精简') || p.includes('压缩') || p.includes('瘦身')) {
    copy.bullets = copy.bullets.slice(0, 3).map((b) => (b.length > 26 ? `${b.slice(0, 24)}…` : b))
    if (copy.leftPoints) copy.leftPoints = copy.leftPoints.slice(0, 3).map((b) => (b.length > 24 ? `${b.slice(0, 22)}…` : b))
    if (copy.rightPoints) copy.rightPoints = copy.rightPoints.slice(0, 3).map((b) => (b.length > 24 ? `${b.slice(0, 22)}…` : b))
    if (copy.title.length > 22) copy.title = copy.title.slice(0, 22)
    return {
      reply: '已精简本页文案密度，保留最高信息量短句并确保完全处于母版安全区内。',
      updatedSlide: copy
    }
  }

  if (p.includes('布局') || p.includes('版式') || p.includes('换一个')) {
    const variants = LOGIC_TYPE_META[copy.logicType].variants
    const currIdx = variants.findIndex((v) => v.id === copy.layoutVariant)
    const nextVar = variants[(currIdx + 1) % variants.length]
    copy.layoutVariant = nextVar.id
    return {
      reply: `已保持「${LOGIC_TYPE_META[copy.logicType].label}」逻辑语义不变，切换为同族版式【${nextVar.name}】。`,
      updatedSlide: copy
    }
  }

  if (p.includes('对比') || p.includes('双栏')) {
    copy.logicType = 'comparison'
    copy.layoutVariant = 'compare_columns'
    if (!copy.leftPoints?.length) {
      copy.leftTitle = '现状与挑战'
      copy.leftPoints = copy.bullets.slice(0, 2)
      copy.rightTitle = '目标与突破'
      copy.rightPoints = copy.bullets.slice(2).length ? copy.bullets.slice(2) : ['通过标准化流程与规则护栏显著提效']
    }
    return {
      reply: '已将本页重排为【双栏对比】逻辑版式，左右呼应呈现核心差异。',
      updatedSlide: copy
    }
  }

  if (p.includes('指标') || p.includes('数据') || p.includes('KPI')) {
    copy.logicType = 'metrics'
    copy.layoutVariant = 'metrics_kpi_chart'
    if (!copy.metrics?.length) {
      copy.metrics = [
        { label: '核心达成率', value: '96%', delta: '+18% 提升', trend: 'up', barPercent: 96 },
        { label: '成本压降', value: '-40%', delta: '云端轻量路由', trend: 'up', barPercent: 80 },
        { label: '响应提速', value: '34%', delta: '体验显著改善', trend: 'up', barPercent: 72 }
      ]
    }
    return {
      reply: '已将本页切换为【KPI 核心指标 + 对比柱图】版式，突出量化成果。',
      updatedSlide: copy
    }
  }

  if (p.includes('时间轴') || p.includes('排期')) {
    copy.logicType = 'timeline'
    copy.layoutVariant = 'timeline_axis'
    if (!copy.steps?.length) {
      copy.steps = copy.bullets.slice(0, 3).map((b, i) => ({
        time: `阶段 0${i + 1}`,
        label: b.slice(0, 10),
        detail: b
      }))
    }
    return {
      reply: '已按时间推进逻辑重构为【横向里程碑时间轴】版式。',
      updatedSlide: copy
    }
  }

  // Generic point enhancement
  copy.bullets.push(`AI 补充聚焦：${p.slice(0, 30)}`)
  return {
    reply: `已根据指令「${p}」更新本页内容并自动重新对齐版式。`,
    updatedSlide: copy
  }
}

export function createDefaultSlideByLogic(logicType: SlideLogicType, index: number): SlideIR {
  const firstVariant = LOGIC_TYPE_META[logicType].variants[0].id
  const visualMap: Record<SlideLogicType, string> = {
    cover: '非对称留白构图，大字重主标题建立视觉重心，底部细分割线收束元信息。',
    key_points: '三列等宽卡片均分画布，顶部以大号序数锚定视线，保留充裕留白避免拥挤。',
    comparison: '左右对称强弱对比双栏，左栏低饱和浅灰弱化，右栏以主色边框强化焦点。',
    process: '横向等分线性节点卡片，顶部编号胶囊串联顺序，保持等距留白与统一行高。',
    timeline: '贯穿式水平细轴线串联阶段里程碑，顶部时间胶囊形成清晰视觉节拍。',
    metrics: '上 4 列大字号 KPI 数字卡放大视觉锚点，下区以横向比例条图辅以精炼解读。',
    problem_solution: '5:1:5 左右因果映射布局，中轴单向箭头连接左栏诊断与右栏方案。',
    action_items: '高可读性四列斑马纹表格，深底白字表头压顶，仅对高优与异常项使用强调色。',
    image_text: '左右 1:1 黄金图文分割，左侧大图完整展示视觉素材，右侧竖排精简解读块。'
  }
  return {
    id: `slide-new-${Date.now()}-${index}`,
    logicType,
    layoutVariant: firstVariant,
    title: `新增第 ${index} 页：${LOGIC_TYPE_META[logicType].label}`,
    subtitle: '点击任意文字原地编辑，或使用右侧 AI 助手自动润色',
    outlineContent: '概括本页核心业务结论，补充关键支撑数据与会议共识，并明确后续落地动作。',
    bullets: ['核心要点一：概括本页最重要的业务结论', '核心要点二：补充支撑数据或会议共识', '核心要点三：明确后续落地动作'],
    leftTitle: '对比维度 A / 现状痛点',
    leftPoints: ['痛点一：人工整理耗时且易遗漏细节', '痛点二：传统模板排版呆板无逻辑'],
    rightTitle: '对比维度 B / 解决方案',
    rightPoints: ['方案一：会议录音一键转写并字音溯源', '方案二：逻辑驱动智能版式自动对齐'],
    steps: [
      { time: '阶段 1', label: '方案对齐', detail: '确认核心目标、范围与约束规则' },
      { time: '阶段 2', label: '研发交付', detail: '完成核心模块开发与内测验证' },
      { time: '阶段 3', label: '灰度上线', detail: '全量发布并验收关键业务指标' }
    ],
    metrics: [
      { label: '效率提升', value: '68%', delta: '+26pp', trend: 'up', barPercent: 68 },
      { label: '成本下降', value: '-40%', delta: '轻量云端 API', trend: 'up', barPercent: 80 },
      { label: '满意度', value: '4.8/5', delta: '持续领先', trend: 'up', barPercent: 95 }
    ],
    actionRows: [
      { id: `nr-${Date.now()}-1`, task: '确认关键交付物与评审节点', owner: '产品负责', ddl: '2027-01-20', priority: '高' },
      { id: `nr-${Date.now()}-2`, task: '完成核心指标复核与汇报演练', owner: '研发负责', ddl: '2027-01-28', priority: '中' }
    ],
    visualHint: visualMap[logicType],
    speakerNotes: '此页为手动新增页，可在底部编辑演讲者口播备注。',
    editorMode: 'smart'
  }
}
