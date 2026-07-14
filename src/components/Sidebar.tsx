import React, { useState } from 'react';
import { 
  Folder, 
  FolderOpen, 
  Star, 
  Clock, 
  Trash2, 
  ChevronDown, 
  ChevronRight, 
  Home, 
  Image, 
  FileCode, 
  FileText,
  HardDrive,
  Unlink,
  Link
} from 'lucide-react';
import { FileNode, FileSystem } from '../types';

interface SidebarProps {
  fs: FileSystem;
  currentFolderId: string | null;
  setCurrentFolderId: (id: string | null) => void;
  activeSection: string;
  setActiveSection: (section: 'all' | 'favorites' | 'recent' | 'trash') => void;
  totalSizeFormatted: string;
  usedPercentage: number;
  isRealFs: boolean;
  realRootDirName: string;
  onMountRealFs: () => void;
  onDisconnectRealFs: () => void;
}

export default function Sidebar({
  fs,
  currentFolderId,
  setCurrentFolderId,
  activeSection,
  setActiveSection,
  totalSizeFormatted,
  usedPercentage,
  isRealFs,
  realRootDirName,
  onMountRealFs,
  onDisconnectRealFs,
}: SidebarProps) {
  // Store which folder IDs are expanded in the tree view
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    'docs_folder': true,
    'projects_folder': false,
    'images_folder': false,
  });

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedFolders(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleFolderClick = (id: string) => {
    setActiveSection('all');
    setCurrentFolderId(id);
  };

  // Recursively render directory tree
  const renderTreeNodes = (parentId: string | null, depth = 0) => {
    // If we are in real FS mode and parentId is null, the top level is 'real_root'
    const targetParentId = isRealFs && parentId === null ? 'real_root' : parentId;

    // Get non-trashed sub-folders
    const folders = Object.values(fs).filter(
      node => node.type === 'directory' && node.parentId === targetParentId && !node.isTrash
    );

    if (folders.length === 0) return null;

    return (
      <ul className="space-y-1 mt-1">
        {folders.map(folder => {
          const isExpanded = expandedFolders[folder.id];
          const isSelected = activeSection === 'all' && currentFolderId === folder.id;
          const hasChildren = Object.values(fs).some(
            node => node.type === 'directory' && node.parentId === folder.id && !node.isTrash
          );

          return (
            <li key={folder.id}>
              <div
                onClick={() => handleFolderClick(folder.id)}
                className={`group flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer text-sm font-medium transition-all ${
                  isSelected
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
                style={{ paddingLeft: `${Math.max(8, depth * 12 + 8)}px` }}
              >
                <div className="flex items-center space-x-2 overflow-hidden">
                  <button
                    onClick={(e) => toggleExpand(folder.id, e)}
                    className={`p-0.5 rounded hover:bg-gray-200/50 text-gray-400 hover:text-gray-600 transition-colors ${
                      !hasChildren && 'invisible'
                    }`}
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {isExpanded ? (
                    <FolderOpen className={`h-4 w-4 shrink-0 ${isSelected ? 'text-indigo-600' : 'text-amber-500'}`} />
                  ) : (
                    <Folder className={`h-4 w-4 shrink-0 ${isSelected ? 'text-indigo-600' : 'text-amber-500'}`} />
                  )}
                  <span className="truncate text-xs">{folder.name}</span>
                </div>
              </div>

              {isExpanded && renderTreeNodes(folder.id, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <aside className="w-64 border-r border-gray-100 bg-white flex flex-col h-full shrink-0 select-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-gray-50 flex items-center space-x-2.5">
        <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-sm shadow-indigo-100">
          <HardDrive className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-bold text-gray-900 tracking-tight leading-none text-sm">
            {isRealFs ? '本地物理空间' : '本地虚拟空间'}
          </h1>
          <span className="text-[10px] text-gray-400 font-medium">Web File Manager</span>
        </div>
      </div>

      {/* Main Navigation Section */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Physical Local Folder Mounting Panel */}
        <div className="bg-gray-50/50 rounded-2xl p-3 border border-gray-100 flex flex-col space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">本地物理挂载</span>
            {isRealFs ? (
              <span className="flex items-center text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full mr-1 animate-pulse" />
                已连接
              </span>
            ) : (
              <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                演示中
              </span>
            )}
          </div>

          {isRealFs ? (
            <div className="space-y-2">
              <div className="flex items-center space-x-2 bg-white border border-gray-100 p-2 rounded-xl">
                <FolderOpen className="h-4.5 w-4.5 text-indigo-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-800 truncate leading-none">{realRootDirName}</p>
                  <p className="text-[9px] text-gray-400 mt-0.5">物理硬盘真实读写</p>
                </div>
              </div>
              <button
                onClick={onDisconnectRealFs}
                className="w-full py-1.5 px-3 rounded-xl border border-rose-100 bg-rose-50/30 text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-all text-[11px] font-bold flex items-center justify-center space-x-1.5"
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>断开物理挂载</span>
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-[10px] text-gray-500 leading-normal">
                可直接关联并管理您电脑上的真实本地文件夹（支持移动、重命名、删除及实时保存编辑）。
              </p>
              <button
                onClick={onMountRealFs}
                className="w-full py-2 px-3 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 active:scale-98 transition-all text-[11px] font-bold flex items-center justify-center space-x-1.5 shadow-sm shadow-indigo-100"
              >
                <Link className="h-3.5 w-3.5" />
                <span>挂载本地文件夹</span>
              </button>
            </div>
          )}
        </div>

        <div>
          <h2 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">快捷访问</h2>
          <ul className="space-y-1">
            <li>
              <button
                onClick={() => {
                  setActiveSection('all');
                  setCurrentFolderId(isRealFs ? 'real_root' : null);
                }}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  activeSection === 'all' && (currentFolderId === null || currentFolderId === 'real_root')
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Home className="h-4 w-4 shrink-0" />
                <span>所有文件</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => setActiveSection('favorites')}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  activeSection === 'favorites'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Star className="h-4 w-4 shrink-0 text-amber-500 fill-amber-500/10" />
                <span>收藏夹</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => setActiveSection('recent')}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  activeSection === 'recent'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Clock className="h-4 w-4 shrink-0 text-sky-500" />
                <span>最近修改</span>
              </button>
            </li>
            {!isRealFs && (
              <li>
                <button
                  onClick={() => setActiveSection('trash')}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    activeSection === 'trash'
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Trash2 className="h-4 w-4 shrink-0 text-rose-500" />
                  <span>回收站</span>
                </button>
              </li>
            )}
          </ul>
        </div>

        {/* Categories Section - Only show in virtual state */}
        {!isRealFs && (
          <div>
            <h2 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">常用目录</h2>
            <ul className="space-y-1">
              {['docs_folder', 'projects_folder', 'images_folder'].map(id => {
                const folder = fs[id];
                if (!folder) return null;

                let icon = <Folder className="h-4 w-4 text-amber-500" />;
                if (id === 'docs_folder') icon = <FileText className="h-4 w-4 text-blue-500" />;
                if (id === 'projects_folder') icon = <FileCode className="h-4 w-4 text-purple-500" />;
                if (id === 'images_folder') icon = <Image className="h-4 w-4 text-emerald-500" />;

                const isSelected = activeSection === 'all' && currentFolderId === id;

                return (
                  <li key={id}>
                    <button
                      onClick={() => handleFolderClick(id)}
                      className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-indigo-50 text-indigo-700 font-semibold'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      {icon}
                      <span className="truncate">{folder.name.split(' ')[0]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Directory Tree */}
        <div>
          <div className="flex items-center justify-between px-2 mb-1">
            <h2 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
              {isRealFs ? '物理目录树' : '虚拟目录树'}
            </h2>
          </div>
          <div className="border border-gray-50 rounded-lg p-1 max-h-60 overflow-y-auto">
            {renderTreeNodes(null)}
          </div>
        </div>
      </div>

      {/* Storage usage indicator */}
      <div className="p-4 border-t border-gray-50 bg-gray-50/50">
        {isRealFs ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-indigo-600">
              <span>磁盘空间限制</span>
              <span>无限制 (本机电脑规格)</span>
            </div>
            <p className="text-[10px] text-gray-400 leading-normal">
              当前运行于物理硬盘连接模式，所有操作均实时且安全地写入至您的硬盘中。
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-gray-500">
              <span>存储虚拟用量</span>
              <span>{totalSizeFormatted} / 50 MB</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
              <div 
                className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, usedPercentage)}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 leading-normal">
              虚拟空间基于 LocalStorage 运行，清除浏览器缓存可能会清空此数据。
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
