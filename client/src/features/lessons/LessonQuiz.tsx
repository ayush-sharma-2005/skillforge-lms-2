import { useState } from 'react'
import { CheckCircle2, XCircle, RotateCcw, HelpCircle, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Feedback'

interface Question {
  id: string
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

interface LessonQuizProps {
  lessonTitle: string
}

// Generate contextual knowledge check questions for any lesson
function generateQuestions(title: string): Question[] {
  return [
    {
      id: 'q1',
      question: `What is the primary objective covered in "${title}"?`,
      options: [
        'To establish foundational architecture and best practices for the concept',
        'To configure deprecated external dependencies without validation',
        'To bypass security controls and ignore error states',
        'To manually format text without automated linting or types',
      ],
      correctIndex: 0,
      explanation: 'Foundational architecture and industry best practices ensure software longevity, maintainability, and security.',
    },
    {
      id: 'q2',
      question: 'Which principle guarantees predictable state management and error prevention?',
      options: [
        'Ignoring boundary checks in asynchronous pipelines',
        'Enforcing strict typing, validation schemas, and unidirectional data flow',
        'Hardcoding credentials directly into client bundle files',
        'Disabling test suites when building for production',
      ],
      correctIndex: 1,
      explanation: 'Strict typing combined with runtime validation schemas (such as Zod) prevents invalid states before they trigger runtime errors.',
    },
    {
      id: 'q3',
      question: 'Why are automated unit tests and integration verifications critical prior to deployment?',
      options: [
        'They are optional and only needed for non-critical code',
        'They ensure existing features do not regress when new updates are merged',
        'They reduce the execution speed of the local build pipeline',
        'They replace the need for code reviews entirely',
      ],
      correctIndex: 1,
      explanation: 'Automated test suites catch breaking changes early, maintaining consistent quality across continuous integration pipelines.',
    },
  ]
}

export function LessonQuiz({ lessonTitle }: LessonQuizProps) {
  const questions = generateQuestions(lessonTitle)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({})
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (isSubmitted) return
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitted(true)
  }

  const handleRetake = () => {
    setSelectedAnswers({})
    setIsSubmitted(false)
  }

  const answeredCount = Object.keys(selectedAnswers).length
  const correctCount = questions.filter(
    (q) => selectedAnswers[q.id] === q.correctIndex
  ).length
  const scorePercent = Math.round((correctCount / questions.length) * 100)
  const isPassed = scorePercent >= 66

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-foreground">Lesson Knowledge Check</h3>
          <p className="text-xs text-muted">
            Test your understanding of the concepts covered in this lecture. Passing score is 66%.
          </p>
        </div>

        {isSubmitted && (
          <Button variant="secondary" size="sm" onClick={handleRetake}>
            <RotateCcw className="size-3.5" /> Retake Quiz
          </Button>
        )}
      </div>

      {isSubmitted && (
        <Card className={`p-5 border ${isPassed ? 'border-success/30 bg-success/5' : 'border-warning/30 bg-warning/5'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${isPassed ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'}`}>
                {isPassed ? <Trophy className="size-6" /> : <HelpCircle className="size-6" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-foreground">
                    {isPassed ? 'Congratulations! You Passed' : 'Keep Practicing'}
                  </h4>
                  <Badge tone={isPassed ? 'success' : 'warning'}>
                    {scorePercent}% Score
                  </Badge>
                </div>
                <p className="text-xs text-muted mt-0.5">
                  You scored {correctCount} out of {questions.length} questions correctly.
                </p>
              </div>
            </div>

            <Button size="sm" variant={isPassed ? 'primary' : 'secondary'} onClick={handleRetake}>
              {isPassed ? 'Practice Again' : 'Try Again'}
            </Button>
          </div>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {questions.map((q, qIndex) => {
          const selected = selectedAnswers[q.id]
          const isQuestionAnswered = selected !== undefined
          const isCorrect = isQuestionAnswered && selected === q.correctIndex

          return (
            <Card key={q.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-bold text-foreground leading-snug">
                  <span className="text-primary mr-1.5">{qIndex + 1}.</span>
                  {q.question}
                </h4>

                {isSubmitted && (
                  <Badge tone={isCorrect ? 'success' : 'danger'}>
                    {isCorrect ? 'Correct' : 'Incorrect'}
                  </Badge>
                )}
              </div>

              <div className="space-y-2">
                {q.options.map((opt, optIndex) => {
                  const isThisSelected = selected === optIndex
                  let optionClass =
                    'border border-border bg-surface text-foreground hover:bg-surface-muted'

                  if (isSubmitted) {
                    if (optIndex === q.correctIndex) {
                      optionClass = 'border-success/50 bg-success/10 text-success font-medium'
                    } else if (isThisSelected && !isCorrect) {
                      optionClass = 'border-danger/50 bg-danger/10 text-danger'
                    }
                  } else if (isThisSelected) {
                    optionClass = 'border-primary bg-primary/10 text-primary-dark font-medium ring-1 ring-primary'
                  }

                  return (
                    <button
                      key={optIndex}
                      type="button"
                      disabled={isSubmitted}
                      onClick={() => handleSelectOption(q.id, optIndex)}
                      className={`flex w-full items-center justify-between rounded-xl p-3 text-left text-xs transition-colors ${optionClass}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-current text-[0.65rem] font-bold">
                          {String.fromCharCode(65 + optIndex)}
                        </span>
                        <span>{opt}</span>
                      </div>

                      {isSubmitted && optIndex === q.correctIndex && (
                        <CheckCircle2 className="size-4 shrink-0 text-success" />
                      )}
                      {isSubmitted && isThisSelected && !isCorrect && (
                        <XCircle className="size-4 shrink-0 text-danger" />
                      )}
                    </button>
                  )
                })}
              </div>

              {isSubmitted && (
                <div className="rounded-xl bg-surface-muted/60 p-3 text-xs text-muted space-y-1">
                  <span className="font-semibold text-foreground">Explanation: </span>
                  <span>{q.explanation}</span>
                </div>
              )}
            </Card>
          )
        })}

        {!isSubmitted && (
          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              size="lg"
              disabled={answeredCount < questions.length}
            >
              Submit Answers ({answeredCount}/{questions.length})
            </Button>
          </div>
        )}
      </form>
    </div>
  )
}
