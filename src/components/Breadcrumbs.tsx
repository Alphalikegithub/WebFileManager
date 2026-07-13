import React from 'react';
import { ChevronRight, Home, Star, Clock, Trash2, Folder } from 'lucide-react';
import { FileNode, FileSystem } from '../types';
import { getPath } from '../utils/fsUtils';

interface BreadcrumbsProps {
  fs: FileSystem;
  currentFolderId: string | null;
  setCurrentFolderId: (id: string | null) => void;
  activeSection: 'all' | 'favorites' | 'recent' | 'trash';
  setActiveSection: (section: 'all' | 'favorites' | 'recent' | 'trash') => void;
}

export default function Breadcrumbs({
  fs,
  currentFolderId,
  setCurrentFolderId,
  activeSection,
  setActiveSection,
}: BreadcrumbsProps) {
  
  const handleRootClick = () => {
    setActiveSection('all');
    setCurrentFolderId(null);
  };

  const handleFolderClick = (id: string) => {
    setActiveSection('all');
    setCurrentFolderId(id);
  };

  if (activeSection !== 'all') {
    let icon = <Star className="h-4 w-4 text-amber-500 shrink-0" />;
    let label = '收藏夹';

    if (activeSection === 'recent') {
      icon = <Clock className="h-4 w-4 text-sky-500 shrink-0" />;
      label = '最近修改';
    } else if (activeSection === 'trash') {
      icon = <Trash2 className="h-4 w-4 text-rose-500 shrink-0" />;
      label = '回收站';
    }

    return (
      <div className="flex items-center space-x-2 text-xs font-medium text-gray-500 py-3 px-6 bg-white border-b border-gray-50 select-none">
        <button 
          onClick={handleRootClick}
          className="flex items-center space-x-1 text-gray-400 hover:text-gray-900 transition-colors"
        >
          <Home className="h-3.5 w-3.5" />
          <span>所有文件</span>
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-gray-300 shrink-0" />
        <div className="flex items-center space-x-1.5 text-gray-800 font-semibold bg-gray-50 px-2 py-0.5 rounded-md">
          {icon}
          <span>{label}</span>
        </div>
      </div>
    );
  }

  const path = getPath(fs, currentFolderId);

  return (
    <div className="flex items-center space-x-1.5 text-xs font-medium text-gray-500 py-3.5 px-6 bg-white border-b border-gray-50 overflow-x-auto whitespace-nowrap select-none scrollbar-none">
      <button
        onClick={handleRootClick}
        className="flex items-center space-x-1 text-gray-400 hover:text-gray-900 transition-colors shrink-0"
      >
        <Home className="h-3.5 w-3.5" />
        <span className="text-xs">根目录</span>
      </button>

      {path.map((folder, index) => {
        const isLast = index === path.length - 1;

        return (
          <React.Fragment key={folder.id}>
            <ChevronRight className="h-3.5 w-3.5 text-gray-300 shrink-0" />
            {isLast ? (
              <span className="text-gray-800 font-semibold bg-gray-50 px-2 py-1 rounded-md max-w-[160px] truncate shrink-0">
                {folder.name}
              </span>
            ) : (
              <button
                onClick={() => handleFolderClick(folder.id)}
                className="text-gray-500 hover:text-gray-900 transition-colors hover:underline max-w-[160px] truncate shrink-0"
              >
                {folder.name}
              </button>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
