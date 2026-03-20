// file-manager-utils.tsx — shared utilities for file manager, matching VPS Panel.
import { File, FileCode, FileCog, FileText, FileImage, FileVideo, FileAudio, FileArchive, Folder } from 'lucide-react'

/** Returns Lucide icon component for a given file, matching VPS Panel color scheme */
export function fileTypeIcon(name: string, isDir: boolean) {
  if (isDir) return <Folder size={16} className="text-yellow-400 shrink-0" />
  const ext = name.split('.').pop()?.toLowerCase() ?? ''

  const codeExts = ['js', 'jsx', 'ts', 'tsx', 'go', 'py', 'rs', 'c', 'cpp', 'h', 'java', 'rb', 'php', 'swift', 'kt', 'lua']
  const configExts = ['json', 'yaml', 'yml', 'toml', 'ini', 'env', 'conf', 'config', 'xml']
  const textExts = ['md', 'txt', 'log', 'csv']
  const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif']
  const videoExts = ['mp4', 'avi', 'mov', 'mkv', 'webm', 'ogg']
  const audioExts = ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a']
  const archiveExts = ['zip', 'rar', 'tar', 'gz', '7z', 'bz2']
  const htmlExts = ['html', 'htm', 'css', 'scss', 'less', 'svelte', 'vue']

  if (codeExts.includes(ext)) return <FileCode size={16} className="text-blue-400 shrink-0" />
  if (configExts.includes(ext)) return <FileCog size={16} className="text-purple-400 shrink-0" />
  if (textExts.includes(ext)) return <FileText size={16} className="text-gray-300 shrink-0" />
  if (imageExts.includes(ext)) return <FileImage size={16} className="text-green-400 shrink-0" />
  if (videoExts.includes(ext)) return <FileVideo size={16} className="text-pink-400 shrink-0" />
  if (audioExts.includes(ext)) return <FileAudio size={16} className="text-orange-400 shrink-0" />
  if (archiveExts.includes(ext)) return <FileArchive size={16} className="text-amber-400 shrink-0" />
  if (htmlExts.includes(ext)) return <FileCode size={16} className="text-orange-300 shrink-0" />

  return <File size={16} className="text-gray-500 shrink-0" />
}
