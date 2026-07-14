import React, { useState, useEffect } from 'react';
import { 
  FileNode, 
  FileSystem, 
  ViewMode 
} from './types';
import { 
  createDefaultFileSystem, 
  DEFAULT_ROOT_ID 
} from './data/defaultFs';
import { 
  getChildren, 
  generateUniqueName, 
  nameExistsInDir, 
  calculateTotalFsSize, 
  formatBytes,
  getRecursiveChildrenIds
} from './utils/fsUtils';
import {
  buildVirtualFsFromDirectory,
  getRealFileContent,
  writeRealFileContent,
  renameRealEntry,
  moveRealEntry,
  deleteRealEntry,
  createRealFile,
  createRealDirectory
} from './utils/realFsUtils';
import Sidebar from './components/Sidebar';
import Breadcrumbs from './components/Breadcrumbs';
import Dashboard from './components/Dashboard';
import FileGrid from './components/FileGrid';
import FilePreview from './components/FilePreview';
import MoveModal from './components/MoveModal';
import { 
  HardDrive, 
  Upload, 
  CheckCircle2, 
  XCircle, 
  Menu, 
  X,
  FileSpreadsheet,
  Plus
} from 'lucide-react';

const STORAGE_KEY = 'web_file_manager_fs';

export default function App() {
  // --- STATE ---
  const [fs, setFs] = useState<FileSystem>({});
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'all' | 'favorites' | 'recent' | 'trash'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  
  // Real Local File System States
  const [isRealFs, setIsRealFs] = useState(false);
  const [realFs, setRealFs] = useState<FileSystem>({});
  const [rootDirectoryHandle, setRootDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [realRootDirName, setRealRootDirName] = useState<string>('');

  // Drag and Drop & Modal State
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [movingNodeId, setMovingNodeId] = useState<string | null>(null);
  const [previewNodeId, setPreviewNodeId] = useState<string | null>(null);
  
  // Responsive sidebar state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Toast notifications state
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // --- LOCAL STORAGE SYNC ---
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setFs(JSON.parse(stored));
      } catch {
        const defaultFs = createDefaultFileSystem();
        setFs(defaultFs);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultFs));
      }
    } else {
      const defaultFs = createDefaultFileSystem();
      setFs(defaultFs);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultFs));
    }
  }, []);

  const saveFs = (newFs: FileSystem) => {
    setFs(newFs);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newFs));
  };

  const reloadRealFs = async (dirHandle: FileSystemDirectoryHandle) => {
    try {
      const scannedFs = await buildVirtualFsFromDirectory(dirHandle, null, 0, 500);
      setRealFs(scannedFs);
    } catch (err: any) {
      showToast('同步物理文件夹失败: ' + err.message, 'error');
    }
  };

  // --- TOAST NOTIFICATIONS ---
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // --- COMPUTED PROPERTIES ---
  // Calculates total virtual storage used
  const totalSize = calculateTotalFsSize(fs);
  const totalSizeFormatted = formatBytes(totalSize);
  const usedPercentage = (totalSize / (50 * 1024 * 1024)) * 100; // 50MB virtual quota limit

  // Get nodes that should be displayed in current view
  const getVisibleNodes = (): FileNode[] => {
    let list: FileNode[] = [];
    const currentFs = isRealFs ? realFs : fs;
    const allNodes = Object.values(currentFs) as FileNode[];

    if (activeSection === 'trash') {
      // Show all files and directories in trash
      list = allNodes.filter(node => node.isTrash);
    } else if (activeSection === 'favorites') {
      // Show favorited files that are NOT in trash
      list = allNodes.filter(node => node.type === 'file' && node.isFavorite && !node.isTrash);
    } else if (activeSection === 'recent') {
      // Show recently modified files (last 10 items) that are NOT in trash
      list = allNodes
        .filter(node => node.type === 'file' && !node.isTrash)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 10);
    } else {
      // Standard path traversal
      list = getChildren(currentFs, currentFolderId, false);
    }

    // Filter by Search Query if present
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      list = list.filter(node => node.name.toLowerCase().includes(query));
    }

    // Sort: Folders first, then Alphabetical file names
    return list.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'directory' ? -1 : 1;
      }
      return a.name.localeCompare(b.name, 'zh-CN');
    });
  };

  const visibleNodes = getVisibleNodes();

  // --- OPERATIONS ---

  // Real File System Mounting and Connection handlers
  const handleMountRealFs = async () => {
    try {
      if (!(window as any).showDirectoryPicker) {
        showToast('您的浏览器不支持 File System Access API。请使用 Chrome / Edge 浏览器并使用安全连接。', 'error');
        return;
      }

      const dirHandle = await (window as any).showDirectoryPicker({
        mode: 'readwrite'
      });

      setRootDirectoryHandle(dirHandle);
      setRealRootDirName(dirHandle.name);
      setIsRealFs(true);
      setCurrentFolderId('real_root');
      setActiveSection('all');
      
      showToast('正在加载本机文件夹结构...', 'success');
      const scannedFs = await buildVirtualFsFromDirectory(dirHandle, null, 0, 500);
      setRealFs(scannedFs);
      showToast(`已成功连接本地文件夹: "${dirHandle.name}"`, 'success');
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return; // user cancelled
      }
      console.error(err);
      showToast('无法读取本地目录。若处于预览 iframe 中，请点击右上角【新标签页打开】访问！', 'error');
    }
  };

  const handleDisconnectRealFs = () => {
    setIsRealFs(false);
    setRootDirectoryHandle(null);
    setRealRootDirName('');
    setRealFs({});
    setCurrentFolderId(null);
    setActiveSection('all');
    showToast('已断开物理硬盘连接，切换回虚拟演示模式');
  };

  const handleOpenFile = async (id: string) => {
    if (isRealFs) {
      const node = realFs[id];
      if (node && node.type === 'file' && node.handle) {
        try {
          // Lazily load file contents from physical folder handle
          const fileContent = await getRealFileContent(node.handle);
          setRealFs(prev => ({
            ...prev,
            [id]: {
              ...prev[id],
              content: fileContent
            }
          }));
          setPreviewNodeId(id);
        } catch (err: any) {
          showToast('无法读取本地文件: ' + err.message, 'error');
        }
      }
    } else {
      setPreviewNodeId(id);
    }
  };

  // 1. Create Folder
  const handleNewFolder = async () => {
    const defaultName = '新建文件夹';
    const currentFs = isRealFs ? realFs : fs;
    const uniqueName = generateUniqueName(currentFs, currentFolderId, defaultName, 'directory');
    
    if (isRealFs) {
      try {
        const parentId = currentFolderId || 'real_root';
        const parentNode = realFs[parentId];
        const parentHandle = parentNode?.handle || rootDirectoryHandle;
        
        if (parentHandle) {
          await createRealDirectory(parentHandle, uniqueName);
          await reloadRealFs(rootDirectoryHandle!);
          showToast(`已成功在本机创建文件夹 "${uniqueName}"`);
        } else {
          showToast('找不到目标物理父目录', 'error');
        }
      } catch (err: any) {
        showToast('物理文件夹创建失败: ' + err.message, 'error');
      }
    } else {
      const newFolderId = `dir_${Date.now()}`;
      const newFolder: FileNode = {
        id: newFolderId,
        name: uniqueName,
        type: 'directory',
        parentId: currentFolderId,
        size: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      saveFs({
        ...fs,
        [newFolderId]: newFolder,
      });
      showToast(`创建文件夹 "${uniqueName}" 成功`);
    }
  };

  // 2. Create File
  const handleNewFile = async () => {
    const defaultName = '未命名文件.txt';
    const currentFs = isRealFs ? realFs : fs;
    const uniqueName = generateUniqueName(currentFs, currentFolderId, defaultName, 'file');
    
    if (isRealFs) {
      try {
        const parentId = currentFolderId || 'real_root';
        const parentNode = realFs[parentId];
        const parentHandle = parentNode?.handle || rootDirectoryHandle;
        
        if (parentHandle) {
          await createRealFile(parentHandle, uniqueName);
          await reloadRealFs(rootDirectoryHandle!);
          
          const updatedScanned = await buildVirtualFsFromDirectory(rootDirectoryHandle!, null, 0, 500);
          const newNode = Object.values(updatedScanned).find(n => n.parentId === parentId && n.name === uniqueName);
          if (newNode) {
            handleOpenFile(newNode.id);
          }
          showToast(`已成功在本机创建文件 "${uniqueName}"`);
        } else {
          showToast('找不到目标物理父目录', 'error');
        }
      } catch (err: any) {
        showToast('物理文件创建失败: ' + err.message, 'error');
      }
    } else {
      const newFileId = `file_${Date.now()}`;
      const newFile: FileNode = {
        id: newFileId,
        name: uniqueName,
        type: 'file',
        parentId: currentFolderId,
        mimeType: 'text/plain',
        content: '',
        size: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      saveFs({
        ...fs,
        [newFileId]: newFile,
      });

      setPreviewNodeId(newFileId);
      showToast(`新建文件 "${uniqueName}" 成功`);
    }
  };

  // 3. Rename File/Folder
  const handleRename = async (id: string, newName: string) => {
    const currentFs = isRealFs ? realFs : fs;
    const node = currentFs[id];
    if (!node) return;

    if (nameExistsInDir(currentFs, node.parentId, newName, id)) {
      showToast(`当前目录下已存在同名项目 "${newName}"`, 'error');
      return;
    }

    if (isRealFs) {
      try {
        if (node.handle) {
          await renameRealEntry(node.handle, newName);
          await reloadRealFs(rootDirectoryHandle!);
          showToast(`物理重命名成功: "${newName}"`);
        } else {
          showToast('无法定位物理句柄', 'error');
        }
      } catch (err: any) {
        showToast('物理重命名失败: ' + err.message, 'error');
      }
    } else {
      const updatedNode = {
        ...node,
        name: newName,
        updatedAt: new Date().toISOString(),
      };

      saveFs({
        ...fs,
        [id]: updatedNode,
      });

      showToast(`成功重命名为 "${newName}"`);
    }
  };

  // 4. Move Node Direct Drop / Target Parent Selector
  const handleMoveNodeDirectly = async (sourceId: string, targetParentId: string | null) => {
    const currentFs = isRealFs ? realFs : fs;
    const sourceNode = currentFs[sourceId];
    if (!sourceNode) return;

    if (nameExistsInDir(currentFs, targetParentId, sourceNode.name)) {
      showToast(`目标文件夹已包含同名项目 "${sourceNode.name}"`, 'error');
      return;
    }

    if (isRealFs) {
      try {
        const destParentId = targetParentId || 'real_root';
        const destParentNode = realFs[destParentId];
        const destHandle = destParentNode?.handle || rootDirectoryHandle;

        if (sourceNode.handle && destHandle) {
          await moveRealEntry(sourceNode.handle, destHandle);
          await reloadRealFs(rootDirectoryHandle!);
          const destName = targetParentId ? realFs[targetParentId]?.name : '根目录';
          showToast(`成功移动 "${sourceNode.name}" 至 "${destName}"`);
        } else {
          showToast('找不到源文件句柄或目标目录句柄', 'error');
        }
      } catch (err: any) {
        showToast('物理剪切失败: ' + err.message, 'error');
      }
    } else {
      const updatedNode = {
        ...sourceNode,
        parentId: targetParentId,
        updatedAt: new Date().toISOString(),
      };

      saveFs({
        ...fs,
        [sourceId]: updatedNode,
      });

      const destName = targetParentId ? fs[targetParentId]?.name : '根目录';
      showToast(`成功移动 "${sourceNode.name}" 至 "${destName}"`);
    }
  };

  // 5. Move modal callback
  const handleConfirmMove = (id: string, targetParentId: string | null) => {
    handleMoveNodeDirectly(id, targetParentId);
    setMovingNodeId(null);
  };

  // 6. Delete / Recycle Node
  const handleDelete = async (id: string) => {
    const currentFs = isRealFs ? realFs : fs;
    const node = currentFs[id];
    if (!node) return;

    if (isRealFs) {
      try {
        const parentId = node.parentId || 'real_root';
        const parentNode = realFs[parentId];
        const parentHandle = parentNode?.handle || rootDirectoryHandle;

        if (parentHandle) {
          await deleteRealEntry(parentHandle, node.name);
          await reloadRealFs(rootDirectoryHandle!);
          showToast(`已永久删除物理文件/文件夹 "${node.name}"`);
        } else {
          showToast('找不到其父物理目录', 'error');
        }
      } catch (err: any) {
        showToast('物理删除失败: ' + err.message, 'error');
      }
    } else {
      if (!node.isTrash) {
        // 1. Move to Recycle Bin (Trash)
        const updatedNode = {
          ...node,
          isTrash: true,
          updatedAt: new Date().toISOString(),
        };
        saveFs({
          ...fs,
          [id]: updatedNode,
        });
        showToast(`已将 "${node.name}" 移到回收站`);
      } else {
        // 2. Permanent deletion
        const copyFs = { ...fs };
        if (node.type === 'directory') {
          // Must delete all recursive children of directory as well
          const descendantIds = getRecursiveChildrenIds(fs, id);
          descendantIds.forEach(childId => {
            delete copyFs[childId];
          });
        }
        delete copyFs[id];
        saveFs(copyFs);
        showToast(`已永久删除项目 "${node.name}"`);
      }
    }
  };

  // 7. Restore Node from trash
  const handleRestore = (id: string) => {
    const node = fs[id];
    if (!node) return;

    const updatedNode = {
      ...node,
      isTrash: false,
      updatedAt: new Date().toISOString(),
    };

    saveFs({
      ...fs,
      [id]: updatedNode,
    });

    showToast(`已从回收站还原 "${node.name}"`);
  };

  // 8. Empty Trash
  const handleEmptyTrash = () => {
    if (isRealFs) {
      showToast('真实文件夹模式下，没有虚拟垃圾桶，删除将直接生效！', 'error');
      return;
    }

    const copyFs = { ...fs };
    const allNodes = Object.values(fs) as FileNode[];
    const trashedNodes = allNodes.filter(node => node.isTrash);
    
    if (trashedNodes.length === 0) {
      showToast('回收站本身已是空的', 'error');
      return;
    }

    trashedNodes.forEach(node => {
      if (node.type === 'directory') {
        const descendants = getRecursiveChildrenIds(fs, node.id);
        descendants.forEach(dId => {
          delete copyFs[dId];
        });
      }
      delete copyFs[node.id];
    });

    saveFs(copyFs);
    showToast('已清空回收站中所有虚拟文件');
  };

  // 9. Toggle Favorite Status
  const handleToggleFavorite = (id: string) => {
    const currentFs = isRealFs ? realFs : fs;
    const node = currentFs[id];
    if (!node || node.type !== 'file') return;

    if (isRealFs) {
      // Toggle favorite strictly in real state
      const updatedNode = {
        ...node,
        isFavorite: !node.isFavorite,
        updatedAt: new Date().toISOString(),
      };
      setRealFs({
        ...realFs,
        [id]: updatedNode
      });
      showToast(updatedNode.isFavorite ? `已收藏 "${node.name}"` : `已取消收藏 "${node.name}"`);
    } else {
      const updatedNode = {
        ...node,
        isFavorite: !node.isFavorite,
        updatedAt: new Date().toISOString(),
      };

      saveFs({
        ...fs,
        [id]: updatedNode,
      });

      showToast(updatedNode.isFavorite ? `已收藏 "${node.name}"` : `已取消收藏 "${node.name}"`);
    }
  };

  // 10. Update/Save file text content inside live editor
  const handleSaveFileContent = async (id: string, content: string) => {
    if (isRealFs) {
      try {
        const node = realFs[id];
        if (node && node.handle) {
          await writeRealFileContent(node.handle, content);
          await reloadRealFs(rootDirectoryHandle!);
          showToast(`本机物理文件 "${node.name}" 保存成功`);
        } else {
          showToast('无法写入物理文件', 'error');
        }
      } catch (err: any) {
        showToast('物理写入失败: ' + err.message, 'error');
      }
    } else {
      const node = fs[id];
      if (!node) return;

      const updatedNode: FileNode = {
        ...node,
        content,
        size: new Blob([content]).size, // accurate size in bytes
        updatedAt: new Date().toISOString(),
      };

      saveFs({
        ...fs,
        [id]: updatedNode,
      });
    }
  };

  // 11. Native File Upload
  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const currentFs = isRealFs ? realFs : fs;

    Array.from(files).forEach((file: any) => {
      if (!isRealFs) {
        if (totalSize + file.size > 50 * 1024 * 1024) {
          showToast('存储空间已满！最大可用配额为 50MB。', 'error');
          return;
        }
      }

      const reader = new FileReader();
      const isImage = file.type.startsWith('image/');

      reader.onload = async (event) => {
        const fileContent = event.target?.result as string;
        const uniqueName = generateUniqueName(currentFs, currentFolderId, file.name, 'file');

        if (isRealFs) {
          try {
            const parentId = currentFolderId || 'real_root';
            const parentNode = realFs[parentId];
            const parentHandle = parentNode?.handle || rootDirectoryHandle;
            
            if (parentHandle) {
              const fileHandle = await createRealFile(parentHandle, uniqueName);
              const writable = await fileHandle.createWritable();
              await writable.write(file); // File is written directly as binary blob/stream!
              await writable.close();
              
              await reloadRealFs(rootDirectoryHandle!);
              showToast(`成功将 "${file.name}" 上传写入本机文件夹`);
            } else {
              showToast('未找到目标物理路径', 'error');
            }
          } catch (err: any) {
            showToast('物理上传写入失败: ' + err.message, 'error');
          }
        } else {
          const newFileId = `file_uploaded_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

          const newUploadedNode: FileNode = {
            id: newFileId,
            name: uniqueName,
            type: 'file',
            parentId: currentFolderId,
            size: file.size,
            mimeType: file.type || 'text/plain',
            content: fileContent,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          setFs(prevFs => {
            const nextFs = {
              ...prevFs,
              [newFileId]: newUploadedNode
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(nextFs));
            return nextFs;
          });

          showToast(`成功上传本地文件 "${file.name}"`);
        }
      };

      if (isImage) {
        reader.readAsDataURL(file);
      } else {
        reader.readAsText(file);
      }
    });
  };

  // 12. Virtual File Download
  const handleDownloadFile = async (id: string) => {
    const currentFs = isRealFs ? realFs : fs;
    const node = currentFs[id];
    if (!node || node.type !== 'file') return;

    let blob: Blob;

    if (isRealFs && node.handle) {
      try {
        const realFileObj = await node.handle.getFile();
        blob = realFileObj;
      } catch (err: any) {
        showToast('获取物理文件失败: ' + err.message, 'error');
        return;
      }
    } else {
      const contentStr = node.content || '';
      if (contentStr.startsWith('data:image/')) {
        try {
          const base64Data = contentStr.split(',')[1];
          const byteCharacters = atob(base64Data);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          blob = new Blob([byteArray], { type: node.mimeType });
        } catch {
          blob = new Blob([contentStr], { type: 'text/plain' });
        }
      } else {
        blob = new Blob([contentStr], { type: node.mimeType || 'text/plain' });
      }
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = node.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`正在下载文件 "${node.name}"...`);
  };

  // Close Mobile sidebar when a link is clicked
  const handleNavigateFolder = (id: string | null) => {
    setCurrentFolderId(id);
    setIsMobileSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-gray-50/50 overflow-hidden font-sans antialiased text-gray-800">
      
      {/* 1. TOAST ALERTS */}
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-2 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-xl border border-gray-800 animate-slide-down">
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
          )}
          <span className="text-xs font-semibold select-none">{toast.message}</span>
        </div>
      )}

      {/* 2. MOBILE HEADER BAR */}
      <div className="md:hidden bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between w-full absolute top-0 left-0 z-40 select-none">
        <div className="flex items-center space-x-2.5">
          <div className="h-8 w-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white shadow-xs">
            <HardDrive className="h-4.5 w-4.5" />
          </div>
          <span className="font-bold text-gray-900 tracking-tight text-xs">本地文件管理器</span>
        </div>
        <button
          onClick={() => setIsMobileSidebarOpen(true)}
          className="p-1.5 hover:bg-gray-50 rounded-lg text-gray-500"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* 3. RESPONSIVE SIDEBAR FOR DESKTOP */}
      <div className="hidden md:block h-full shrink-0">
        <Sidebar
          fs={isRealFs ? realFs : fs}
          currentFolderId={currentFolderId}
          setCurrentFolderId={handleNavigateFolder}
          activeSection={activeSection}
          setActiveSection={(sec) => {
            setActiveSection(sec);
            setIsMobileSidebarOpen(false);
          }}
          totalSizeFormatted={totalSizeFormatted}
          usedPercentage={usedPercentage}
          isRealFs={isRealFs}
          realRootDirName={realRootDirName}
          onMountRealFs={handleMountRealFs}
          onDisconnectRealFs={handleDisconnectRealFs}
        />
      </div>

      {/* 4. MOBILE SIDEBAR DRAWER OVERLAY */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {/* Backdrop */}
          <div 
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          />
          {/* Sidebar Panel */}
          <div className="relative flex flex-col w-64 max-w-xs bg-white h-full shadow-2xl animate-slide-right">
            <button
              onClick={() => setIsMobileSidebarOpen(false)}
              className="absolute top-4 right-4 text-gray-400 p-1 rounded-lg hover:bg-gray-50"
            >
              <X className="h-5 w-5" />
            </button>
            <Sidebar
              fs={isRealFs ? realFs : fs}
              currentFolderId={currentFolderId}
              setCurrentFolderId={handleNavigateFolder}
              activeSection={activeSection}
              setActiveSection={(sec) => {
                setActiveSection(sec);
                setIsMobileSidebarOpen(false);
              }}
              totalSizeFormatted={totalSizeFormatted}
              usedPercentage={usedPercentage}
              isRealFs={isRealFs}
              realRootDirName={realRootDirName}
              onMountRealFs={handleMountRealFs}
              onDisconnectRealFs={handleDisconnectRealFs}
            />
          </div>
        </div>
      )}

      {/* 5. MAIN WORKSPACE AREA */}
      <div className="flex-1 flex flex-col h-full overflow-hidden pt-[53px] md:pt-0">
        
        {/* Dynamic Actions Dashboard / Top Toolbar */}
        <Dashboard
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onNewFolder={handleNewFolder}
          onNewFile={handleNewFile}
          onUploadFile={handleUploadFile}
          viewMode={viewMode}
          setViewMode={setViewMode}
          activeSection={activeSection}
          onEmptyTrash={handleEmptyTrash}
        />

        {/* Dynamic Navigation Breadcrumbs */}
        <Breadcrumbs
          fs={fs}
          currentFolderId={currentFolderId}
          setCurrentFolderId={setCurrentFolderId}
          activeSection={activeSection}
          setActiveSection={setActiveSection}
        />

        {/* Core Files Workstage */}
        <FileGrid
          fs={fs}
          nodes={visibleNodes}
          viewMode={viewMode}
          onOpenFolder={(id) => {
            setActiveSection('all');
            setCurrentFolderId(id);
          }}
          onOpenFile={(id) => setPreviewNodeId(id)}
          onRename={handleRename}
          onMove={(id) => setMovingNodeId(id)}
          onDelete={handleDelete}
          onRestore={handleRestore}
          onToggleFavorite={handleToggleFavorite}
          onDownload={handleDownloadFile}
          activeSection={activeSection}
          draggedNodeId={draggedNodeId}
          setDraggedNodeId={setDraggedNodeId}
          onMoveNodeDirectly={handleMoveNodeDirectly}
        />
      </div>

      {/* 6. MODALS & SLIDEOVER PANELS */}

      {/* Move Target Folder selector */}
      {movingNodeId && (
        <MoveModal
          fs={fs}
          nodeId={movingNodeId}
          onClose={() => setMovingNodeId(null)}
          onConfirmMove={handleConfirmMove}
        />
      )}

      {/* Document Viewer / Code & Markdown Editor Panel */}
      {previewNodeId && fs[previewNodeId] && (
        <FilePreview
          node={fs[previewNodeId]}
          onClose={() => setPreviewNodeId(null)}
          onSaveContent={handleSaveFileContent}
          onDownload={handleDownloadFile}
        />
      )}
    </div>
  );
}
