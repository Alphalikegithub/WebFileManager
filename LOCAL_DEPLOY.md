# 本地部署与运行指南 (Local Deployment Guide)

本项目是一个基于 **React 19 + TypeScript + Vite** 的现代化本地文件管理应用原型。为了在你的本地电脑上正常运行它，你需要准备以下环境和工具。

---

## 🛠️ 第一步：准备环境与工具

你需要安装以下基础工具：
1. **Node.js** (推荐安装 LTS 长期支持版，版本 >= 18.0)：
   - [Node.js 官方下载地址](https://nodejs.org/)
   - 安装完成后，在命令行中运行以下命令以确认安装成功：
     ```bash
     node -v
     npm -v
     ```
2. **代码编辑器**（推荐）：
   - [VS Code (Visual Studio Code)](https://code.visualstudio.com/)

---

## 🚀 第二步：本地安装与启动

1. **获取代码**：
   - 如果是从 Google AI Studio 导出为 ZIP 压缩包，请将其解压到你想放置的本地目录（例如 `D:/projects/web-file-manager`）。
2. **打开命令行**：
   - 打开终端（Windows 下可以使用 CMD 或 PowerShell，Mac/Linux 下使用 Terminal），并定位到你解压后的文件夹根目录：
     ```bash
     cd path/to/web-file-manager
     ```
3. **安装依赖项**：
   - 在项目根目录下运行以下命令，自动下载并安装 React、Lucide Icons、Tailwind CSS 等全部所需依赖包：
     ```bash
     npm install
     ```
4. **启动本地开发服务器**：
   - 运行以下命令启动项目：
     ```bash
     npm run dev
     ```
   - 控制台将输出如下提示信息：
     ```text
       VITE v6.2.3  ready in 235 ms

       ➜  Local:   http://localhost:3000/
       ➜  Network: use --host to expose
     ```
5. **在浏览器中查看**：
   - 打开浏览器，访问 **`http://localhost:3000`**，即可在本地电脑上流畅运行并体验该文件管理器。

---

## 📦 第三步：生产环境打包

如果你想将应用部署到云服务器、对象存储（如 阿里云 OSS、腾讯云 COS）或者 Github Pages 上，你可以构建生产环境的静态文件：

1. **打包静态文件**：
   ```bash
   npm run build
   ```
2. **打包产物**：
   - 打包成功后，会在根目录下生成一个 **`dist/`** 目录。
   - `dist/` 目录中包含了所有经过混淆、压缩和优化后的 HTML、CSS 和 JavaScript 静态文件，直接将其放到任意静态服务器上即可部署上线。

---

## 💡 进阶：如何修改或去除 50MB 的限制？

在纯网页前端运行（LocalStorage 模拟态）时，我们限制了虚拟的 50MB 配额（因为浏览器 LocalStorage 本身一般只有 5MB ~ 10MB 空间，存入太多 Base64 图片等数据会导致浏览器报错“超出配额”）。

如果你在本地开发，想修改这个配额值：
1. 用 VS Code 打开 **`src/App.tsx`**。
2. 找到计算配额百分比的代码位置（约第 92 行）：
   ```typescript
   const usedPercentage = (totalSize / (50 * 1024 * 1024)) * 100; // 50MB virtual quota limit
   ```
3. 将其中 `50 * 1024 * 1024`（50MB 字节数）修改为你想要的任意上限，例如：
   - **100MB**: `100 * 1024 * 1024`
   - **1GB**: `1024 * 1024 * 1024`

---

## 🌟 终极探讨：如何直连你真实的本地硬盘文件夹？

如果你想让它摆脱 LocalStorage 的局限，变成一个**真正能修改你硬盘文件**的利器，你有以下两条极佳的进化路径：

### 路径 A：使用浏览器原生 File System Access API（零后端，纯网页直连）
现代浏览器已经支持直接访问本地文件夹。你可以修改 React 代码中的“连接”操作：
```javascript
// 触发浏览器弹窗，让用户授权选择一个本机的真实物理文件夹
const dirHandle = await window.showDirectoryPicker();

// 递归读取该真实文件夹下的所有文件和子目录
for await (const entry of dirHandle.values()) {
  if (entry.kind === 'file') {
    const file = await entry.getFile();
    console.log("读取到真实物理文件:", file.name, file.size);
  }
}
```
*这样你在这个网页里的上传、新建、拖拽、重命名等操作，就会在后台直接调用 `entry.remove()`、`entry.getFile()`，**实时对你选择的本地电脑硬盘物理文件生效**！*

### 路径 B：全栈模式（Vite + Express 后端，大容量高灵活性）
由于项目已经内置了 Express 依赖，你只需要在本地运行一个轻量级的 Node.js 后台服务。
1. 新建 `server.ts`，利用 Node.js 核心模块 `fs` 来操作你的本机文件，并暴露 API：
   - `GET /api/files` -> `fs.readdir` (读取你本机硬盘真实目录)
   - `POST /api/files/rename` -> `fs.rename` (重命名、移动本机文件)
   - `POST /api/files/delete` -> `fs.unlink` (删除本机物理文件)
2. 网页端将原来对 LocalStorage 的操作全部改为调用 `fetch('/api/files/...')`。
3. 你的网页就拥有了无限存储空间，并且支持本地任何大文件、甚至是直接在网页里调用命令行启动你本机的软件！
