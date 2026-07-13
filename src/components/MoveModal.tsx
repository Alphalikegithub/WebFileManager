import React, { useState } from 'react';
import { Folder, ChevronRight, X, FolderSymlink, Home } from 'lucide-react';
import { FileNode, FileSystem } from '../types';
import { getPath, isAncestor } from '../utils/fsUtils';

interface MoveModalProps {
  fs: FileSystem;
  nodeId: string;
  onClose: () => void;
  onConfirmMove: (nodeId: string, targetParentId: string | null) => void;
}

export default function MoveModal({
  fs,
  nodeId,
  onClose,
  onConfirmMove,
}: MoveModalProps) {
  const nodeToMove = fs[nodeId];
  // Start with root as target folder
  const [targetFolderId, setTargetFolderId] = useState<string | null>(null);

  if (!nodeToMove) return null;

  // Find all directories that are NOT the node itself AND not descendants of the node itself
  const directories = Object.values(fs).filter(node => {
    if (node.type !== 'directory' || node.isTrash) return false;
    
    // Cannot move a folder into itself
    if (node.id === nodeId) return false;

    // Cannot move a folder into one of its children/descendants (avoids circular trees)
    if (nodeToMove.type === 'directory' && isAncestor(fs, nodeId, node.id)) {
      return false;
    }

    return true;
  });

  // Filter directories by parent
  const currentLevelDirs = directories.filter(dir => dir.parentId === targetFolderId);

  const handleSelectFolder = (id: string | null) => {
    setTargetFolderId(id);
  };

  const currentPath = getPath(fs, targetFolderId);

  const handleConfirm = () => {
    // If the target folder is same as original parent, do nothing or just close
    if (nodeToMove.parentId === targetFolderId) {
      onClose();
      return;
    }
    onConfirmMove(nodeId, targetFolderId);
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-gray-100 flex flex-col overflow-hidden max-h-[80vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FolderSymlink className="h-4.5 w-4.5 text-indigo-500" />
            <h3 className="text-sm font-semibold text-gray-800">移动项目</h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Info panel */}
        <div className="px-6 py-3 bg-gray-50/50 border-b border-gray-50 text-xs">
          <span className="text-gray-400">正在移动项目：</span>
          <span className="font-semibold text-gray-700">{nodeToMove.name}</span>
        </div>

        {/* Directory Navigator */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col">
          {/* Breadcrumbs for Move Target */}
          <div className="flex items-center space-x-1.5 text-[11px] font-medium text-gray-400 mb-4 bg-gray-50 px-2.5 py-1.5 rounded-lg overflow-x-auto whitespace-nowrap">
            <button
              onClick={() => handleSelectFolder(null)}
              className={`hover:text-indigo-600 flex items-center space-x-1 ${targetFolderId === null ? 'text-indigo-600 font-bold' : ''}`}
            >
              <Home className="h-3 w-3" />
              <span>根目录</span>
            </button>
            {currentPath.map(folder => (
              <React.Fragment key={folder.id}>
                <ChevronRight className="h-3 w-3 text-gray-300" />
                <button
                  onClick={() => handleSelectFolder(folder.id)}
                  className={`hover:text-indigo-600 max-w-[100px] truncate ${targetFolderId === folder.id ? 'text-indigo-600 font-bold' : ''}`}
                >
                  {folder.name}
                </button>
              </React.Fragment>
            ))}
          </div>

          <span className="text-xs font-semibold text-gray-500 mb-2.5">选择目标子文件夹：</span>

          {/* List of directories in current level */}
          <div className="flex-1 border border-gray-100 rounded-xl overflow-hidden min-h-[160px] max-h-[260px] overflow-y-auto">
            {targetFolderId !== null && (
              <button
                onClick={() => {
                  const parentFolder = fs[targetFolderId]?.parentId;
                  handleSelectFolder(parentFolder || null);
                }}
                className="w-full flex items-center space-x-2.5 px-4 py-2.5 text-xs text-indigo-500 hover:bg-indigo-50/30 text-left border-b border-gray-50 font-semibold"
              >
                <span>← 返回上一级</span>
              </button>
            )}

            {currentLevelDirs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center text-gray-400">
                <Folder className="h-8 w-8 text-gray-200 mb-1.5" />
                <span className="text-xs">该目录下无可用子文件夹</span>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {currentLevelDirs.map(dir => (
                  <button
                    key={dir.id}
                    onClick={() => handleSelectFolder(dir.id)}
                    className="w-full flex items-center justify-between px-4 py-3 text-xs text-gray-600 hover:bg-gray-50 text-left transition-colors font-medium"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <Folder className="h-4 w-4 text-amber-500 shrink-0 fill-amber-500/10" />
                      <span className="truncate">{dir.name}</span>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 text-gray-300" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-gray-500 hover:text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
          >
            移动到此处
          </button>
        </div>
      </div>
    </div>
  );
}
