# PleaseJot 官网设计状态

## 参考资料
首页直接从用户提供的 官网.zip / templates/generic/home/index.html 转换，保留原始 HTML 布局、skill-hub.css、SVG 流光与逐字、轮播、滚动、堆叠脚本。原始 CSS 中未使用的字体文件引用移除；不包含第三方字体文件。原站专属市场、企业、付费、统计、二维码和法律文案不搬入产品官网。插图使用明确标注的 PleaseJot 功能示意，不是假软件截图。

## 架构
- 原模板首页由独立 HTML 文档承载：docs/.vitepress/reference-home/index.html，资源在 docs/public/home-assets/。VitePress 构建时生成根 index.html，避免 VitePress 默认样式污染模板，支持 SITE_BASE。
- 其余页面仍使用 VitePress 路由和业务组件；从文档返回首页时进行完整页面导航。独立 React Web Mock 发布契约不变。
- 系统深浅色仍自动跟随系统。参考站为浅色，深色适配单独放在 pleasejot-adaptation.css，不冒充原站原生深色设计。
- 导航栏原始初始/滚动态背景、模糊和过渡参数保留，补上静态快照缺失的滚动状态切换。移动菜单绑定真实页面链接。
- 保留全站截图、下载、邀请码和反馈等业务测试；新增 reference-home-regression.mjs，覆盖原始首页动画、毛玻璃、响应式、系统主题及返回首页。
- 非首页视觉层尚处于清理后的功能基线阶段，后续按原始参考模板逐页移植。
