import React, { useState } from 'react';
import { 
  Folder, 
  FileText, 
  Image as ImageIcon, 
  FileCode, 
  File, 
  MoreVertical, 
  Trash2, 
  Download, 
  Edit3, 
  FolderInput, 
  Star, 
  RotateCcw,
  Eye,
  AlertCircle
} from 'lucide-react';
import { FileNode, FileSystem, ViewMode } from '../types';
import { formatBytes, getFileExtension } from '../utils/fsUtils';

interface FileGridProps {
  fs: FileSystem;
  nodes: FileNode[];
  viewMode: ViewMode;
  onOpenFolder: (id: string) => void;
  onOpenFile: (id: string) => void;
  onRename: (id: string, newName: string) => void;
  onMove: (id: string) => void;
  onDelete: (id: string) => void;
  onRestore: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onDownload: (id: string) => void;
  activeSection: 'all' | 'favorites' | 'recent' | 'trash';
  draggedNodeId: string | null;
  setDraggedNodeId: (id: string | null) => void;
  onMoveNodeDirectly: (sourceId: string, targetParentId: string | null) => void;
}

export default function FileGrid({
  fs,
  nodes,
  viewMode,
  onOpenFolder,
  onOpenFile,
  onRename,
  onDelete,
  onRestore,
  onToggleFavorite,
  onDownload,
  onMove,
  activeSection,
  draggedNodeId,
  setDraggedNodeId,
  onMoveNodeDirectly,
}: FileGridProps) {
  // Store which item has its context menu open
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  // Store which item is being renamed in-place
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Handle Drag & Drop
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedNodeId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, targetNode: FileNode) => {
    if (targetNode.type === 'directory' && draggedNodeId !== targetNode.id) {
      e.preventDefault();
    }
  };

  const handleDrop = (e: React.DragEvent, targetFolderId: string | null) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain') || draggedNodeId;
    if (sourceId && sourceId !== targetFolderId) {
      onMoveNodeDirectly(sourceId, targetFolderId);
    }
    setDraggedNodeId(null);
  };

  const handleDragEnd = () => {
    setDraggedNodeId(null);
  };

  React.useEffect(() => {
    const closeMenu = () => setActiveMenuId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const handleMenuClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setActiveMenuId(activeMenuId === id ? null : id);
  };

  const startRename = (e: React.MouseEvent, node: FileNode) => {
    e.stopPropagation();
    setRenameId(node.id);
    setRenameValue(node.name);
    setActiveMenuId(null);
  };

  const submitRename = (id: string) => {
    if (renameValue.trim() && renameValue !== fs[id]?.name) {
      onRename(id, renameValue.trim());
    }
    setRenameId(null);
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === 'Enter') {
      submitRename(id);
    } else if (e.key === 'Escape') {
      setRenameId(null);
    }
  };

  const getIcon = (node: FileNode) => {
    if (node.type === 'directory') {
      return <Folder className="h-10 w-10 text-amber-400 shrink-0 fill-amber-400/10" />;
    }

    const ext = getFileExtension(node.name);
    switch (ext) {
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'svg':
      case 'webp':
        return <ImageIcon className="h-10 w-10 text-emerald-500 shrink-0" />;
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
      case 'html':
      case 'css':
      case 'json':
        return <FileCode className="h-10 w-10 text-purple-500 shrink-0" />;
      case 'md':
      case 'txt':
      case 'doc':
      case 'docx':
        return <FileText className="h-10 w-10 text-blue-500 shrink-0" />;
      default:
        return <File className="h-10 w-10 text-gray-400 shrink-0" />;
    }
  };

  const getSmallIcon = (node: FileNode) => {
    if (node.type === 'directory') {
      return <Folder className="h-4.5 w-4.5 text-amber-500 fill-amber-500/10 shrink-0" />;
    }

    const ext = getFileExtension(node.name);
    switch (ext) {
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'svg':
      case 'webp':
        return <ImageIcon className="h-4.5 w-4.5 text-emerald-500 shrink-0" />;
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
      case 'html':
      case 'css':
      case 'json':
        return <FileCode className="h-4.5 w-4.5 text-purple-500 shrink-0" />;
      case 'md':
      case 'txt':
      case 'doc':
      case 'docx':
        return <FileText className="h-4.5 w-4.5 text-blue-500 shrink-0" />;
      default:
        return <File className="h-4.5 w-4.5 text-gray-400 shrink-0" />;
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  if (nodes.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 bg-white select-none">
        <div className="h-16 w-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 mb-4 border border-gray-100">
          <AlertCircle className="h-8 w-8 text-gray-400" />
        </div>
        <h3 className="text-sm font-semibold text-gray-800">未找到任何项目</h3>
        <p className="text-xs text-gray-400 max-w-xs text-center mt-1 leading-normal">
          {activeSection === 'trash' 
            ? '回收站空空如也，您可以放心地删除文件。' 
            : activeSection === 'favorites' 
            ? '收藏夹目前是空的，右键点击文件将其加入收藏。'
            : '此目录没有文件。点击右上角可以新建文件、文件夹或上传本地文件。'}
        </p>
      </div>
    );
  }

  // Floating Context Menu Component to reduce clutter
  const renderContextMenu = (node: FileNode) => (
    <div
      onClick={(e) => e.stopPropagation()}
      className="absolute right-2 top-8 z-30 w-44 bg-white border border-gray-100 rounded-xl shadow-xl py-1 text-left select-none"
    >
      {node.isTrash ? (
        <>
          <button
            onClick={() => onRestore(node.id)}
            className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5 text-indigo-500" />
            <span>恢复项目</span>
          </button>
          <button
            onClick={() => onDelete(node.id)}
            className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>彻底删除</span>
          </button>
        </>
      ) : (
        <>
          <button
            onClick={() => {
              node.type === 'directory' ? onOpenFolder(node.id) : onOpenFile(node.id);
              setActiveMenuId(null);
            }}
            className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Eye className="h-3.5 w-3.5 text-gray-400" />
            <span>{node.type === 'directory' ? '进入文件夹' : '查看/编辑'}</span>
          </button>
          <button
            onClick={(e) => startRename(e, node)}
            className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Edit3 className="h-3.5 w-3.5 text-gray-400" />
            <span>重命名</span>
          </button>
          <button
            onClick={() => {
              onMove(node.id);
              setActiveMenuId(null);
            }}
            className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <FolderInput className="h-3.5 w-3.5 text-gray-400" />
            <span>移动到...</span>
          </button>
          {node.type === 'file' && (
            <>
              <button
                onClick={() => {
                  onToggleFavorite(node.id);
                  setActiveMenuId(null);
                }}
                className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Star className={`h-3.5 w-3.5 ${node.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-gray-400'}`} />
                <span>{node.isFavorite ? '取消收藏' : '加入收藏'}</span>
              </button>
              <button
                onClick={() => {
                  onDownload(node.id);
                  setActiveMenuId(null);
                }}
                className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-gray-400" />
                <span>下载文件</span>
              </button>
            </>
          )}
          <div className="border-t border-gray-50 my-1" />
          <button
            onClick={() => {
              onDelete(node.id);
              setActiveMenuId(null);
            }}
            className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>移到回收站</span>
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="p-6 overflow-y-auto flex-1 bg-white">
      {viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
          {nodes.map(node => {
            const isRenaming = renameId === node.id;
            const isSelected = activeMenuId === node.id;

            return (
              <div
                key={node.id}
                draggable={!isRenaming}
                onDragStart={(e) => handleDragStart(e, node.id)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => handleDragOver(e, node)}
                onDrop={(e) => handleDrop(e, node.id)}
                onDoubleClick={() => {
                  if (isRenaming) return;
                  node.type === 'directory' ? onOpenFolder(node.id) : onOpenFile(node.id);
                }}
                className={`group relative flex flex-col items-center justify-center p-4 rounded-xl border border-gray-100 bg-white hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-50/20 transition-all duration-200 cursor-pointer text-center select-none ${
                  draggedNodeId === node.id ? 'opacity-40 border-dashed border-indigo-400' : ''
                } ${isSelected ? 'border-indigo-200 shadow-md ring-2 ring-indigo-500/5' : ''}`}
              >
                {/* Favorites & Context menu actions row */}
                <div className="absolute top-2 left-2 right-2 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  {node.type === 'file' && !node.isTrash ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(node.id);
                      }}
                      className="p-1 rounded-md hover:bg-gray-50 text-amber-400 transition-all"
                    >
                      <Star className={`h-3.5 w-3.5 ${node.isFavorite ? 'fill-amber-400' : ''}`} />
                    </button>
                  ) : <div />}

                  <button
                    onClick={(e) => handleMenuClick(e, node.id)}
                    className="p-1 rounded-md hover:bg-gray-50 text-gray-400 hover:text-gray-700 transition-all"
                  >
                    <MoreVertical className="h-3.5 w-3.5" />
                  </button>
                </div>

                {node.isFavorite && !isRenaming && (
                  <div className="absolute top-2.5 left-2.5 text-amber-500 group-hover:opacity-0 transition-opacity">
                    <Star className="h-3 w-3 fill-amber-500" />
                  </div>
                )}

                <div className="mb-3.5 mt-2 flex items-center justify-center">
                  {getIcon(node)}
                </div>

                {isRenaming ? (
                  <input
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => submitRename(node.id)}
                    onKeyDown={(e) => handleRenameKeyDown(e, node.id)}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                    className="w-full text-xs text-center border-2 border-indigo-500 rounded-lg px-1.5 py-0.5 focus:outline-none bg-white font-medium"
                  />
                ) : (
                  <div className="w-full">
                    <p className="text-xs font-semibold text-gray-800 truncate px-1" title={node.name}>
                      {node.name}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5 font-medium font-mono">
                      {node.type === 'directory' ? '文件夹' : formatBytes(node.size)}
                    </p>
                  </div>
                )}

                {activeMenuId === node.id && renderContextMenu(node)}
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="border border-gray-100 rounded-xl overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-bold text-gray-500 uppercase tracking-wider select-none">
                <th className="py-3 px-4">名称</th>
                <th className="py-3 px-4">类型</th>
                <th className="py-3 px-4">大小</th>
                <th className="py-3 px-4 hidden md:table-cell">修改时间</th>
                <th className="py-3 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {nodes.map(node => {
                const isRenaming = renameId === node.id;
                const isSelected = activeMenuId === node.id;

                return (
                  <tr
                    key={node.id}
                    draggable={!isRenaming}
                    onDragStart={(e) => handleDragStart(e, node.id)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => handleDragOver(e, node)}
                    onDrop={(e) => handleDrop(e, node.id)}
                    onDoubleClick={() => {
                      if (isRenaming) return;
                      node.type === 'directory' ? onOpenFolder(node.id) : onOpenFile(node.id);
                    }}
                    className={`group border-b border-gray-50 hover:bg-indigo-50/10 cursor-pointer transition-colors ${
                      draggedNodeId === node.id ? 'opacity-40 bg-dashed' : ''
                    } ${isSelected ? 'bg-indigo-50/20' : ''}`}
                  >
                    {/* Name Column */}
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        {/* Favorite button for files */}
                        {node.type === 'file' && !node.isTrash ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(node.id);
                            }}
                            className="text-gray-300 hover:text-amber-500 transition-colors shrink-0"
                          >
                            <Star className={`h-3.5 w-3.5 ${node.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
                          </button>
                        ) : (
                          <div className="w-3.5" />
                        )}

                        <div className="shrink-0">
                          {getSmallIcon(node)}
                        </div>

                        {isRenaming ? (
                          <input
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => submitRename(node.id)}
                            onKeyDown={(e) => handleRenameKeyDown(e, node.id)}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs border-2 border-indigo-500 rounded-lg px-2 py-0.5 focus:outline-none bg-white font-medium max-w-xs"
                          />
                        ) : (
                          <span className="text-xs font-semibold text-gray-800 truncate max-w-sm block" title={node.name}>
                            {node.name}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Type Column */}
                    <td className="py-3 px-4 text-xs font-medium text-gray-500">
                      {node.type === 'directory' ? '文件夹' : getFileExtension(node.name).toUpperCase() || '文件'}
                    </td>

                    {/* Size Column */}
                    <td className="py-3 px-4 text-xs font-medium text-gray-500 font-mono">
                      {node.type === 'directory' ? '--' : formatBytes(node.size)}
                    </td>

                    {/* Modified Date Column */}
                    <td className="py-3 px-4 text-xs font-medium text-gray-400 font-mono hidden md:table-cell">
                      {formatTime(node.updatedAt)}
                    </td>

                    {/* Actions Column */}
                    <td className="py-3 px-4 text-right relative">
                      <button
                        onClick={(e) => handleMenuClick(e, node.id)}
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-all inline-block"
                      >
                        <MoreVertical className="h-3.5 w-3.5" />
                      </button>

                      {activeMenuId === node.id && renderContextMenu(node)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
export { FileGrid };
