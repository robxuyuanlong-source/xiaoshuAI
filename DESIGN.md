---
name: "晓数成人自学系统"
description: "把复杂数理目标推进为可验证学习闭环的成人自学工作台"
colors:
  ink: "#141413"
  text-secondary: "#3d3d3a"
  text-muted: "#73726c"
  surface: "#fffefa"
  surface-soft: "#faf9f5"
  surface-muted: "#f5f4ed"
  line: "#d8d6cf"
  accent: "#965d3b"
  accent-soft: "#efe3d8"
  danger: "#a84343"
  success: "#397259"
typography:
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 650
    lineHeight: 1.4
    letterSpacing: "0"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.75
    letterSpacing: "0"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0"
rounded:
  control: "8px"
  surface: "8px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "12px 18px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.control}"
    padding: "12px 18px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
  status-chip:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    rounded: "{rounded.pill}"
    padding: "6px 10px"
---

# Design System: 晓数成人自学系统

## Overview

**Creative North Star: "安静的学习控制台"**

晓数服务于下班后或课余时间认真推进学习目标的成年人。界面像一张整理清楚的学习桌：当前任务最醒目，证据与状态紧随其后，工具入口退居次要位置。默认使用温暖浅色表面，适合长时间阅读和数理推导，不用深色或高饱和色制造技术氛围。

产品拒绝儿童化学习产品、焦虑化提分产品、泛聊天机器人和通用 AI SaaS 包装。成人自主权通过明确状态、可复核结果、数据控制和稳定反馈体现，而不是通过装饰表达“智能”。

**Key Characteristics:**

- 工作优先，进入页面即可开始或继续一个学习动作。
- 克制温暖，浅色层级和少量陶土色承担导航与反馈。
- 证据可见，计划、工具调用、测评和报告均展示来源与边界。
- 紧凑但不拥挤，学习正文保持 65-75 个字符的舒适行宽。

## Colors

配色以微暖纸面和深墨色为主，陶土色只用于当前状态、链接和关键提示。

### Primary

- **深墨**：主文字、主按钮和当前导航，提供稳定的阅读锚点。
- **陶土棕**：当前阶段、可追溯链接和学习证据提示，每屏占比必须克制。

### Neutral

- **纸面白**：输入区、主要内容和高优先级任务表面。
- **暖灰纸**：页面背景、次级分区和只读区域。
- **铅灰线**：边界、分隔和表格结构，不用于大面积文本。
- **静音灰**：辅助说明和时间信息，仍需满足 AA 对比度。

### Named Rules

**The Evidence Accent Rule.** 陶土色只标识当前步骤、证据和可操作链接，不得作为装饰填满页面。

**The Quiet Surface Rule.** 默认界面不得使用紫蓝渐变、装饰光斑或玻璃拟态；深度来自层级和间距。

## Typography

**Display Font:** 系统无衬线字体栈
**Body Font:** 系统无衬线字体栈
**Label/Mono Font:** JetBrains Mono、SFMono-Regular、Consolas

**Character:** 中文系统字体保证跨 Windows 与移动设备的清晰度。层级依靠固定字号、字重和留白建立，不使用随视口缩放的产品标题。

### Hierarchy

- **Headline**（700，2rem，1.25）：页面任务与报告标题。
- **Title**（650，1.25rem，1.4）：面板和关键步骤标题。
- **Body**（400，1rem，1.75）：解释、学习材料与反馈，正文限制在 65-75ch。
- **Label**（600，0.875rem，1.4）：字段、状态与紧凑导航。

### Named Rules

**The Literal Heading Rule.** 标题必须说明任务或结果，禁止使用空泛口号替代操作语义。

## Elevation

系统以边框和相邻表面色差建立层次。阴影只用于浮层、对话框和需要与滚动背景分离的主要工作区；普通页面分区保持平面。

### Shadow Vocabulary

- **工作区浮起**（`0 20px 40px rgba(20, 20, 19, 0.06)`）：仅用于对话工作区和独立浮层。
- **主操作反馈**（`0 14px 28px rgba(20, 20, 19, 0.12)`）：仅用于主要按钮，不叠加彩色辉光。

### Named Rules

**The Flat-by-Default Rule.** 页面区块默认不浮起；如果每个区域都有阴影，说明层级设计失败。

## Components

### Buttons

- **Shape:** 稳定紧凑的圆角矩形（8px），图标按钮保持方形触控区域。
- **Primary:** 深墨背景、纸面白文字、12px 18px 内边距；每个任务面板最多一个主要动作。
- **Hover / Focus:** 160-220ms 状态变化，焦点使用清晰外环；不移动布局，不使用弹跳。
- **Secondary / Ghost:** 纸面白背景和铅灰边框，用于返回、复核和低风险操作。

### Chips

- **Style:** 仅承载状态或筛选，采用浅陶土底或暖灰底，不作为普通按钮替代品。
- **State:** 已选择状态同时通过文字和图标表达，不能只靠颜色。

### Cards / Containers

- **Corner Style:** 轻度圆角（8px）。
- **Background:** 纸面白用于任务，暖灰纸用于辅助信息。
- **Shadow Strategy:** 遵循 Flat-by-Default Rule。
- **Border:** 1px 铅灰线。
- **Internal Padding:** 紧凑面板 16px，主任务区 24px。

### Inputs / Fields

- **Style:** 纸面白背景、1px 边框、8px 圆角，标签始终可见。
- **Focus:** 陶土色边框与 2px 外环。
- **Error / Disabled:** 错误同时显示文本说明；禁用状态保持可读，不只降低透明度。

### Navigation

导航使用熟悉的链接或标签结构。当前项以深墨底和明确文字表示；移动端允许换行或收拢，但所有主要触控目标至少 44px。

### Workflow Trace

Agent 处理轨迹是签名组件：按时间显示诊断、计划、教学工具、测评与记忆更新。每项包含状态、结果摘要和失败后的可执行动作，不展示模型内部推理。

## Do's and Don'ts

### Do:

- **Do** 让每个核心页面优先出现一个可执行的当前任务。
- **Do** 为测评、建议和报告显示学习证据、不确定性与复核入口。
- **Do** 使用固定字号、可见标签、键盘焦点和至少 44px 的主要触控目标。
- **Do** 让错误信息说明发生了什么、数据是否保存以及下一步怎么做。

### Don't:

- **Don't** 使用儿童化学习产品中的卡通角色、闯关奖励、星星徽章和哄劝式文案。
- **Don't** 使用焦虑化提分产品中的落后暗示、速成承诺或确定性教育评价。
- **Don't** 把产品退化成泛聊天机器人，隐藏任务阶段、工具结果和学习证据。
- **Don't** 使用通用 AI SaaS 包装中的紫蓝渐变、玻璃卡片、装饰光斑和同质化指标卡。
- **Don't** 使用大于 1px 的彩色侧边条、渐变文字、嵌套卡片或装饰性页面加载动画。
