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
    const allNodes = Object.values(fs) as FileNode[];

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
      list = getChildren(fs, currentFolderId, false);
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

  // 1. Create Folder
  const handleNewFolder = () => {
    const defaultName = '新建文件夹';
    const uniqueName = generateUniqueName(fs, currentFolderId, defaultName, 'directory');
    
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
  };

  // 2. Create File
  const handleNewFile = () => {
    const defaultName = '未命名文件.txt';
    const uniqueName = generateUniqueName(fs, currentFolderId, defaultName, 'file');
    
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

    // Automatically open the new file inside our live editor preview
    setPreviewNodeId(newFileId);
    showToast(`新建文件 "${uniqueName}" 成功`);
  };

  // 3. Rename File/Folder
  const handleRename = (id: string, newName: string) => {
    const node = fs[id];
    if (!node) return;

    if (nameExistsInDir(fs, node.parentId, newName, id)) {
      showToast(`当前目录下已存在同名项目 "${newName}"`, 'error');
      return;
    }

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
  };

  // 4. Move Node Direct Drop / Target Parent Selector
  const handleMoveNodeDirectly = (sourceId: string, targetParentId: string | null) => {
    const sourceNode = fs[sourceId];
    if (!sourceNode) return;

    // Check if target directory already contains a file with same name
    if (nameExistsInDir(fs, targetParentId, sourceNode.name)) {
      showToast(`目标文件夹已包含同名项目 "${sourceNode.name}"`, 'error');
      return;
    }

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
  };

  // 5. Move modal callback
  const handleConfirmMove = (id: string, targetParentId: string | null) => {
    handleMoveNodeDirectly(id, targetParentId);
    setMovingNodeId(null);
  };

  // 6. Delete / Recycle Node
  const handleDelete = (id: string) => {
    const node = fs[id];
    if (!node) return;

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
    const node = fs[id];
    if (!node || node.type !== 'file') return;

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
  };

  // 10. Update/Save file text content inside live editor
  const handleSaveFileContent = (id: string, content: string) => {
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
  };

  // 11. Native File Upload
  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: any) => {
      // Enforce total 50MB space limit
      if (totalSize + file.size > 50 * 1024 * 1024) {
        showToast('存储空间已满！最大可用配额为 50MB。', 'error');
        return;
      }

      const reader = new FileReader();
      const isImage = file.type.startsWith('image/');

      reader.onload = (event) => {
        const fileContent = event.target?.result as string;
        const uniqueName = generateUniqueName(fs, currentFolderId, file.name, 'file');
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
      };

      if (isImage) {
        // Read image files as base64 data url for direct visual display
        reader.readAsDataURL(file);
      } else {
        // Read text/code files as plain text
        reader.readAsText(file);
      }
    });
  };

  // 12. Virtual File Download
  const handleDownloadFile = (id: string) => {
    const node = fs[id];
    if (!node || node.type !== 'file') return;

    const contentStr = node.content || '';
    let blob: Blob;

    if (contentStr.startsWith('data:image/')) {
      // Decode base64 back into binary blob for downloaded image files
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

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = node.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`正在为您下载文件 "${node.name}"...`);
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
          fs={fs}
          currentFolderId={currentFolderId}
          setCurrentFolderId={handleNavigateFolder}
          activeSection={activeSection}
          setActiveSection={(sec) => {
            setActiveSection(sec);
            setIsMobileSidebarOpen(false);
          }}
          totalSizeFormatted={totalSizeFormatted}
          usedPercentage={usedPercentage}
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
              fs={fs}
              currentFolderId={currentFolderId}
              setCurrentFolderId={handleNavigateFolder}
              activeSection={activeSection}
              setActiveSection={(sec) => {
                setActiveSection(sec);
                setIsMobileSidebarOpen(false);
              }}
              totalSizeFormatted={totalSizeFormatted}
              usedPercentage={usedPercentage}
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
