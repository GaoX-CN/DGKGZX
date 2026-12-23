# 原型框架说明（给 AI / 开发者）

基于 Vue 3 + Vite + Element Plus + Pinia + TypeScript 的产品原型工作台。左侧页面树、中间原型页面、右侧注释栏，顶栏集成场景模拟与 PRD（需求文档）面板。
命令：`npm run dev`（编辑模式）、`npx vue-tsc --noEmit`（类型检查）、`npm run build`（类型检查 + 打包，产物为只读发布版）。

## 1. 目录

```
src/
  pages/                 原型页面（每个页面一个目录）+ registry.ts（自动注册）
  layouts/DefaultLayout.vue   整体布局：页面树 | 顶栏 + 内容区 | 注释栏，以及 PRD 浮层与演示模式
  composables/
    usePageScenarios.ts  页面级动态场景注册（多区域数据状态 / 可选页面状态 / 一键直达演示）
  components/
    prototype/PageTree.vue    页面树（分组、重命名、拖拽排序、状态筛选、展开/折叠、进度计数、修改记录）
    common/AnnotationLayer.vue 页面注释（右键添加、编辑、分类标签与筛选、悬停定位高亮、语义锚点防漂移、弹窗/抽屉注释、侧边栏）
    common/ScenarioPanel.vue  顶栏「场景」模拟面板（区域状态切换、一键直达演示、悬停高亮定位）
    common/QuickFillButton.vue 表单内「一键填充」按钮/下拉（演示模式自动隐藏）
    common/InteractionNotes*.vue 页面内置「交互说明」悬浮球（写在代码里的静态说明）
    requirement/              PRD 面板（由顶栏「PRD」按钮唤起，无右下角悬浮球）
  stores/                 pinia：prototypeStore（页面树/状态/分组）、annotationStore、scenarioStore、requirementStore、uiStore
  data/                   运行时数据 JSON，由 dev 服务器自动写入，**不要手改**
  types/                  类型定义（含 scenario.ts / annotation.ts / requirement.ts / prototype.ts）
vite.config.ts            含 dev 专用 /api/* 接口（把数据写回 src/data 与 PRD 文件）
```

## 2. 新增一个页面（唯一需要做的事）

在 `src/pages/<目录>/` 下放同名的文件，**不需要改路由、不需要改页面树**：

| 文件 | 必须 | 说明 |
|---|---|---|
| `Xxx.vue` | 是 | 页面组件 |
| `Xxx.page.ts` | 是 | 页面声明，必须与 `.vue` 同目录同名 |
| `Xxx_prd.json` | 否 | PRD 需求文档 |

`Xxx.page.ts` 模板：

```ts
import { definePage } from '@/types/prototype'

export default definePage({
  pageId: 'Xxx',            // 全局唯一，也是路由 name
  pageName: '页面中文名',
  path: '/module/xxx',      // 全局唯一
  folder: ['分组', '子分组'], // 页面树默认所在分组，可省略（放根目录）
  order: 10,                // 同级排序，越小越靠前，默认 100
})
```

- `pages/registry.ts` 用 `import.meta.glob` 扫描所有 `*.page.ts`，自动生成路由（见 `router/index.ts`）和页面树。
- 缺少同名 `.vue`、`pageId` 或 `path` 重复，都会在启动时直接抛错。

### PRD 文件（`Xxx_prd.json`）

- 文件内 `pageId` 字段必须等于页面的 `pageId`，`pageName` 填页面中文名，建议放在与 `.vue` 同目录下（后端保存接口 `/api/prd/save` 也按 `pageId` 找文件）。
- 结构参考 `src/pages/Welcome/WelcomePage_prd.json`：顶层有 `pageName / pageId / version / lastUpdated / intent / overview / modules[]`，每个 `module` 必须包含 `id`、`title`、`requirements[]`、`fields[]`、`rules[]`、`ruleImages[]`、`interactions[]`（缺任一数组会被判无效而不显示）。类型见 `src/types/requirement.ts`。
- 更新 PRD 内容后请同步更新 `lastUpdated`（新于浏览器缓存才会生效）。

## 3. 顶栏与开发模式 / 打包发布

顶栏统一收口：`场景`（当前页面调用 `usePageScenarios` 时显示，带状态覆盖角标）、`PRD`（带模块数量角标，替代原右下角悬浮球）、`注释`、`小标显隐开关`、`演示`（纯净演示模式，`Esc` 退出）。

判断条件统一为 `import.meta.env.DEV`。

| 功能 | dev | build 产物 |
|---|---|---|
| 页面树 | 显示所有页面；状态筛选、全部展开/折叠、分组新建/重命名/删除、拖拽排序与跨组移动、完成进度计数（`已完成/总数`） | 只读；**只显示状态为「已完成」的页面**，空分组隐藏；保留搜索、全部展开/折叠与分组数量 |
| 页面注释 | 右键添加、编辑、删除；支持分类标签（`general`/`rule`/`field`/`pending`）与筛选、悬停/点击定位高亮；支持页面内容区及弹窗/抽屉（`el-dialog`/`el-drawer`） | 只读，仅查看、筛选与定位 |
| 页面状态 / 修改记录 | 可修改 | 只读 |

所以：想让某页面出现在发布版里，必须在 dev 的页面树里把它标记为「原型设计完成」。

## 4. 运行时数据文件（`src/data/`）

均由 dev 服务器 `vite.config.ts` 里的 `/api/*` 读写（GET 读取 / PUT 整体覆盖），打包时被静态引入。**这些文件由界面操作产生，AI 不要直接手改**（改了 dev 下需刷新才能生效）。

