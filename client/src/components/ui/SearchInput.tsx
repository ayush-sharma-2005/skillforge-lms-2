import { useId, useState } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { filterActiveClass, filterControlClass, filterLabelClass } from './filterStyles'

export interface SearchSuggestion {
  id: string
  label: string
  /** Small grey text on the right, e.g. "Course" or "Category". */
  hint?: string
}

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  label?: string
  placeholder?: string
  id?: string
  className?: string
  /** Optional dropdown of suggestions shown while the box is focused. */
  suggestions?: SearchSuggestion[]
  onSuggestionSelect?: (suggestion: SearchSuggestion) => void
}

export function SearchInput({
  value,
  onChange,
  label = 'Search',
  placeholder = 'Search…',
  id,
  className,
  suggestions = [],
  onSuggestionSelect,
}: SearchInputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const listId = `${inputId}-suggestions`
  const [focused, setFocused] = useState(false)
  const [active, setActive] = useState(-1)
  const [dismissed, setDismissed] = useState(false)

  const open = focused && !dismissed && suggestions.length > 0
  const activeIndex = active >= 0 && active < suggestions.length ? active : -1

  const choose = (suggestion: SearchSuggestion) => {
    onSuggestionSelect?.(suggestion)
    setDismissed(true)
    setActive(-1)
  }

  return (
    <div className={cn('w-full', className)}>
      <label htmlFor={inputId} className={filterLabelClass}>
        {label}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id={inputId}
          type="search"
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
            setDismissed(false)
            setActive(-1)
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (!open) return
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((activeIndex + 1) % suggestions.length)
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive(activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1)
            } else if (e.key === 'Enter' && activeIndex >= 0) {
              e.preventDefault()
              const picked = suggestions[activeIndex]
              if (picked) choose(picked)
            } else if (e.key === 'Escape') {
              setDismissed(true)
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          role={suggestions.length > 0 || open ? 'combobox' : undefined}
          aria-expanded={suggestions.length > 0 || open ? open : undefined}
          aria-controls={open ? listId : undefined}
          aria-autocomplete={suggestions.length > 0 || open ? 'list' : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          className={cn(
            filterControlClass,
            'pl-11 pr-10 placeholder:text-muted/70 [&::-webkit-search-cancel-button]:appearance-none',
            value && filterActiveClass,
          )}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-border hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}

        {open && (
          <ul
            id={listId}
            role="listbox"
            aria-label={`${label} suggestions`}
            className="absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-auto rounded-2xl border border-border bg-surface p-1.5 shadow-float"
          >
            {suggestions.map((suggestion, index) => (
              <li
                key={suggestion.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                // mousedown (not click) so the choice lands before the input loses focus
                onMouseDown={(e) => {
                  e.preventDefault()
                  choose(suggestion)
                }}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm text-foreground',
                  index === activeIndex && 'bg-surface-muted',
                )}
              >
                <span className="min-w-0 truncate">{suggestion.label}</span>
                {suggestion.hint && <span className="shrink-0 text-xs text-muted">{suggestion.hint}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
