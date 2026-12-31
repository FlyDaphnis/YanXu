import PptxGenJS from 'pptxgenjs'
import type {
  ParsedMasterTemplate,
  SlideIR,
  SupplementalAsset,
  ThemePreset
} from '@/types'

function normalizePptxImageData(dataUrl: string): string {
  if (dataUrl.startsWith('data:image/svg+xml;charset=utf-8,')) {
    const rawSvg = decodeURIComponent(dataUrl.slice('data:image/svg+xml;charset=utf-8,'.length))
    const bytes = new TextEncoder().encode(rawSvg)
    let binary = ''
    bytes.forEach((b) => {
      binary += String.fromCharCode(b)
    })
    return `data:image/svg+xml;base64,${btoa(binary)}`
  }
  return dataUrl
}

function cleanHex(hex: string): string {
  return hex.replace(/^#/, '').toUpperCase()
}

export interface ExportThemeContext {
  bg: string
  surface: string
  primary: string
  accent: string
  text: string
  muted: string
  fontHeading: string
  fontBody: string
  footerText: string
  logoDataUrl?: string
  brandName?: string
}

export function resolveActiveThemeContext(
  theme: ThemePreset,
  master: ParsedMasterTemplate | null
): ExportThemeContext {
  if (master) {
    return {
      bg: master.colors.bg,
      surface: master.colors.surface,
      primary: master.colors.primary,
      accent: master.colors.accent,
      text: master.colors.text,
      muted: master.colors.muted,
      fontHeading: master.fonts.heading || 'Microsoft YaHei',
      fontBody: master.fonts.body || 'Microsoft YaHei',
      footerText: master.footerText,
      logoDataUrl: master.logoDataUrl,
      brandName: master.brandName
    }
  }
  return {
    bg: theme.bg,
    surface: theme.surface,
    primary: theme.primary,
    accent: theme.accent,
    text: theme.text,
    muted: theme.muted,
    fontHeading: theme.fontHeading || 'Microsoft YaHei',
    fontBody: theme.fontBody || 'Microsoft YaHei',
    footerText: '言序 · 语音会议自动生成演示文稿'
  }
}

/**
 * 原生可编辑 .pptx 导出引擎（基于 PptxGenJS）
 * 支持主题与自定义企业母版配色/字体/页脚/Logo 注入、逻辑版式映射与演讲者备注写入
 */
export async function exportSlidesToPptx(
  deckTitle: string,
  slides: SlideIR[],
  theme: ThemePreset,
  master: ParsedMasterTemplate | null,
  assets: SupplementalAsset[]
): Promise<string> {
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_16x9'
  pptx.title = deckTitle
  pptx.author = '言序 Yanxu'

  const ctx = resolveActiveThemeContext(theme, master)
  const bg = cleanHex(ctx.bg)
  const surface = cleanHex(ctx.surface)
  const primary = cleanHex(ctx.primary)
  const accent = cleanHex(ctx.accent)
  const text = cleanHex(ctx.text)
  const muted = cleanHex(ctx.muted)
  const font = ctx.fontBody || 'Microsoft YaHei'

  slides.forEach((s, index) => {
    const slide = pptx.addSlide()
    slide.background = { color: bg }

    // Write real PowerPoint speaker notes with audio timestamp provenance
    if (s.speakerNotes) {
      const tsTag =
        s.sourceTimestampSec !== undefined
          ? `\n\n[原会议录音溯源时间戳: ${Math.floor(s.sourceTimestampSec / 60)
              .toString()
              .padStart(2, '0')}:${Math.floor(s.sourceTimestampSec % 60)
              .toString()
              .padStart(2, '0')}]`
          : ''
      slide.addNotes(`${s.speakerNotes}${tsTag}`)
    }

    // Master logo & top brand stripe on non-cover slides
    if (s.logicType !== 'cover') {
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 10,
        h: 0.08,
        fill: { color: primary },
        line: { color: primary, width: 0 }
      })

      if (ctx.logoDataUrl) {
        try {
          slide.addImage({
            data: ctx.logoDataUrl,
            x: 8.85,
            y: 0.16,
            w: 0.9,
            h: 0.36
          })
        } catch {
          // Fallback to text badge if unsupported image mime
        }
      } else if (ctx.brandName) {
        slide.addText(ctx.brandName, {
          x: 7.4,
          y: 0.18,
          w: 2.3,
          h: 0.28,
          fontSize: 8.5,
          bold: true,
          color: primary,
          align: 'right',
          fontFace: font
        })
      }

      // Title & subtitle header
      slide.addText(s.title, {
        x: 0.55,
        y: 0.28,
        w: 8.4,
        h: 0.55,
        fontSize: 21,
        bold: true,
        color: text,
        fontFace: font
      })

      if (s.subtitle) {
        slide.addText(s.subtitle, {
          x: 0.55,
          y: 0.82,
          w: 8.8,
          h: 0.32,
          fontSize: 11.5,
          color: muted,
          fontFace: font
        })
      }

      // Footer
      slide.addText(ctx.footerText, {
        x: 0.55,
        y: 5.28,
        w: 7.5,
        h: 0.25,
        fontSize: 8.5,
        color: muted,
        fontFace: font
      })
      slide.addText(`${index + 1} / ${slides.length}`, {
        x: 8.6,
        y: 5.28,
        w: 0.85,
        h: 0.25,
        fontSize: 8.5,
        color: muted,
        align: 'right',
        fontFace: font
      })
    }

    // Logic-specific native PPTX layout rendering
    if (s.logicType === 'cover') {
      // Side accent bar
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 0.32,
        h: 5.625,
        fill: { color: primary },
        line: { color: primary, width: 0 }
      })
      slide.addShape(pptx.ShapeType.rect, {
        x: 0.32,
        y: 0,
        w: 0.08,
        h: 5.625,
        fill: { color: accent },
        line: { color: accent, width: 0 }
      })

      if (ctx.brandName) {
        slide.addText(ctx.brandName, {
          x: 0.85,
          y: 0.55,
          w: 6,
          h: 0.35,
          fontSize: 11,
          bold: true,
          color: accent,
          fontFace: font
        })
      }

      const align = s.layoutVariant === 'cover_center' ? 'center' : 'left'
      slide.addText(s.title, {
        x: 0.85,
        y: 1.55,
        w: 8.3,
        h: 1.35,
        fontSize: 32,
        bold: true,
        color: text,
        align,
        fontFace: font
      })

      if (s.subtitle) {
        slide.addText(s.subtitle, {
          x: 0.85,
          y: 2.95,
          w: 8.3,
          h: 0.75,
          fontSize: 15,
          color: muted,
          align,
          fontFace: font
        })
      }

      slide.addText(s.bullets.join('   |   '), {
        x: 0.85,
        y: 4.35,
        w: 8.3,
        h: 0.45,
        fontSize: 12,
        color: primary,
        align,
        fontFace: font
      })
    } else if (s.logicType === 'metrics' && s.metrics && s.metrics.length > 0) {
      const count = Math.min(s.metrics.length, 4)
      const gap = 0.22
      const cardW = (8.9 - gap * (count - 1)) / count
      s.metrics.slice(0, count).forEach((m, i) => {
        const cx = 0.55 + i * (cardW + gap)
        slide.addShape(pptx.ShapeType.roundRect, {
          x: cx,
          y: 1.32,
          w: cardW,
          h: 1.55,
          fill: { color: surface },
          line: { color: accent, width: 1 }
        })
        slide.addText(m.label, {
          x: cx + 0.14,
          y: 1.44,
          w: cardW - 0.28,
          h: 0.32,
          fontSize: 10.5,
          color: muted,
          fontFace: font
        })
        slide.addText(m.value, {
          x: cx + 0.14,
          y: 1.82,
          w: cardW - 0.28,
          h: 0.58,
          fontSize: 26,
          bold: true,
          color: primary,
          fontFace: font
        })
        if (m.delta) {
          slide.addText(m.delta, {
            x: cx + 0.14,
            y: 2.44,
            w: cardW - 0.28,
            h: 0.3,
            fontSize: 9.5,
            bold: true,
            color: accent,
            fontFace: font
          })
        }
      })

      // Lower takeaways box
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.55,
        y: 3.12,
        w: 8.9,
        h: 1.92,
        fill: { color: surface },
        line: { color: surface, width: 0 }
      })
      const bulletRuns = s.bullets.map((b) => ({
        text: `${b}\n`,
        options: { bullet: true, fontSize: 13, color: text, fontFace: font, breakLine: true }
      }))
      slide.addText(bulletRuns, {
        x: 0.8,
        y: 3.28,
        w: 8.4,
        h: 1.65,
        valign: 'top'
      })
    } else if (
      (s.logicType === 'comparison' || s.logicType === 'problem_solution') &&
      (s.leftPoints?.length || s.rightPoints?.length)
    ) {
      // Left box
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.55,
        y: 1.32,
        w: 4.25,
        h: 3.65,
        fill: { color: surface },
        line: { color: 'CBD5E1', width: 1 }
      })
      slide.addText(s.leftTitle || '现状 / 备选方案', {
        x: 0.78,
        y: 1.5,
        w: 3.8,
        h: 0.42,
        fontSize: 14.5,
        bold: true,
        color: text,
        fontFace: font
      })
      slide.addText(
        (s.leftPoints || s.bullets).map((p) => ({
          text: `${p}\n`,
          options: { bullet: true, fontSize: 12.5, color: text, fontFace: font, paraSpaceAfter: 8 }
        })),
        { x: 0.78, y: 2.02, w: 3.8, h: 2.75, valign: 'top' }
      )

      // Right box (accented)
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 5.2,
        y: 1.32,
        w: 4.25,
        h: 3.65,
        fill: { color: surface },
        line: { color: primary, width: 1.5 }
      })
      slide.addText(s.rightTitle || '核心方案 / 拍板结论', {
        x: 5.43,
        y: 1.5,
        w: 3.8,
        h: 0.42,
        fontSize: 14.5,
        bold: true,
        color: primary,
        fontFace: font
      })
      slide.addText(
        (s.rightPoints || s.bullets).map((p) => ({
          text: `${p}\n`,
          options: { bullet: true, fontSize: 12.5, color: text, fontFace: font, paraSpaceAfter: 8 }
        })),
        { x: 5.43, y: 2.02, w: 3.8, h: 2.75, valign: 'top' }
      )
    } else if ((s.logicType === 'process' || s.logicType === 'timeline') && s.steps?.length) {
      const count = Math.min(s.steps.length, 4)
      const gap = 0.22
      const boxW = (8.9 - gap * (count - 1)) / count
      s.steps.slice(0, count).forEach((st, i) => {
        const sx = 0.55 + i * (boxW + gap)
        slide.addShape(pptx.ShapeType.roundRect, {
          x: sx,
          y: 1.55,
          w: boxW,
          h: 3.2,
          fill: { color: surface },
          line: { color: accent, width: 1 }
        })
        slide.addText(st.time || `STEP 0${i + 1}`, {
          x: sx + 0.14,
          y: 1.72,
          w: boxW - 0.28,
          h: 0.3,
          fontSize: 10.5,
          bold: true,
          color: accent,
          fontFace: font
        })
        slide.addText(st.label, {
          x: sx + 0.14,
          y: 2.08,
          w: boxW - 0.28,
          h: 0.55,
          fontSize: 14,
          bold: true,
          color: primary,
          fontFace: font
        })
        slide.addText(st.detail, {
          x: sx + 0.14,
          y: 2.72,
          w: boxW - 0.28,
          h: 1.85,
          fontSize: 11.5,
          color: text,
          valign: 'top',
          fontFace: font
        })
      })
    } else if (s.logicType === 'action_items' && s.actionRows?.length) {
      const rows: PptxGenJS.TableRow[] = [
        [
          { text: '优先级', options: { bold: true, color: 'FFFFFF', fill: { color: primary }, align: 'center' } },
          { text: '核心行动任务', options: { bold: true, color: 'FFFFFF', fill: { color: primary } } },
          { text: '负责人', options: { bold: true, color: 'FFFFFF', fill: { color: primary }, align: 'center' } },
          { text: '截止节点 (DDL)', options: { bold: true, color: 'FFFFFF', fill: { color: primary }, align: 'center' } }
        ],
        ...s.actionRows.map((r) => [
          { text: r.priority, options: { bold: true, color: primary, align: 'center' as const, fill: { color: surface } } },
          { text: r.task, options: { color: text, fill: { color: bg } } },
          { text: r.owner, options: { color: text, align: 'center' as const, fill: { color: bg } } },
          { text: r.ddl, options: { color: r.ddl.includes('TBD') ? 'DC2626' : accent, bold: true, align: 'center' as const, fill: { color: bg } } }
        ])
      ]
      slide.addTable(rows, {
        x: 0.55,
        y: 1.4,
        w: 8.9,
        colW: [1.0, 4.7, 1.5, 1.7],
        fontSize: 12,
        fontFace: font,
        border: { pt: 0.8, color: 'CBD5E1' },
        rowH: 0.62
      })
    } else if (s.logicType === 'image_text') {
      const linked = assets.find((a) => a.id === s.linkedAssetId && a.dataUrl)
      if (linked?.dataUrl) {
        try {
          slide.addImage({
            data: normalizePptxImageData(linked.dataUrl),
            x: 0.55,
            y: 1.38,
            w: 4.3,
            h: 3.45
          })
        } catch {
          // Fallback gracefully if image format unsupported
        }
      } else {
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.55,
          y: 1.38,
          w: 4.3,
          h: 3.45,
          fill: { color: surface },
          line: { color: accent, width: 1 }
        })
        slide.addText(s.visualHint || '视觉素材占位区', {
          x: 0.8,
          y: 2.75,
          w: 3.8,
          h: 0.8,
          align: 'center',
          fontSize: 12,
          color: muted,
          fontFace: font
        })
      }
      slide.addText(
        s.bullets.map((b) => ({
          text: `${b}\n`,
          options: { bullet: true, fontSize: 13.5, color: text, fontFace: font, paraSpaceAfter: 10 }
        })),
        { x: 5.15, y: 1.45, w: 4.3, h: 3.35, valign: 'top' }
      )
    } else {
      // Default key_points cards
      const items = s.bullets.slice(0, 4)
      const count = Math.max(items.length, 1)
      if (count <= 3) {
        const gap = 0.25
        const cardW = (8.9 - gap * (count - 1)) / count
        items.forEach((b, i) => {
          const cx = 0.55 + i * (cardW + gap)
          slide.addShape(pptx.ShapeType.roundRect, {
            x: cx,
            y: 1.42,
            w: cardW,
            h: 3.4,
            fill: { color: surface },
            line: { color: accent, width: 1 }
          })
          slide.addText(`0${i + 1}`, {
            x: cx + 0.18,
            y: 1.6,
            w: 0.7,
            h: 0.4,
            fontSize: 18,
            bold: true,
            color: accent,
            fontFace: font
          })
          slide.addText(b, {
            x: cx + 0.18,
            y: 2.15,
            w: cardW - 0.36,
            h: 2.4,
            fontSize: 13,
            color: text,
            valign: 'top',
            fontFace: font
          })
        })
      } else {
        slide.addText(
          items.map((b) => ({
            text: `${b}\n`,
            options: { bullet: true, fontSize: 14, color: text, fontFace: font, paraSpaceAfter: 12 }
          })),
          { x: 0.65, y: 1.45, w: 8.7, h: 3.4, valign: 'top' }
        )
      }
    }
  })

  const safeName = `${deckTitle.replace(/[\\/:*?"<>|]/g, '_')}_${master ? '母版套壳' : '标准版'}.pptx`
  await pptx.writeFile({ fileName: safeName })
  return safeName
}
