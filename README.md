# 言序（Yanxu）— 语音会议自动生成可编辑 PPT 工作台

> 把口语化、多发言人、含信息缺口的会议录音，转化为**逻辑严密、事实可溯源、原生可编辑且支持自定义 `.pptx` 母版套壳**的演示文稿。

---

## 核心特性

- **双通道音频接入**：支持导入本地音视频（`MP3 / M4A / WAV / MP4 / WebM`）或浏览器端实时录音（麦克风 / 线上会议标签页音频），支持会前专有名词热词预填与边录边标重点。
- **飞书妙记级转写校准**：字音同步点击定位原声、发言人行内改名与角色加权（决策者拍板优先）、疑似误听一键全稿批量替换、AI 自动识别模糊数据与前后方案冲突。
- **目标驱动的多轮偏好追问**：先回答“拿这段材料做什么”，AI 再结合会议摘要判断信息缺口，动态发起 2–3 轮聚焦追问并支持中途附带补充材料。
- **全局「参考材料」抽屉**：顶栏常驻统一入口，管理图片、PDF、Word 与 Excel；无缝打通偏好追问、大纲绑定与 PPT 画布插入三大场景。
- **三段式大纲 + 浅色自然对话**：每页拆清「标题 / 整块大纲内容 / 纯视觉传达呈现方式」，配合关卡 1 内容质检清单与「严格忠实原文（防脑补）」开关。
- **逻辑驱动双模编辑 + `.pptx` 母版套壳**：
  - 默认「智能卡片模式」：9 类内容逻辑映射到同族版式（拒绝无意义色块），自带 10ms 零成本浏览器 DOM 防溢出监测；
  - 单页可随时解锁切换「自由画布（`PPTist` 挂载位）」微调坐标，并支持一键恢复；
  - 右侧「样式」面板支持内置主题切换与**上传个人/公司 `.pptx` 母版**（实时解析配色、字体与版式）套壳，一键导出原生可编辑 `.pptx`（含 PowerPoint 演讲备注）。

---

## 界面预览

### 1. 目标驱动多轮偏好追问（Step 4）
先明确使用目的，AI 对照会议摘要分轮补齐缺口，已完成轮次自动折叠，可随时顺手上传或引用参考材料。

![Step 4 偏好](./docs/images/step4_preferences.png)

### 2. 项目管理顶栏 + 三段式大纲与浅色对话（Step 5）
顶栏支持多项目切换、行内重命名、新建与本地持久化保存；大纲区通栏无缝分栏，每页聚焦「标题 / 大纲内容 / 纯视觉呈现方式」。

![Step 5 大纲](./docs/images/step5_outline_chat.png)

### 3. 智能卡片 ⇄ 自由画布 + `.pptx` 母版与参考图渲染（Step 6）
右侧「样式」面板集成内置主题、自定义 `.pptx` 母版上传套壳与配图风格；画布原生呈现绑定的真实架构图并实时同步缩略图与演讲备注。

![Step 6 幻灯片](./docs/images/step6_slide_editor.png)

### 4. 全屏演示与原生 `.pptx` 导出（Step 7）
统一 `960×540` 比例自适应整套预览，支持直接下载原生可编辑 `.pptx`、导出 PDF、会议纪要 Markdown 及结构化 `SlideIR` JSON。

![Step 7 导出](./docs/images/step7_export_grid.png)

---

## 系统架构（纯云端 API 轻量架构）

```mermaid
flowchart LR
    FE["Web 前端 (Vue 3.5 + TS + Pinia)\nAudioWorklet 16kHz PCM · 960x540 智能画布 / PPTist"]
    BE["轻量单体后端 (Python FastAPI)\nWSS 语音代理 · SSE AI 网关 · MarkItDown · python-pptx"]
    ASR["云端 ASR\n阿里云百炼 Paraformer / 通义听悟"]
    LLM["OpenAI 兼容 LLM 双模型路由\n强推理 + 低延迟快模型"]
    OSS["对象存储 (OSS / R2) + PostgreSQL / SQLite"]

    FE <--> BE
    FE -- "Presigned URL 直传" --> OSS
    BE <--> ASR
    BE <--> LLM
    BE <--> OSS
```

---

## 快速本地启动与打包

环境要求：Node.js `>= 18`

```bash
# 1. 克隆仓库并安装依赖
git clone https://github.com/FlyDaphnis/YanXu.git
cd YanXu
npm install

# 2. 启动本地开发服务（内置 2 套真实中文会议演示案例，零 Key 开箱体验）
npm run dev

# 3. 生产环境类型检查与打包构建（输出至 dist/）
npm run build
npm run preview
```

启动后访问 `http://127.0.0.1:5173/` 即可体验完整 7 步流程、客户端 `.pptx` 母版 XML 解析、多项目 `localStorage` 持久化以及原生 `.pptx` 文件下载。

### 环境变量配置（对接云端 API）
复制 `.env.example` 为 `.env.local`，按需填入阿里云通义听悟/百炼 ASR 与 OpenAI 兼容大模型接口（也可在页面右上角设置按钮中直接配置）：

```bash
cp .env.example .env.local
```

---

## 目录结构

```text
voice-to-ppt/
├── docs/images/                      # 原型实机截图素材
├── src/
│   ├── components/
│   │   ├── TopNavStepper.vue         # 顶栏多项目管理 + 全局参考材料入口 + 7 步导航
│   │   ├── ReferenceMaterialsDrawer.vue  # 全局参考材料抽屉（图片/文档/表格）
│   │   ├── SlideCanvasRenderer.vue   # 960×540 自适应渲染器 + DOM 溢出监测 + 自由画布
│   │   ├── ContentSkeleton.vue       # 贴合内容的 4 类骨架屏
│   │   ├── InfoTooltip.vue           # 默认隐藏的 i 提示气泡
│   │   ├── ApiConfigModal.vue        # 云端 API 与演示案例设置
│   │   └── steps/                    # Step 1–7 完整业务页面组件
│   ├── services/
│   │   ├── preferenceEngine.ts       # 目标驱动多轮追问引擎与示例架构图
│   │   ├── aiAssistant.ts            # 大纲对话 / 单页微调 / 自由画布编译器
│   │   ├── qualityChecker.ts         # 关卡 1/2 规则与质量体检清单
│   │   ├── pptxMasterParser.ts       # 浏览器端 .pptx 母版 XML 解析器
│   │   └── pptxExporter.ts           # 原生可编辑 .pptx 导出引擎
│   ├── stores/useWorkflowStore.ts    # Pinia 全局状态与多项目持久化管理
│   ├── data/presets.ts               # 内置会议案例、主题套件与逻辑版式族注册表
│   └── types/index.ts                # 核心领域模型与 SlideIR 类型定义
├── .env.example                      # 云端 API 环境变量模板
└── README.md
```

---

## 设计原则（UI 去 AI 味规范）

1. **去装饰与去套娃**：去掉列表左侧装饰彩条，摒弃卡片套卡片与深色聊天块。
2. **醒目标签只留给异常态**：常规标签中性灰度，高亮色严格留给误听、冲突、缺失/TBD、高优与质检告警。
3. **文案精准与按需解释**：不配复述标题的灰色副标题，按钮写动作、栏目写名称，必要说明收入 `i` 气泡。
4. **整行可点与零嵌套弹窗**：行内编辑替代弹窗套弹窗，纪要/存疑/质检/项目列表整行可点击。
5. **内容贴合骨架屏与极简空态**：按页面真实逻辑结构渲染骨架屏，空状态保持一句话加一个操作按钮。
