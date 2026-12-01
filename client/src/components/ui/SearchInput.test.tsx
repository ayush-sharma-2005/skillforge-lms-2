import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SearchInput, type SearchSuggestion } from './SearchInput'

const suggestions: SearchSuggestion[] = [
  { id: 'course-1', label: 'Python Programming', hint: 'Course' },
  { id: 'category-web', label: 'Web Development', hint: 'Category' },
]

function Harness({ onSelect }: { onSelect: (s: SearchSuggestion) => void }) {
  const [value, setValue] = useState('p')
  return <SearchInput value={value} onChange={setValue} suggestions={suggestions} onSuggestionSelect={onSelect} />
}

describe('SearchInput suggestions', () => {
  afterEach(() => cleanup())

  it('shows suggestions while focused and picks one with the mouse', () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)

    expect(screen.queryByRole('listbox')).toBeNull()
    fireEvent.focus(screen.getByRole('combobox'))
    expect(screen.getAllByRole('option')).toHaveLength(2)

    fireEvent.mouseDown(screen.getByText('Python Programming'))
    expect(onSelect).toHaveBeenCalledWith(suggestions[0])
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('works with the keyboard (arrow down, enter) and closes on escape', () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    const input = screen.getByRole('combobox')

    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith(suggestions[1])

    fireEvent.change(input, { target: { value: 'we' } })
    expect(screen.getByRole('listbox')).toBeTruthy()
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('stays a plain search box when there are no suggestions', () => {
    render(<SearchInput value="" onChange={() => {}} />)
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByRole('listbox')).toBeNull()
  })
})
