import { useEffect, useRef, useState, useCallback } from 'react'
import { EditorState } from '@codemirror/state'
import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { syntaxHighlighting, defaultHighlightStyle, bracketMatching } from '@codemirror/language'
import { oneDark } from '@codemirror/theme-one-dark'
import { javascript } from '@codemirror/lang-javascript'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { json } from '@codemirror/lang-json'
import { markdown } from '@codemirror/lang-markdown'
import { python } from '@codemirror/lang-python'
import { useFileContent, useSaveFileContent } from '@/hooks/use-files'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Loading } from '@/components/ui/Loading'
import { Save } from 'lucide-react'

interface Props {
  fileId: string
  fileName: string
  onClose: () => void
}

function getLanguageExtension(fileName: string) {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  switch (ext) {
    case 'js': case 'jsx': return javascript({ jsx: true })
    case 'ts': case 'tsx': return javascript({ jsx: true, typescript: true })
    case 'html': case 'htm': case 'svelte': case 'vue': return html()
    case 'css': case 'scss': case 'less': return css()
    case 'json': return json()
    case 'md': case 'markdown': return markdown()
    case 'py': return python()
    default: return []
  }
}

export default function FileEditor({ fileId, fileName, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const [isDirty, setIsDirty] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  const { data, isLoading, error } = useFileContent(fileId)
  const saveContent = useSaveFileContent()

  const handleSave = useCallback(async () => {
    if (!viewRef.current) return
    const content = viewRef.current.state.doc.toString()
    setSaveStatus('saving')
    try {
      await saveContent.mutateAsync({ fileId, content })
      setSaveStatus('saved')
      setIsDirty(false)
      setTimeout(() => setSaveStatus('idle'), 2000)
    } catch {
      setSaveStatus('error')
    }
  }, [fileId, saveContent])

  useEffect(() => {
    if (!containerRef.current || !data?.content) return
    if (viewRef.current) return

    const state = EditorState.create({
      doc: data.content,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        oneDark,
        getLanguageExtension(fileName),
        keymap.of([
          ...defaultKeymap, ...historyKeymap, indentWithTab,
          { key: 'Mod-s', run: () => { handleSave(); return true } },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) setIsDirty(true)
        }),
        EditorView.theme({
          '&': { height: '100%', fontSize: '13px' },
          '.cm-scroller': { overflow: 'auto', fontFamily: "'Fira Code', Menlo, Consolas, monospace" },
          '.cm-content': { padding: '8px 0' },
          '.cm-gutters': { borderRight: '1px solid rgb(var(--color-border))' },
        }),
      ],
    })

    const view = new EditorView({ state, parent: containerRef.current })
    viewRef.current = view

    return () => { view.destroy(); viewRef.current = null }
  }, [data?.content, fileName, handleSave])

  if (isLoading) return <Loading message="Loading editor..." />
  if (error) return <div className="p-4 text-error text-sm">Failed to load file content</div>

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-fg font-mono">{fileName}</span>
          {isDirty && <Badge variant="warning" className="text-[10px]">unsaved</Badge>}
          {saveStatus === 'saving' && <Badge variant="default" className="text-[10px]">Saving...</Badge>}
          {saveStatus === 'saved' && <Badge variant="success" className="text-[10px]">Saved</Badge>}
          {saveStatus === 'error' && <Badge variant="error" className="text-[10px]">Failed</Badge>}
        </div>
        <div className="flex items-center gap-2">
          <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-bg-surface-hover border border-border-subtle font-mono text-[10px] text-fg-muted">
            Ctrl+S
          </kbd>
          <Button size="sm" onClick={handleSave} disabled={!isDirty}>
            <Save size={14} /> Save
          </Button>
        </div>
      </div>
      <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden" />
    </div>
  )
}
