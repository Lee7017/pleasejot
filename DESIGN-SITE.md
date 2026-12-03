# PleaseJot 官网设计状态

## 参考资料
首页直接从用户提供的 官网.zip / templates/generic/home/index.html 转换，保留原始 HTML 布局、skill-hub.css、SVG 流光与逐字、轮播、滚动、堆叠脚本。原始 CSS 中未使用的字体文件引用移除；不包含第三方字体文件。原站专属市场、企业、付费、统计、二维码和法律文案不搬入产品官网。插图使用明确标注的 PleaseJot 功能示意，不是假软件截图。

## 架构
- 原模板首页由独立 HTML 文档承载：docs/.vitepress/reference-home/index.html，资源在 docs/public/home-assets/。VitePress 构建时生成根 index.html，避免 VitePress 默认样式污染模板，支持 SITE_BASE。
- 其余页面仍使用 VitePress 路由和业务组件；从文档返回首页时进行完整页面导航。独立 React Web Mock 发布契约不变。
- 系统深浅色仍自动跟随系统。参考站为浅色，深色适配单独放在 pleasejot-adaptation.css，不冒充原站原生深色设计。
- 导航栏原始初始/滚动态背景、模糊和过渡参数保留，补上静态快照缺失的滚动状态切换。移动菜单绑定真实页面链接。
- 保留全站截图、下载、邀请码和反馈等业务测试；新增 reference-home-regression.mjs，覆盖原始首页动画、毛玻璃、响应式、系统主题及返回首页。
- 非首页视觉层采用 apple-minimal-saas 的排版、留白、玻璃、圆角及动效规则。

## PleaseJot 中性色规范（2026-12-03）
- 官网与软件默认 UI 不设独立彩色品牌色或强调色。以黑白灰建立层级；保留独立品牌图标，用户可自选主题强调色（软件实现另行验证）。
- 浅色：页面 #FFFFFF、次级背景 #F5F5F7、正文 #1D1D1F、弱文字 #86868B（仅非关键辅助信息；正文辅助文字使用更深的 #66666B）、分割线 #E5E5EA、主按钮 #1D1D1F、选中背景 #E8E8ED。
- 深色：页面 #000000、次级背景 #1C1C1E、正文 #F5F5F7、弱文字 #98989D、分割线 #38383A、主按钮 #F5F5F7、选中背景 #2C2C2E。
- 链接用下划线、交互用明暗和可见焦点轮廓；不使用彩色装饰渐变、彩色阴影。红/黄/绿只承担错误、警告、成功等语义，保留内容、代码语法高亮、截图、图标原色。
- 框架的 brand/primary/accent 变量为兼容接口，值为中性色。原始参考 CSS 仅为历史素材，实际首页通过 pleasejot-adaptation.css 覆盖。
- 不修改 Web Mock 编译产物；真实软件的主题设置和默认色需要在软件源码中单独实现。
