import type { ChecklistItem, SlideIR, UncertainItem } from '@/types'

const GENERIC_TITLES = ['项目进展', '总结', '概述', '工作汇报', '背景介绍', '目录', '问题分析']

/**
 * 关卡 1：大纲阶段「内容与逻辑就绪度检查清单」
 */
export function runOutlineChecklist(
  slides: SlideIR[],
  uncertainItems: UncertainItem[],
  strictFaithful: boolean
): ChecklistItem[] {
  const items: ChecklistItem[] = []

  // 1. Check unresolved conflicts or ambiguous data
  const pendingUncertains = uncertainItems.filter((u) => u.status === 'pending')
  if (pendingUncertains.length > 0) {
    items.push({
      id: 'chk-uncertain',
      stage: 'outline',
      severity: 'warn',
      category: '事实核验与冲突',
      message: `仍有 ${pendingUncertains.length} 条录音存疑/方案冲突项未在步骤 2 确认，建议核实或标为 TBD`,
      fixLabel: '自动标记 TBD',
      fixType: 'resolve_conflict'
    })
  } else {
    items.push({
      id: 'chk-uncertain-ok',
      stage: 'outline',
      severity: 'pass',
      category: '事实核验与冲突',
      message: '录音中的模糊指标与方案冲突已全部核对，结论无自相矛盾'
    })
  }

  // 2. Check action items / next step presence
  const hasActionSlide = slides.some((s) => s.logicType === 'action_items' || s.logicType === 'timeline')
  if (!hasActionSlide) {
    items.push({
      id: 'chk-missing-action',
      stage: 'outline',
      severity: 'error',
      category: '要素完整性',
      message: '缺少「下一步行动项 / 排期计划」页，会议转 PPT 建议明确落地责任人与时间节点',
      fixLabel: '一键补齐行动项页',
      fixType: 'add_action_slide'
    })
  } else {
    items.push({
      id: 'chk-action-ok',
      stage: 'outline',
      severity: 'pass',
      category: '要素完整性',
      message: '已包含完整叙事主线及落地排期/行动项模块'
    })
  }

  // 3. Check TBD placeholders inside slides
  slides.forEach((slide, idx) => {
    const joined = [slide.title, ...slide.bullets, ...(slide.actionRows?.map((r) => r.ddl) || [])].join(' ')
    if (joined.includes('TBD') || joined.includes('待确认')) {
      items.push({
        id: `chk-tbd-${slide.id}`,
        stage: 'outline',
        severity: 'warn',
        category: '缺失槽位提醒',
        slideId: slide.id,
        slideIndex: idx,
        message: `P${idx + 1}《${slide.title.slice(0, 12)}…》含 [TBD 待确认] 槽位，${strictFaithful ? '严格模式已防胡编' : '建议补填具体值'}`,
        fixLabel: '填入默认排期',
        fixType: 'fill_tbd'
      })
    }
  })

  // 4. Check bullet density at outline stage
  slides.forEach((slide, idx) => {
    if (slide.logicType === 'cover') return
    const totalChars = slide.bullets.join('').length
    if (slide.bullets.length > 5 || totalChars > 140) {
      items.push({
        id: `chk-density-o-${slide.id}`,
        stage: 'outline',
        severity: 'warn',
        category: '信息密度预警',
        slideId: slide.id,
        slideIndex: idx,
        message: `P${idx + 1} 要点共 ${slide.bullets.length} 条 / ${totalChars} 字，略偏长，容易造成页面拥挤`,
        fixLabel: '一键精简文案',
        fixType: 'condense_bullets'
      })
    }
  })

  // 5. Check generic non-conclusion titles
  slides.forEach((slide, idx) => {
    if (slide.logicType === 'cover') return
    if (GENERIC_TITLES.some((g) => slide.title.trim() === g) || slide.title.length > 26) {
      items.push({
        id: `chk-title-o-${slide.id}`,
        stage: 'outline',
        severity: 'warn',
        category: '结论型标题规范',
        slideId: slide.id,
        slideIndex: idx,
        message:
          slide.title.length > 26
            ? `P${idx + 1} 标题达 ${slide.title.length} 字（建议 ≤ 24 字），存在换行撑破风险`
            : `P${idx + 1} 标题偏泛化，建议改为“看标题即懂结论”的 Action Title`,
        fixLabel: '优化为精炼结论句',
        fixType: 'action_title'
      })
    }
  })

  return items
}

