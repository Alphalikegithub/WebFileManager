export interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'directory';
  parentId: string | null;
  content?: string; // Content of text/code files, or Base64 data for images
  size: number; // in bytes
  mimeType?: string; // e.g. 'text/markdown', 'image/png', 'application/pdf', etc.
  createdAt: string;
  updatedAt: string;
  isFavorite?: boolean;
  isTrash?: boolean;
  handle?: any; // Browser FileSystemHandle
  parentHandle?: any; // Browser FileSystemDirectoryHandle of its parent folder
}

export type FileSystem = Record<string, FileNode>;

export type ViewMode = 'grid' | 'list';

export type SortField = 'name' | 'size' | 'updatedAt' | 'type';
export type SortOrder = 'asc' | 'desc';

export interface ClipboardState {
  nodeId: string;
  action: 'cut' | 'copy';
}

export interface SidebarSection {
  id: 'all' | 'favorites' | 'recent' | 'trash' | 'documents' | 'images' | 'code';
  label: string;
}
