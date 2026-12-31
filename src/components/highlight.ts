import { EditorView } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { javascript } from '@codemirror/lang-javascript'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { json } from '@codemirror/lang-json'
import { oneDark } from '@codemirror/theme-one-dark'

export function highlight(parent: HTMLElement, file: string, source: string) {
  const language = file.endsWith('.css')
    ? css()
    : file.endsWith('.json')
      ? json()
      : file.endsWith('.html') || file.endsWith('.vue')
        ? html()
        : javascript({ jsx: true, typescript: true })
  const editor = new EditorView({
    doc: source,
    parent,
    extensions: [language, oneDark, EditorState.readOnly.of(true), EditorView.lineWrapping],
  })
  return () => editor.destroy()
}
