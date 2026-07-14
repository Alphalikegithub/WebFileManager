import { FileNode } from '../types';

/**
 * Maps extension to mimeType
 */
export function getMimeTypeFromExt(ext: string): string {
  switch (ext) {
    case 'txt': return 'text/plain';
    case 'md': return 'text/markdown';
    case 'json': return 'application/json';
    case 'js': return 'application/javascript';
    case 'jsx': return 'text/javascript';
    case 'ts': return 'application/typescript';
    case 'tsx': return 'application/typescript';
    case 'html': return 'text/html';
    case 'css': return 'text/css';
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'gif': return 'image/gif';
    case 'svg': return 'image/svg+xml';
    case 'webp': return 'image/webp';
    case 'pdf': return 'application/pdf';
    case 'zip': return 'application/zip';
    case 'mp3': return 'audio/mpeg';
    case 'mp4': return 'video/mp4';
    default: return 'application/octet-stream';
  }
}

/**
 * Recursively scans a native browser directory handle and builds a FileNode map.
 */
export async function buildVirtualFsFromDirectory(
  dirHandle: FileSystemDirectoryHandle,
  parentId: string | null = null,
  depth = 0,
  maxFiles = 500,
  state: { count: number } = { count: 0 }
): Promise<Record<string, FileNode>> {
  const nodes: Record<string, FileNode> = {};
  if (state.count >= maxFiles) return nodes;

  // Root handle has parentId as null
  const currentId = parentId || 'real_root';

  if (!parentId) {
    nodes[currentId] = {
      id: currentId,
      name: dirHandle.name || '本地挂载文件夹',
      type: 'directory',
      parentId: null,
      size: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      handle: dirHandle
    };
  }

  try {
    for await (const entry of (dirHandle as any).values()) {
      if (state.count >= maxFiles) break;

      const entryId = `real_${entry.name}_${Math.random().toString(36).substring(2, 9)}`;

      if (entry.kind === 'file') {
        state.count++;
        let file: File | null = null;
        try {
          file = await (entry as FileSystemFileHandle).getFile();
        } catch (e) {
          console.error("Failed to read file metadata for:", entry.name, e);
        }

        const extension = entry.name.split('.').pop()?.toLowerCase() || '';
        const mimeType = file ? file.type : getMimeTypeFromExt(extension);
        const size = file ? file.size : 0;
        const lastModified = file ? new Date(file.lastModified).toISOString() : new Date().toISOString();

        nodes[entryId] = {
          id: entryId,
          name: entry.name,
          type: 'file',
          parentId: currentId,
          size: size,
          mimeType: mimeType || getMimeTypeFromExt(extension),
          createdAt: lastModified,
          updatedAt: lastModified,
          handle: entry,
          parentHandle: dirHandle
        };
      } else if (entry.kind === 'directory') {
        state.count++;
        nodes[entryId] = {
          id: entryId,
          name: entry.name,
          type: 'directory',
          parentId: currentId,
          size: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          handle: entry,
          parentHandle: dirHandle
        };

        // Limit depth to 6 levels to avoid deep stack overflow on massive project dirs
        if (depth < 6) {
          const subNodes = await buildVirtualFsFromDirectory(
            entry as FileSystemDirectoryHandle,
            entryId,
            depth + 1,
            maxFiles,
            state
          );
          Object.assign(nodes, subNodes);
        }
      }
    }
  } catch (error) {
    console.error("Error reading entries of directory handle:", dirHandle.name, error);
  }

  return nodes;
}

/**
 * Gets real file contents as text or base64 (for images)
 */
export async function getRealFileContent(fileHandle: FileSystemFileHandle): Promise<string> {
  const file = await fileHandle.getFile();
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico'].includes(ext)) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
  
  return await file.text();
}

/**
 * Overwrites contents of a real physical file
 */
export async function writeRealFileContent(fileHandle: FileSystemFileHandle, content: string): Promise<void> {
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}

/**
 * Renames a real physical file or folder
 */
export async function renameRealEntry(handle: any, newName: string): Promise<void> {
  if (handle.move) {
    await handle.move(newName);
  } else {
    throw new Error("您的浏览器不支持此操作。请使用 Chrome, Edge 等现代 Chromium 浏览器以直接重命名本地文件！");
  }
}

/**
 * Moves a physical file/folder into a target folder
 */
export async function moveRealEntry(handle: any, targetParentHandle: FileSystemDirectoryHandle, newName?: string): Promise<void> {
  if (handle.move) {
    if (newName) {
      await handle.move(targetParentHandle, newName);
    } else {
      await handle.move(targetParentHandle);
    }
  } else {
    throw new Error("您的浏览器不支持此操作。请使用 Chrome, Edge 等现代 Chromium 浏览器以在本地剪切/移动文件！");
  }
}

/**
 * Deletes a file/folder from parent directory
 */
export async function deleteRealEntry(parentHandle: FileSystemDirectoryHandle, name: string): Promise<void> {
  await parentHandle.removeEntry(name, { recursive: true });
}

/**
 * Creates a file in the parent folder
 */
export async function createRealFile(parentHandle: FileSystemDirectoryHandle, name: string): Promise<FileSystemFileHandle> {
  return await parentHandle.getFileHandle(name, { create: true });
}

/**
 * Creates a subfolder in the parent folder
 */
export async function createRealDirectory(parentHandle: FileSystemDirectoryHandle, name: string): Promise<FileSystemDirectoryHandle> {
  return await parentHandle.getDirectoryHandle(name, { create: true });
}
