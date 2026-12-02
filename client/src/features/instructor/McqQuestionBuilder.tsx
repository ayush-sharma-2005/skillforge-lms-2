import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export interface McqDraft {
  text: string
  options: string[]
  correctIndex: number | null
  points: number
}

export function emptyQuestion(): McqDraft {
  return { text: '', options: ['', '', '', ''], correctIndex: null, points: 1 }
}

/** A question is complete when it has text, at least two filled options and a valid correct answer. */
export function isQuestionValid(q: McqDraft): boolean {
  const filled = q.options.filter((o) => o.trim() !== '').length
  return (
    q.text.trim().length >= 3 &&
    filled >= 2 &&
    q.correctIndex !== null &&
    (q.options[q.correctIndex] ?? '').trim() !== '' &&
    q.points >= 1
  )
}

/**
 * Turns the drafts into the payload the server expects. Blank options are dropped,
 * so the correct index is remapped to its position among the remaining options.
 */
export function toQuestionPayload(drafts: McqDraft[]) {
  return drafts.map((q) => {
    const kept: string[] = []
    let correctIndex = 0
    q.options.forEach((opt, i) => {
      if (opt.trim() === '') return
      if (i === q.correctIndex) correctIndex = kept.length
      kept.push(opt.trim())
    })
    return { text: q.text.trim(), options: kept, correctIndex, points: q.points }
  })
}

const inputClass =
  'w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus:outline-none'

interface Props {
  questions: McqDraft[]
  onChange: (next: McqDraft[]) => void
}

export function McqQuestionBuilder({ questions, onChange }: Props) {
  const update = (index: number, patch: Partial<McqDraft>) =>
    onChange(questions.map((q, i) => (i === index ? { ...q, ...patch } : q)))

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    const q = questions[qIndex]
    if (!q) return
    update(qIndex, { options: q.options.map((o, i) => (i === oIndex ? value : o)) })
  }

  const addOption = (qIndex: number) => {
    const q = questions[qIndex]
    if (!q) return
    update(qIndex, { options: [...q.options, ''] })
  }

  const removeOption = (qIndex: number, oIndex: number) => {
    const q = questions[qIndex]
    if (!q) return
    const options = q.options.filter((_, i) => i !== oIndex)
    let correctIndex = q.correctIndex
    if (correctIndex === oIndex) correctIndex = null
    else if (correctIndex !== null && correctIndex > oIndex) correctIndex -= 1
    update(qIndex, { options, correctIndex })
  }

  const totalPoints = questions.reduce((sum, q) => sum + (q.points || 0), 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">
          Questions ({questions.length}) · Total {totalPoints} pts
        </p>
      </div>

      {questions.map((q, qi) => (
        <div key={qi} className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-4">
          <div className="flex items-start gap-2">
            <span className="mt-2 text-sm font-semibold text-muted">Q{qi + 1}</span>
            <input
              type="text"
              value={q.text}
              onChange={(e) => update(qi, { text: e.target.value })}
              placeholder="Type the question…"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => onChange(questions.filter((_, i) => i !== qi))}
              disabled={questions.length === 1}
              aria-label={`Delete question ${qi + 1}`}
              className="mt-1.5 rounded-lg p-1.5 text-muted hover:text-danger disabled:opacity-40"
            >
              <Trash2 className="size-4" />
            </button>
          </div>

          <div className="space-y-2 pl-7">
            {q.options.map((opt, oi) => (
              <div key={oi} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`correct-${qi}`}
                  checked={q.correctIndex === oi}
                  onChange={() => update(qi, { correctIndex: oi })}
                  aria-label={`Mark option ${oi + 1} of question ${qi + 1} as correct`}
                  className="size-4 shrink-0"
                />
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => updateOption(qi, oi, e.target.value)}
                  placeholder={`Option ${oi + 1}`}
                  className={inputClass}
                />
                {q.options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(qi, oi)}
                    aria-label={`Remove option ${oi + 1}`}
                    className="rounded-lg p-1 text-muted hover:text-danger"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-3">
                {q.options.length < 6 && (
                  <button
                    type="button"
                    onClick={() => addOption(qi)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    + Add option
                  </button>
                )}
                <p className="text-xs text-muted">Select the radio next to the correct answer.</p>
              </div>
              <label className="flex items-center gap-1.5 text-xs text-muted">
                Points
                <input
                  type="number"
                  min="1"
                  value={q.points}
                  onChange={(e) => update(qi, { points: Math.max(1, Number(e.target.value) || 1) })}
                  className="w-16 rounded-lg border border-border bg-surface px-2 py-1 text-sm text-foreground focus:outline-none"
                />
              </label>
            </div>
          </div>
        </div>
      ))}

      <Button type="button" variant="secondary" onClick={() => onChange([...questions, emptyQuestion()])}>
        <Plus className="size-4" /> Add Question
      </Button>
    </div>
  )
}
