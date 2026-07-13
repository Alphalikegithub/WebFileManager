import { FileNode, FileSystem } from '../types';

const nowStr = () => new Date().toISOString();

export const DEFAULT_ROOT_ID = 'root';

export const createDefaultFileSystem = (): FileSystem => {
  const fs: FileSystem = {};

  // Root node - not strictly inside the file list but serves as visual baseline if needed
  // Note: Root directory is represented by children with parentId: null

  // Documents Folder
  fs['docs_folder'] = {
    id: 'docs_folder',
    name: '文档资料 (Documents)',
    type: 'directory',
    parentId: null,
    size: 0,
    createdAt: nowStr(),
    updatedAt: nowStr(),
  };

  fs['readme_file'] = {
    id: 'readme_file',
    name: '关于本系统.md',
    type: 'file',
    parentId: 'docs_folder',
    mimeType: 'text/markdown',
    content: `# 🚀 网页虚拟文件管理器 (Web File Manager)

欢迎使用这个全功能网页文件管理器！这里的一切操作都是在一套**虚拟文件系统**中进行的，并且通过浏览器本地存储（LocalStorage）进行保存，即便刷新网页，您的成果也不会丢失。

## 🌟 核心功能
1. **浏览与导航**：通过左侧边栏、快捷访问分类和顶部的面包屑导航，轻松穿梭于目录深处。
2. **基本文件操作**：
   - 📁 **新建文件夹**：在任意路径下快速创建文件夹。
   - 📝 **新建并编辑文件**：内置代码/文本编辑器，支持 Markdown 预览。
   - ✏️ **重命名**：一键修改文件和文件夹的名称，并且保持原有关联。
   - 🔄 **移动文件 (剪切/剪贴/跨目录移动)**：完美支持将文件或文件夹批量/单个移动到新的目标目录。
   - 🗑️ **回收站机制**：删除的文件会被暂时放入回收站，您可以随时彻底删除或撤销还原。
   - ⭐ **收藏夹**：收藏高频使用的文件。
3. **真实文件导入导出**：
   - 📥 **上传文件**：将您电脑中的真实文本、图片、代码等拖入或选择上传，即可直接在网页端预览和编辑。
   - 📤 **下载文件**：一键将虚拟文件系统中的文件下载到本地，保持完美一致性！
4. **统计面板**：顶部配有优雅的存储空间统计图，实时监控空间占用。

---

## 💡 使用小贴士
* **双击** 文件夹可以进入该目录。
* **右键** 或点击文件上的 **“...” 按钮** 可以触发菜单，进行 **重命名、移动、下载、收藏、删除** 等操作。
* 拖拽您本地电脑的文件到页面任何位置，即可实现本地文件上传。
`,
    size: 894,
    createdAt: nowStr(),
    updatedAt: nowStr(),
    isFavorite: true,
  };

  fs['project_ideas'] = {
    id: 'project_ideas',
    name: '旅行计划.txt',
    type: 'file',
    parentId: 'docs_folder',
    mimeType: 'text/plain',
    content: `🗺️ 2026年夏季云南旅行规划

1. 目的地：大理 - 丽江 - 洱海 - 玉龙雪山
2. 日程安排：
   - Day 1: 抵达大理，入住古城，晚上漫步洋人街。
   - Day 2: 租车环洱海（双廊古镇、喜洲古镇、海舌公园），品尝喜洲粑粑。
   - Day 3: 前往丽江，下午游览丽江古城，品尝腊排骨。
   - Day 4: 登顶玉龙雪山，下午逛束河古镇。
   - Day 5: 闲逛、伴手礼采购，返回。

3. 必备行李：
   - 防晒霜（高倍）、太阳镜、遮阳帽
   - 厚外套（雪山保暖）
   - 个人常用药品
   - 照相机、备用电池
`,
    size: 420,
    createdAt: nowStr(),
    updatedAt: nowStr(),
  };

  // Projects Folder
  fs['projects_folder'] = {
    id: 'projects_folder',
    name: '开发项目 (Projects)',
    type: 'directory',
    parentId: null,
    size: 0,
    createdAt: nowStr(),
    updatedAt: nowStr(),
  };

  fs['react_comp'] = {
    id: 'react_comp',
    name: 'Counter.tsx',
    type: 'file',
    parentId: 'projects_folder',
    mimeType: 'text/typescript',
    content: `import React, { useState } from 'react';

interface CounterProps {
  initialCount?: number;
  step?: number;
}

export default function Counter({ initialCount = 0, step = 1 }: CounterProps) {
  const [count, setCount] = useState<number>(initialCount);

  return (
    <div className="p-6 max-w-sm mx-auto bg-white rounded-xl shadow-md flex flex-col items-center space-y-4">
      <h2 className="text-xl font-medium text-black">React State Counter</h2>
      <div className="text-4xl font-bold text-indigo-600">{count}</div>
      <div className="flex space-x-3">
        <button
          onClick={() => setCount(prev => prev - step)}
          className="px-4 py-1.5 text-sm text-indigo-500 font-semibold rounded-full border border-indigo-200 hover:text-white hover:bg-indigo-500 hover:border-transparent focus:outline-none"
        >
          Decrement
        </button>
        <button
          onClick={() => setCount(prev => prev + step)}
          className="px-4 py-1.5 text-sm text-white font-semibold rounded-full bg-indigo-500 hover:bg-indigo-600 focus:outline-none"
        >
          Increment
        </button>
      </div>
    </div>
  );
}
`,
    size: 1045,
    createdAt: nowStr(),
    updatedAt: nowStr(),
    isFavorite: true,
  };

  fs['style_css'] = {
    id: 'style_css',
    name: 'global.css',
    type: 'file',
    parentId: 'projects_folder',
    mimeType: 'text/css',
    content: `/* Custom design system for core components */
@import "tailwindcss";

@layer components {
  .btn-primary {
    @apply px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm font-medium transition-colors;
  }
  
  .card-layout {
    @apply border border-gray-100 bg-white shadow-xs rounded-xl p-6 hover:shadow-md transition-shadow duration-300;
  }
}
`,
    size: 320,
    createdAt: nowStr(),
    updatedAt: nowStr(),
  };

  // Images Folder
  fs['images_folder'] = {
    id: 'images_folder',
    name: '我的图片 (Photos)',
    type: 'directory',
    parentId: null,
    size: 0,
    createdAt: nowStr(),
    updatedAt: nowStr(),
  };

  fs['sample_img1'] = {
    id: 'sample_img1',
    name: '渐变抽象插画.svg',
    type: 'file',
    parentId: 'images_folder',
    mimeType: 'image/svg+xml',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#818cf8;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#c084fc;stop-opacity:1" />
    </linearGradient>
    <radialGradient id="grad2" cx="50%" cy="50%" r="50%" fx="30%" fy="30%">
      <stop offset="0%" style="stop-color:#fb7185;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#f43f5e;stop-opacity:0" />
    </radialGradient>
  </defs>
  <rect width="400" height="400" fill="url(#grad1)" rx="24"/>
  <circle cx="200" cy="200" r="120" fill="url(#grad2)" />
  <circle cx="120" cy="150" r="40" fill="#ffffff" opacity="0.15" />
  <circle cx="280" cy="250" r="60" fill="#ffffff" opacity="0.1" />
  <path d="M 50 350 Q 200 250 350 350" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.3" />
  <text x="50%" y="85%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="20" fill="#ffffff">Web File Explorer</text>
</svg>
`,
    size: 920,
    createdAt: nowStr(),
    updatedAt: nowStr(),
  };

  fs['pixel_art'] = {
    id: 'pixel_art',
    name: '像素心形.svg',
    type: 'file',
    parentId: 'images_folder',
    mimeType: 'image/svg+xml',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="100%" height="100%" style="image-rendering:pixelated">
  <!-- Grid background -->
  <rect width="16" height="16" fill="#1e1e2e" />
  <!-- Pixel Heart -->
  <path d="M2,4 h3 v1 h-3 z M11,4 h3 v1 h-3 z" fill="#f38ba8" />
  <path d="M1,5 h5 v1 h-5 z M10,5 h5 v1 h-5 z" fill="#f38ba8" />
  <path d="M1,6 h14 v1 h-14 z" fill="#f38ba8" />
  <path d="M1,7 h14 v1 h-14 z" fill="#f38ba8" />
  <path d="M1,8 h14 v1 h-14 z" fill="#e64553" />
  <path d="M2,9 h12 v1 h-12 z" fill="#e64553" />
  <path d="M3,10 h10 v1 h-10 z" fill="#e64553" />
  <path d="M4,11 h8 v1 h-8 z" fill="#d20f39" />
  <path d="M5,12 h6 v1 h-6 z" fill="#d20f39" />
  <path d="M6,13 h4 v1 h-4 z" fill="#d20f39" />
  <path d="M7,14 h2 v1 h-2 z" fill="#fe640b" />
</svg>
`,
    size: 610,
    createdAt: nowStr(),
    updatedAt: nowStr(),
  };

  // Loose file in Root
  fs['welcome_notes'] = {
    id: 'welcome_notes',
    name: '备忘录.txt',
    type: 'file',
    parentId: null,
    mimeType: 'text/plain',
    content: `📝 个人待办与备忘 (2026)

- [x] 开发虚拟文件管理器核心架构
- [x] 实现拖拽本地文件直接上传
- [x] 添加 Markdown 极简双栏预览器
- [ ] 优化超大体积文件 Base64 编码速度
- [ ] 撰写一份全新的系统文档

欢迎在右上角点击“新建文件夹”或“新建文件”，体验丝滑的网页端本地级别文件管理操作！
`,
    size: 260,
    createdAt: nowStr(),
    updatedAt: nowStr(),
  };

  return fs;
};
