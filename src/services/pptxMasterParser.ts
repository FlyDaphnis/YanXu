import JSZip from 'jszip'
import type { ParsedMasterTemplate } from '@/types'

function extractTagHex(xml: string, tagName: string): string | null {
  const blockRegex = new RegExp(`<a:${tagName}[^>]*>([\\s\\S]*?)<\\/a:${tagName}>`, 'i')
  const blockMatch = xml.match(blockRegex)
  if (!blockMatch) return null
  const inner = blockMatch[1]
  const srgb = inner.match(/<a:srgbClr[^>]*val="([0-9A-Fa-f]{6})"/i)
  if (srgb) return `#${srgb[1].toUpperCase()}`
  const sys = inner.match(/<a:sysClr[^>]*lastClr="([0-9A-Fa-f]{6})"/i)
  if (sys) return `#${sys[1].toUpperCase()}`
  return null
}

function inferLayoutRole(name: string, idx: number): string {
  const lower = name.toLowerCase()
  if (lower.includes('title slide') || lower.includes('封面') || idx === 0) return '封面页'
  if (lower.includes('section') || lower.includes('章节') || lower.includes('目录')) return '目录/过渡'
  if (lower.includes('two') || lower.includes('comparison') || lower.includes('对比') || lower.includes('双栏')) {
    return '左右对比 / 痛点方案'
  }
  if (lower.includes('picture') || lower.includes('图') || lower.includes('media')) return '图文阐述'
  if (lower.includes('blank') || lower.includes('空白')) return '自由安全区 / 逻辑组件'
  return '总分论点 / 通用内容'
}

/**
 * 真实客户端 .pptx 母版解析器：
 * 利用 JSZip 读取 ppt/theme/theme1.xml 与 ppt/slideLayouts/*.xml，
 * 自动提取真实企业母版的主题色、字体族、版式结构与首张媒体 Logo。
 */
export async function parsePptxMasterFile(file: File): Promise<ParsedMasterTemplate> {
  const zip = await JSZip.loadAsync(file)

  let primary = '#1E3A8A'
  let accent = '#2563EB'
  let bg = '#FFFFFF'
  let text = '#0F172A'
  let muted = '#64748B'
  let surface = '#F1F5F9'
  const palette: string[] = []
  let headingFont = 'PingFang SC'
  let bodyFont = 'PingFang SC'

  const themeFile = zip.file('ppt/theme/theme1.xml')
  if (themeFile) {
    const themeXml = await themeFile.async('string')
    const dk1 = extractTagHex(themeXml, 'dk1')
    const lt1 = extractTagHex(themeXml, 'lt1')
    const dk2 = extractTagHex(themeXml, 'dk2')
    const lt2 = extractTagHex(themeXml, 'lt2')
    const acc1 = extractTagHex(themeXml, 'accent1')
    const acc2 = extractTagHex(themeXml, 'accent2')
    const acc3 = extractTagHex(themeXml, 'accent3')
    const acc4 = extractTagHex(themeXml, 'accent4')

    if (acc1) primary = acc1
    else if (dk2) primary = dk2

    if (acc2) accent = acc2
    else if (acc3) accent = acc3

    if (lt1) bg = lt1
    if (lt2) surface = lt2
    if (dk1) text = dk1

    ;[primary, accent, acc3, acc4, surface, text].forEach((c) => {
      if (c && !palette.includes(c)) palette.push(c)
    })

    const majorFontMatch = themeXml.match(/<a:majorFont>[\s\S]*?<a:ea[^>]*typeface="([^"]+)"|<a:majorFont>[\s\S]*?<a:latin[^>]*typeface="([^"]+)"/i)
    const minorFontMatch = themeXml.match(/<a:minorFont>[\s\S]*?<a:ea[^>]*typeface="([^"]+)"|<a:minorFont>[\s\S]*?<a:latin[^>]*typeface="([^"]+)"/i)
    if (majorFontMatch) headingFont = majorFontMatch[1] || majorFontMatch[2] || headingFont
    if (minorFontMatch) bodyFont = minorFontMatch[1] || minorFontMatch[2] || bodyFont
  }

  if (palette.length < 4) {
    palette.splice(0, palette.length, primary, accent, surface, '#94A3B8', text)
  }

  // Scan slideLayouts
  const layoutEntries = Object.keys(zip.files)
    .filter((p) => /^ppt\/slideLayouts\/slideLayout\d+\.xml$/i.test(p))
    .sort((a, b) => {
      const na = parseInt(a.match(/(\d+)/)?.[1] || '0', 10)
      const nb = parseInt(b.match(/(\d+)/)?.[1] || '0', 10)
      return na - nb
    })

  const detectedLayouts: ParsedMasterTemplate['detectedLayouts'] = []
  for (let i = 0; i < Math.min(layoutEntries.length, 8); i++) {
    const xml = await zip.files[layoutEntries[i]].async('string')
    const nameMatch = xml.match(/<p:cSld[^>]*name="([^"]+)"/i)
    const rawName = nameMatch?.[1] || `母版版式 ${i + 1}`
    detectedLayouts.push({
      name: rawName,
      role: inferLayoutRole(rawName, i),
      mapped: true
    })
  }

  if (detectedLayouts.length === 0) {
    detectedLayouts.push(
      { name: '默认封面版式', role: '封面页', mapped: true },
      { name: '默认正文版式', role: '通用内容安全区', mapped: true }
    )
  }

  // Try extracting a small logo image from ppt/media if present
  let logoDataUrl: string | undefined
  const mediaFiles = Object.keys(zip.files).filter((p) =>
    /^ppt\/media\/.*\.(png|jpg|jpeg|svg)$/i.test(p)
  )
  if (mediaFiles.length > 0) {
    const firstMedia = zip.files[mediaFiles[0]]
    const b64 = await firstMedia.async('base64')
    const ext = mediaFiles[0].split('.').pop()?.toLowerCase() || 'png'
    const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'jpg' ? 'image/jpeg' : `image/${ext}`
    if (b64.length < 300000) {
      logoDataUrl = `data:${mime};base64,${b64}`
    }
  }

  const cleanBrand = file.name.replace(/\.(pptx|potx)$/i, '')

  return {
    id: `master-${Date.now()}`,
    fileName: file.name,
    brandName: cleanBrand,
    colors: {
      primary,
      accent,
      bg,
      surface,
      text,
      muted,
      palette
    },
    fonts: {
      heading: headingFont,
      body: bodyFont
    },
    detectedLayouts,
    logoDataUrl,
    footerText: `${cleanBrand} · 自动套壳母版`
  }
}
