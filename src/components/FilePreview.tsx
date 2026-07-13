import React, { useState } from 'react';
import { X, Save, Edit3, Eye, FileText, Check, AlertTriangle, Download, HardDrive } from 'lucide-react';
import { FileNode } from '../types';
import { getFileExtension } from '../utils/fsUtils';

interface FilePreviewProps {
  node: FileNode;
  onClose: () => void;
  onSaveContent: (id: string, content: string) => void;
  onDownload: (id: string) => void;
}

// Simple custom Markdown parser that converts Markdown into beautiful responsive HTML elements.
// This is ultra-fast, robust, has zero dependency issues, and allows pristine Tailwind styling!
const renderMarkdown = (md: string) => {
  const lines = md.split('\n');
  let inList = false;
  let inCodeBlock = false;
  let codeBlockContent: string[] = [];

  const htmlElements: React.ReactNode[] = [];

  lines.forEach((line, index) => {
    // Code block toggle
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End of code block
        htmlElements.push(
          <pre key={`code-${index}`} className="bg-gray-50 text-gray-700 font-mono text-xs p-4 rounded-xl border border-gray-100 overflow-x-auto my-3 select-text">
            <code>{codeBlockContent.join('\n')}</code>
          </pre>
        );
        codeBlockContent = [];
        inCodeBlock = false;
      } else {
        // Start of code block
        inCodeBlock = true;
      }
      return;
    }

    if (inCodeBlock) {
      codeBlockContent.push(line);
      return;
    }

    // Unordered Lists
    if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      const content = line.trim().substring(2);
      // Simple parse bold / task items
      const isChecked = content.startsWith('[x]');
      const isUnchecked = content.startsWith('[ ]');
      
      if (isChecked || isUnchecked) {
        const text = content.substring(3).trim();
        htmlElements.push(
          <div key={index} className="flex items-center space-x-2.5 my-1 text-xs text-gray-700">
            <input 
              type="checkbox" 
              checked={isChecked} 
              disabled 
              className="rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5" 
            />
            <span className={isChecked ? 'line-through text-gray-400 font-medium' : 'font-medium'}>{text}</span>
          </div>
        );
      } else {
        htmlElements.push(
          <li key={index} className="ml-4 list-disc text-xs text-gray-600 font-medium leading-relaxed my-1">
            {content}
          </li>
        );
      }
      return;
    }

    // Headings
    if (line.trim().startsWith('# ')) {
      htmlElements.push(
        <h1 key={index} className="text-xl font-bold text-gray-900 border-b border-gray-100 pb-2.5 mt-6 mb-3 tracking-tight">
          {line.trim().substring(2)}
        </h1>
      );
      return;
    }
    if (line.trim().startsWith('## ')) {
      htmlElements.push(
        <h2 key={index} className="text-sm font-bold text-gray-800 mt-5 mb-2.5 tracking-tight">
          {line.trim().substring(3)}
        </h2>
      );
      return;
    }
    if (line.trim().startsWith('### ')) {
      htmlElements.push(
        <h3 key={index} className="text-xs font-bold text-gray-800 mt-4 mb-2 tracking-tight">
          {line.trim().substring(4)}
        </h3>
      );
      return;
    }

    // Empty line
    if (!line.trim()) {
      htmlElements.push(<div key={index} className="h-2" />);
      return;
    }

    // Normal paragraph with basic inline formatting like bold **text** or code `text`
    let inlineContent: React.ReactNode = line;
    const boldRegex = /\*\*(.*?)\*\*/g;
    const codeRegex = /`(.*?)`/g;

    // Check for bold and inline code - simple split parse
    if (line.includes('**') || line.includes('`')) {
      // Basic inline parsing
      const parts: React.ReactNode[] = [];
      let lastIndex = 0;
      
      // Super simple parse for bold & code tokens
      let tempLine = line;
      // Convert to parts array
      let match;
      const combinedRegex = /(\*\*.*?\*\*|`.*?`)/g;
      const splitText = tempLine.split(combinedRegex);
      
      const parsedParts = splitText.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={pIdx} className="font-bold text-gray-900">{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return <code key={pIdx} className="bg-gray-50 text-indigo-600 font-mono text-[11px] px-1.5 py-0.5 rounded border border-gray-100">{part.slice(1, -1)}</code>;
        }
        return part;
      });

      htmlElements.push(
        <p key={index} className="text-xs text-gray-600 font-medium leading-relaxed my-1">
          {parsedParts}
        </p>
      );
    } else {
      htmlElements.push(
        <p key={index} className="text-xs text-gray-600 font-medium leading-relaxed my-1">
          {line}
        </p>
      );
    }
  });

  return <div className="space-y-1">{htmlElements}</div>;
};

