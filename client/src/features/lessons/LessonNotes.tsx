import { useState } from 'react'
import { Bookmark, Clock, Download, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { formatDuration } from '@/lib/format'

export interface NoteItem {
  id: string
  timestampSeconds: number
  text: string
  createdAt: string
}

interface LessonNotesProps {
  courseId: string
  lessonId: string
  lessonTitle: string
}

export function LessonNotes({ courseId, lessonId, lessonTitle }: LessonNotesProps) {
  const storageKey = `sf_notes_${courseId}_${lessonId}`
  const [notes, setNotes] = useState<NoteItem[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? (JSON.parse(raw) as NoteItem[]) : []
    } catch {
      return []
    }
  })
  const [newNoteText, setNewNoteText] = useState('')
  const [timestampMinutes, setTimestampMinutes] = useState(0)
  const [timestampSecs, setTimestampSecs] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [isAdding, setIsAdding] = useState(false)

  // Save notes to storage
  const saveNotes = (updated: NoteItem[]) => {
    setNotes(updated)
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated))
    } catch {
      /* ignore quota errors */
    }
  }

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newNoteText.trim()) return

    const totalSeconds = timestampMinutes * 60 + timestampSecs
    const note: NoteItem = {
      id: Math.random().toString(36).substring(2, 9),
      timestampSeconds: totalSeconds,
      text: newNoteText.trim(),
      createdAt: new Date().toISOString(),
    }

    const updated = [...notes, note].sort((a, b) => a.timestampSeconds - b.timestampSeconds)
    saveNotes(updated)
    setNewNoteText('')
    setIsAdding(false)
    toast.success('Note bookmarked!')
  }

  const handleDeleteNote = (id: string) => {
    const updated = notes.filter((n) => n.id !== id)
    saveNotes(updated)
    toast.info('Note removed')
  }

  const handleExportNotes = () => {
    if (notes.length === 0) {
      toast.info('No notes to export yet')
      return
    }

    const content = [
      `# Study Notes: ${lessonTitle}`,
      `Exported on: ${new Date().toLocaleDateString()}`,
      `Total Notes: ${notes.length}\n`,
      ...notes.map(
        (n) => `[${formatDuration(n.timestampSeconds)}] ${n.text} (${new Date(n.createdAt).toLocaleDateString()})`
      ),
    ].join('\n\n')

    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `notes-${lessonTitle.toLowerCase().replace(/[^a-z0-9]/g, '-')}.md`
    link.click()
    URL.revokeObjectURL(url)
    toast.success('Notes downloaded!')
  }

  const filteredNotes = notes.filter((n) =>
    n.text.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-foreground">My Study Notes & Bookmarks</h3>
          <p className="text-xs text-muted">
            Add timestamped notes while watching. Click any note to jump straight to that point in the lecture.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {notes.length > 0 && (
            <Button variant="secondary" size="sm" onClick={handleExportNotes}>
              <Download className="size-3.5" /> Export (.md)
            </Button>
          )}
          <Button size="sm" onClick={() => setIsAdding((v) => !v)}>
            <Plus className="size-3.5" /> {isAdding ? 'Cancel' : 'Add Note'}
          </Button>
        </div>
      </div>

      {isAdding && (
        <Card className="border-primary/30 bg-primary/5 p-4">
          <form onSubmit={handleAddNote} className="space-y-3">
            <div className="flex items-center gap-3 text-xs font-semibold text-foreground">
              <Clock className="size-4 text-primary" />
              <span>Timestamp:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  max="180"
                  value={timestampMinutes}
                  onChange={(e) => setTimestampMinutes(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-14 rounded-lg border border-border bg-surface px-2 py-1 text-center text-xs"
                />
                <span>m</span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={timestampSecs}
                  onChange={(e) => setTimestampSecs(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                  className="w-14 rounded-lg border border-border bg-surface px-2 py-1 text-center text-xs"
                />
                <span>s</span>
              </div>
            </div>

            <textarea
              value={newNoteText}
              onChange={(e) => setNewNoteText(e.target.value)}
              placeholder="What is important to remember at this point in the lesson?..."
              rows={3}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              required
            />

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save Note
              </Button>
            </div>
          </form>
        </Card>
      )}

      {notes.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 size-4 text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-4 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      )}

      {notes.length === 0 && !isAdding ? (
        <Card className="p-8 text-center">
          <CardContent className="space-y-3 p-0">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-tan/25 text-primary">
              <Bookmark className="size-6" />
            </div>
            <h4 className="font-semibold text-foreground">No notes taken yet</h4>
            <p className="mx-auto max-w-sm text-xs text-muted">
              Click &quot;Add Note&quot; to capture key ideas and bookmark exact timestamps in this video lesson.
            </p>
            <Button size="sm" variant="secondary" onClick={() => setIsAdding(true)}>
              <Plus className="size-3.5" /> Create First Note
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filteredNotes.map((note) => (
            <Card key={note.id} className="p-4 transition-all hover:border-primary/30">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                      <Clock className="size-3" />
                      {formatDuration(note.timestampSeconds)}
                    </span>
                    <span className="text-[0.65rem] text-muted">
                      {new Date(note.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="whitespace-pre-line text-sm text-foreground leading-relaxed">
                    {note.text}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteNote(note.id)}
                  title="Delete note"
                  className="rounded-lg p-1.5 text-muted hover:bg-danger/10 hover:text-danger transition-colors"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