| 文件 | 接口 | 内容 |
|---|---|---|
| `prototype-page-metadata.json` | `/api/prototype-page-metadata` | 每个页面的设计状态、修改记录 |
| `page-tree-layout.json` | `/api/page-tree-layout` | 用户自建分组 `folders`（路径数组）、页面归属覆盖 `placement`（pageId → 分组路径）、可选同级排序 `order`（pageId → 数值，覆盖声明里的 `order`） |
| `page-annotations.json` | `/api/page-annotations` | 页面注释，按 pageId 分组 |
| `project-publish-addresses.json` | `/api/project-publish-addresses` | 项目名与发布地址（首页展示） |

PRD 文件本身通过 `/api/prd/save` 写回对应的 `*_prd.json`。

### 页面树的生成规则
`buildPageTree(layout)`（`pages/registry.ts`）：页面默认位置 = 声明里的 `folder`；`layout.placement[pageId]` 存在则覆盖；`layout.order?.[pageId]` 存在则覆盖声明里的 `order`（默认 100），排序相同时按 `pageName` 兜底；`layout.folders` 中的路径即使为空也会生成分组。分组节点 id 为 `folder:<路径用/连接>`。不要在 store 里手动 push 节点。

### 页面注释的绑定与语义防漂移机制
`AnnotationLayer.vue` 挂在内容区 `el-main` 内，同时监听并支持挂载在 `el-dialog` / `el-drawer` 内的注释（自动记录容器类型、标题及可选 `data-note-id`）。注释绑定到被右键的 DOM 元素：
- 定位优先级：显式稳定选择器（`:scope` / 直接 `data-note-id` / 直接稳定 `#id`，以 `el-` 开头或含 3 位以上数字的视为不稳定忽略）> 语义锚点 `semantic`（支持 `form-item`、`descriptions-item`、`button`、`tab`、`table-header`，避免 `v-if` 兄弟增删引起 `nth-child` 漂移）> 兼容旧数据的文本防漂移校验（同时比对控件自身 `text/placeholder` 与所属表单项 label）。
- 为让注释在页面改版后仍能定位并支持场景悬停高亮，**对关键交互元素、主要展示区域及弹窗/抽屉根节点加 `data-note-id="语义化名称"`**。
- 支持编辑内容、分类标签（`general` 通用 / `rule` 规则 / `field` 字段 / `pending` 待确认）与侧边栏筛选，以及悬停/点击定位元素高亮。
- 绑定元素找不到时，小标会变灰（「定位失效」），按原坐标显示。

## 5. 页面编写约定

- **UI 与样式**：使用 Element Plus 组件；图标用 `@element-plus/icons-vue`；样式用 `<style scoped lang="scss">`，全局变量（`$border-color`、`$text-color` 等）已通过 `additionalData` 自动注入，见 `src/styles/variables.scss`。页面根节点自带 padding 与背景色。
- **数据与依赖**：一律使用本地假数据，不请求真实接口；增删改仅作用于内存。用 Excel 等库请 `import * as XLSX from 'xlsx'`，不要用 CDN。
- **元素定位标识**：对关键交互元素、主要展示区域以及 `el-dialog` / `el-drawer` 根节点添加 `data-note-id="语义化名称"`，用于页面注释定位和场景悬停高亮。
- **静态交互说明**：页面中不够显眼、但开发必须知道的静态规则（二次确认、禁用条件、分支结果），使用 `InteractionNotes` 组件 + `InteractionNote[]`（见 `src/types/interactionNote.ts`），这是写在代码里的静态说明，与「页面注释」是两套机制。
- **动态场景演示与表单一键填充**：
  - 使用 `usePageScenarios`（`src/composables/usePageScenarios.ts`）向顶栏「场景」入口注册动态能力：
    - `actions`（免填表一键直达演示）：必填 `trigger`（按触发入口分组，如 `'新增 → 保存'`），可选 `target`（传 `data-note-id` 或 CSS 选择器，悬停时高亮对应按钮/区域），仅需提供简洁标题 `label`、语义色 `tone` 和 `run` 回调。
    - `regions`（多区域数据状态）：为指定区域注册 `normal` / `empty` / `loading` / `error` 状态切换，支持 `target` 悬停高亮。
    - `states`（可选）：其他页面级自定义状态切换。
  - 在表单内放置 `QuickFillButton`（`src/components/common/QuickFillButton.vue`，演示模式自动隐藏），用 `presets` 配置填充预设，通过 `kind: 'valid' | 'invalid'` 区分有效数据与各表单专属的异常/边界数据。
  - **AI 自动生成规则**：
    - **分支结果演示（`actions`）**：默认**只生成明确的业务分支**（如数据重复导致的导入/保存失败、人员已停用导致的失败、存在关联数据导致的删除失败等）；**不要生成**服务器异常（500）、网络超时等系统级错误分支，除非人工明确要求。
    - **区域数据状态（`regions`）**：默认**均不生成**，仅在人工明确要求时，再为指定区域生成对应的状态切换。

## 6. 禁止事项

- 不要手写路由或往 `prototypeStore` 里手加页面树节点，一律通过 `*.page.ts` 声明。
- 不要手改 `src/data/*.json`。
- 不要在业务页面或 build 产物中依赖 `/api/*`，这些接口只在 `vite dev` 存在。

## 7. 改完后的检查

```bash
npx vue-tsc --noEmit    # 类型检查
npm run build           # 完整构建
```