export default function FilePreview({
  node,
  onClose,
  onSaveContent,
  onDownload,
}: FilePreviewProps) {
  const isEditable = node.mimeType?.startsWith('text/') || 
                     ['ts', 'tsx', 'js', 'jsx', 'json', 'css', 'html'].includes(getFileExtension(node.name));
  
  const [editorMode, setEditorMode] = useState<'preview' | 'edit'>(
    isEditable && node.mimeType !== 'text/markdown' ? 'edit' : 'preview'
  );
  
  const [content, setContent] = useState(node.content || '');
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);

  const handleSave = () => {
    onSaveContent(node.id, content);
    setShowSaveSuccess(true);
    setTimeout(() => {
      setShowSaveSuccess(false);
    }, 2000);
  };

  const isSvg = getFileExtension(node.name) === 'svg';

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] shadow-2xl border border-gray-100 flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-gray-800 truncate" title={node.name}>
                {node.name}
              </h3>
              <p className="text-[10px] text-gray-400 font-medium font-mono">
                类型: {node.mimeType || '未知'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Download */}
            <button
              onClick={() => onDownload(node.id)}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-xl transition-all"
              title="下载到电脑"
            >
              <Download className="h-4.5 w-4.5" />
            </button>

            {/* Mode Selector for markdown */}
            {node.mimeType === 'text/markdown' && (
              <div className="flex items-center bg-gray-50 p-1 rounded-lg border border-gray-100">
                <button
                  onClick={() => setEditorMode('preview')}
                  className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    editorMode === 'preview'
                      ? 'bg-white text-gray-800 shadow-xs'
                      : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  <span>双栏预览</span>
                </button>
                <button
                  onClick={() => setEditorMode('edit')}
                  className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    editorMode === 'edit'
                      ? 'bg-white text-gray-800 shadow-xs'
                      : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <Edit3 className="h-3 w-3" />
                  <span>编辑文件</span>
                </button>
              </div>
            )}

            {/* Save Button */}
            {isEditable && (
              <button
                onClick={handleSave}
                className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-all shadow-sm"
              >
                {showSaveSuccess ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>已保存</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>保存修改</span>
                  </>
                )}
              </button>
            )}

            <div className="h-5 w-px bg-gray-100" />

            {/* Close */}
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content Panel */}
        <div className="flex-1 overflow-hidden flex bg-gray-50/30">
          
          {/* SVG Preview / Binary Media view */}
          {!isEditable && isSvg && (
            <div className="flex-1 flex items-center justify-center p-8 overflow-auto">
              <div 
                className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xl max-w-lg max-h-full flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: node.content || '' }}
              />
            </div>
          )}

          {/* Fallback for non-previewable files */}
          {!isEditable && !isSvg && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white select-none">
              <div className="h-16 w-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center border border-amber-100 mb-4">
                <AlertTriangle className="h-8 w-8" />
              </div>
              <h4 className="text-sm font-semibold text-gray-800">该类型文件暂不支持在网页直接预览</h4>
              <p className="text-xs text-gray-400 mt-1 max-w-sm leading-normal">
                您可以在右上角下载该文件，使用您的本地系统原生软件将其打开。
              </p>
              <button
                onClick={() => onDownload(node.id)}
                className="mt-4 flex items-center space-x-1.5 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold transition-all"
              >
                <Download className="h-3.5 w-3.5" />
                <span>立即下载文件</span>
              </button>
            </div>
          )}

          {/* Dual MD pane for Preview mode */}
          {isEditable && node.mimeType === 'text/markdown' && editorMode === 'preview' && (
            <div className="flex-1 flex divide-x divide-gray-100 h-full overflow-hidden bg-white select-text">
              {/* Left pane: RAW markdown edit (allowing quick edits directly in preview mode!) */}
              <div className="w-1/2 p-6 flex flex-col h-full overflow-hidden bg-gray-50/20">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Markdown 源码</span>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="flex-1 w-full bg-transparent resize-none font-mono text-xs focus:outline-none leading-relaxed border-none focus:ring-0 p-0"
                  placeholder="编辑您的 Markdown 文本..."
                />
              </div>
              {/* Right pane: Beautiful custom parser rendering */}
              <div className="w-1/2 p-6 overflow-y-auto h-full prose prose-indigo max-w-none">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-2 select-none">网页渲染效果</span>
                <div className="markdown-body">
                  {renderMarkdown(content)}
                </div>
              </div>
            </div>
          )}

          {/* Standard Code / Text Editor Mode */}
          {isEditable && (node.mimeType !== 'text/markdown' || editorMode === 'edit') && (
            <div className="flex-1 flex flex-col h-full overflow-hidden bg-white select-text">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="flex-1 w-full p-6 font-mono text-xs text-gray-700 bg-transparent resize-none focus:outline-none focus:ring-0 leading-relaxed border-none"
                placeholder="在此编写您的代码或文本内容..."
              />
              <div className="px-6 py-2 bg-gray-50 border-t border-gray-50 flex justify-between items-center text-[10px] text-gray-400 font-semibold select-none">
                <span>字符计数: {content.length}</span>
                <span>支持高亮: {getFileExtension(node.name).toUpperCase()}</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
export { FilePreview };
