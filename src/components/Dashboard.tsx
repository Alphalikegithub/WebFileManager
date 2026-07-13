import React, { useRef } from 'react';
import { 
  Search, 
  FolderPlus, 
  FilePlus, 
  Upload, 
  LayoutGrid, 
  List, 
  Trash2,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { ViewMode } from '../types';

interface DashboardProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onNewFolder: () => void;
  onNewFile: () => void;
  onUploadFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  activeSection: 'all' | 'favorites' | 'recent' | 'trash';
  onEmptyTrash: () => void;
}

export default function Dashboard({
  searchQuery,
  setSearchQuery,
  onNewFolder,
  onNewFile,
  onUploadFile,
  viewMode,
  setViewMode,
  activeSection,
  onEmptyTrash,
}: DashboardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="bg-white border-b border-gray-50 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 select-none">
      
      {/* Left side: Search bar */}
      <div className="relative flex-1 max-w-md">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
          <Search className="h-4 w-4" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="在当前视角内搜索文件或文件夹..."
          className="block w-full pl-10 pr-9 py-2 border border-gray-100 rounded-xl text-xs bg-gray-50/50 hover:bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder-gray-400"
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Right side: Operations & Grid/List view toggle */}
      <div className="flex items-center gap-3 justify-end">
        {/* Trash Actions */}
        {activeSection === 'trash' ? (
          <button
            onClick={onEmptyTrash}
            className="flex items-center space-x-1.5 px-3 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-xs font-semibold transition-all shadow-xs"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>清空回收站</span>
          </button>
        ) : (
          /* Normal Actions */
          <>
            <button
              onClick={onNewFolder}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-xl text-xs font-semibold transition-all"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>新建文件夹</span>
            </button>

            <button
              onClick={onNewFile}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-semibold transition-all"
            >
              <FilePlus className="h-3.5 w-3.5" />
              <span>新建文件</span>
            </button>

            <button
              onClick={handleUploadClick}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-100 rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>上传文件</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={onUploadFile}
              className="hidden"
              multiple
            />
          </>
        )}

        <div className="h-6 w-px bg-gray-100 mx-1 hidden sm:block" />

        {/* View Mode Toggle */}
        <div className="flex items-center bg-gray-50 p-1 rounded-lg border border-gray-100">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'grid'
                ? 'bg-white text-gray-800 shadow-xs'
                : 'text-gray-400 hover:text-gray-600'
            }`}
            title="网格视图"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'list'
                ? 'bg-white text-gray-800 shadow-xs'
                : 'text-gray-400 hover:text-gray-600'
            }`}
            title="列表视图"
          >
            <List className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
