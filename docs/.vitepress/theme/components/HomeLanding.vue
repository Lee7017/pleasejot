<script setup lang="ts">
import { withBase } from 'vitepress'
import { releasePlatforms } from '../data/releases'
const available = releasePlatforms.filter(item => item.status === '已发布' && item.url)
</script>
<template>
  <main class="page-design">
    <h1>PleaseJot</h1>
    <p>让每份记录，成为自己的资产。</p>
    <p>本地优先的 Markdown 笔记与资料管理工具。</p>
    <div class="subpage-actions">
      <a class="xs-button primary" :href="withBase('/download/')">下载 PleaseJot</a>
      <a class="xs-button" :href="withBase('/demo/')">在线体验</a>
      <a :href="withBase('/invite/')">申请邀请码</a>
    </div>
    <p v-if="available.length">{{ available.map(item => item.name).join('、') }} 已开放下载。</p>
    <h2>核心功能</h2>
    <ul>
      <li><a :href="withBase('/guide/folders.html')">文件树管理</a></li>
      <li><a :href="withBase('/guide/attachments.html')">Super MarkDown 与多格式附件</a></li>
      <li><a :href="withBase('/guide/sync.html')">局域网同步</a></li>
    </ul>
    <h2>更多信息</h2>
    <ul>
      <li><a :href="withBase('/guide/')">使用文档</a></li>
      <li><a :href="withBase('/changelog/')">更新日志</a></li>
      <li><a :href="withBase('/screenshots/')">软件截图</a></li>
      <li><a :href="withBase('/about/')">关于 PleaseJot</a></li>
      <li><a :href="withBase('/feedback/')">用户反馈</a></li>
    </ul>
  </main>
</template>