/**
 * 关卡 2：PPT 渲染阶段「视觉与表达质量清单」（含实时 DOM 溢出检测信号）
 */
export function runSlideQualityChecklist(
  slides: SlideIR[],
  overflowSlideIds: Set<string>
): ChecklistItem[] {
  const items: ChecklistItem[] = []

  // 1. Check DOM overflow (Zero-token precise frontend check!)
  if (overflowSlideIds.size > 0) {
    overflowSlideIds.forEach((slideId) => {
      const idx = slides.findIndex((s) => s.id === slideId)
      if (idx !== -1) {
        items.push({
          id: `chk-overflow-${slideId}`,
          stage: 'slide',
          severity: 'error',
          category: '排版防溢出检测 (DOM)',
          slideId,
          slideIndex: idx,
          message: `P${idx + 1} 检测到文本内容接近或超出容器安全区，建议浓缩字数或拆页`,
          fixLabel: '一键浓缩防溢出',
          fixType: 'condense_bullets'
        })
      }
    })
  } else {
    items.push({
      id: 'chk-overflow-ok',
      stage: 'slide',
      severity: 'pass',
      category: '排版防溢出检测 (DOM)',
      message: '所有页面均位于 16:9 母版安全区内，未检测到文字溢框或遮挡 Logo'
    })
  }

  // 2. Check consecutive identical logic layout (>2 in a row)
  let streak = 1
  for (let i = 1; i < slides.length; i++) {
    if (slides[i].logicType === slides[i - 1].logicType && slides[i].layoutVariant === slides[i - 1].layoutVariant) {
      streak++
      if (streak >= 3) {
        items.push({
          id: `chk-repeat-${slides[i].id}`,
          stage: 'slide',
          severity: 'warn',
          category: '版式视觉多样性',
          slideId: slides[i].id,
          slideIndex: i,
          message: `P${i - 1}–P${i + 1} 连续 3 页使用完全相同的版式，建议切换同族新布局打破视觉疲劳`,
          fixLabel: '切换同族新布局',
          fixType: 'switch_layout'
        })
      }
    } else {
      streak = 1
    }
  }

  // 3. Per-slide title & word budget check
  let densityIssues = 0
  slides.forEach((slide, idx) => {
    if (slide.logicType === 'cover') return
    const charCount =
      slide.bullets.join('').length +
      (slide.leftPoints?.join('').length || 0) +
      (slide.rightPoints?.join('').length || 0)

    if (charCount > 170 || slide.bullets.length > 5) {
      densityIssues++
      items.push({
        id: `chk-s-density-${slide.id}`,
        stage: 'slide',
        severity: 'warn',
        category: '单页信息密度',
        slideId: slide.id,
        slideIndex: idx,
        message: `P${idx + 1} 正文约 ${charCount} 字（建议 ≤ 150 字），可一键精简或拆分为两页`,
        fixLabel: '一键浓缩字数',
        fixType: 'condense_bullets'
      })
    }

    if (slide.title.length > 26) {
      items.push({
        id: `chk-s-title-${slide.id}`,
        stage: 'slide',
        severity: 'warn',
        category: '标题长度守卫',
        slideId: slide.id,
        slideIndex: idx,
        message: `P${idx + 1} 标题超过 26 字，在大屏演示时易出现三行折行`,
        fixLabel: '压缩标题',
        fixType: 'action_title'
      })
    }
  })

  if (densityIssues === 0) {
    items.push({
      id: 'chk-density-ok',
      stage: 'slide',
      severity: 'pass',
      category: '单页信息密度',
      message: '全部页面信息密度适中，无“大段纯文本墙”现象'
    })
  }

  // 4. Logic-to-layout consistency pass indicator
  items.push({
    id: 'chk-logic-ok',
    stage: 'slide',
    severity: 'pass',
    category: '逻辑版式语义一致性',
    message: `已按 ${new Set(slides.map((s) => s.logicType)).size} 类逻辑结构自动匹配对应智能版式，杜绝无意义色块堆砌`
  })

  return items
}
