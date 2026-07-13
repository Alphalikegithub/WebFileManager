import { FileNode, FileSystem } from '../types';

/**
 * Get children of a specific directory
 */
export const getChildren = (fs: FileSystem, parentId: string | null, includeTrash = false): FileNode[] => {
  return Object.values(fs).filter(node => {
    // If we are looking for non-trash, filter out trashed files
    if (!includeTrash && node.isTrash) return false;
    // If we are showing the Trash folder itself, this function is handled separately
    return node.parentId === parentId;
  });
};

/**
 * Get the breadcrumb path from the root down to a given folder/file node
 */
export const getPath = (fs: FileSystem, nodeId: string | null): FileNode[] => {
  const path: FileNode[] = [];
  let currentId = nodeId;

  while (currentId) {
    const node = fs[currentId];
    if (!node) break;
    path.unshift(node);
    currentId = node.parentId;
  }

  return path;
};

/**
 * Get all descendants (recursive children) of a directory
 */
export const getRecursiveChildrenIds = (fs: FileSystem, parentId: string): string[] => {
  const ids: string[] = [];
  const queue = [parentId];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const children = Object.values(fs).filter(node => node.parentId === currentId);
    for (const child of children) {
      ids.push(child.id);
      if (child.type === 'directory') {
        queue.push(child.id);
      }
    }
  }

  return ids;
};

/**
 * Check if folder A is a parent/ancestor of folder B (to prevent cycles when moving)
 */
export const isAncestor = (fs: FileSystem, potentialAncestorId: string, nodeId: string | null): boolean => {
  if (!nodeId) return false;
  let currentId: string | null = nodeId;

  while (currentId) {
    if (currentId === potentialAncestorId) return true;
    const node = fs[currentId];
    currentId = node ? node.parentId : null;
  }

  return false;
};

/**
 * Check if a file/folder name already exists in a target directory
 */
export const nameExistsInDir = (
  fs: FileSystem,
  parentId: string | null,
  name: string,
  excludeNodeId?: string
): boolean => {
  return Object.values(fs).some(
    node =>
      !node.isTrash &&
      node.parentId === parentId &&
      node.name.toLowerCase() === name.toLowerCase() &&
      node.id !== excludeNodeId
  );
};

/**
 * Generate a unique file or folder name in a target directory
 */
export const generateUniqueName = (
  fs: FileSystem,
  parentId: string | null,
  baseName: string,
  type: 'file' | 'directory'
): string => {
  let name = baseName;
  let counter = 1;

  if (type === 'file') {
    // Split name and extension
    const dotIndex = baseName.lastIndexOf('.');
    const base = dotIndex !== -1 ? baseName.substring(0, dotIndex) : baseName;
    const ext = dotIndex !== -1 ? baseName.substring(dotIndex) : '';

    while (nameExistsInDir(fs, parentId, name)) {
      name = `${base} (${counter})${ext}`;
      counter++;
    }
  } else {
    while (nameExistsInDir(fs, parentId, name)) {
      name = `${baseName} (${counter})`;
      counter++;
    }
  }

  return name;
};

/**
 * Calculate total size of a node (including folder contents recursively)
 */
export const calculateNodeSize = (fs: FileSystem, nodeId: string): number => {
  const node = fs[nodeId];
  if (!node) return 0;
  if (node.type === 'file') return node.size;

  const descendantIds = getRecursiveChildrenIds(fs, nodeId);
  return descendantIds.reduce((total, id) => {
    const child = fs[id];
    return total + (child && child.type === 'file' ? child.size : 0);
  }, 0);
};

/**
 * Calculate total filesystem size
 */
export const calculateTotalFsSize = (fs: FileSystem): number => {
  return Object.values(fs).reduce((total, node) => {
    if (node.type === 'file' && !node.isTrash) {
      return total + node.size;
    }
    return total;
  }, 0);
};

/**
 * Format bytes into readable string
 */
export const formatBytes = (bytes: number, decimals = 2): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

/**
 * Helper to determine Lucide icon for a file based on name
 */
export const getFileExtension = (name: string): string => {
  const dotIndex = name.lastIndexOf('.');
  return dotIndex !== -1 ? name.substring(dotIndex + 1).toLowerCase() : '';
};
