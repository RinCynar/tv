import { useState, useRef, useEffect, useCallback } from 'react'
import { History } from 'lucide-react'
import { Popover, PopoverContent, PopoverAnchor } from '@/shared/components/ui/popover'
import { ScrollArea } from '@/shared/components/ui/scroll-area'
import { useSearchHistory, useSearchSuggestions } from '@/shared/hooks'
import { SearchField } from '@/shared/components/SearchField'
import { SearchHistoryDeleteButton } from '@/shared/components/common/SearchHistoryDeleteButton'
import { SearchSuggestions } from '@/shared/components/common/SearchSuggestions'

interface SearchHubInputProps {
  /** Initial query from URL */
  initialQuery: string
  /** Callback when search is triggered */
  onSearch: (query: string) => void
  /** Callback when clear button is clicked */
  onClear?: () => void
  /** 禁用搜索历史下拉（由外部渲染历史） */
  hideHistoryDropdown?: boolean
  className?: string
}

export function SearchHubInput({
  initialQuery,
  onSearch,
  onClear,
  hideHistoryDropdown = false,
  className,
}: SearchHubInputProps) {
  const [inputValue, setInputValue] = useState(initialQuery)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { searchHistory, removeSearchHistoryItem } = useSearchHistory()
  const {
    suggestions,
    isLoading: suggestionsLoading,
    fetchSuggestions,
    clearSuggestions,
  } = useSearchSuggestions(searchHistory)

  // Sync with initialQuery prop (e.g. when URL changes)
  useEffect(() => {
    setInputValue(initialQuery)
    clearSuggestions()
  }, [initialQuery, clearSuggestions])

  // Cleanup timeouts
  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current)
      }
    }
  }, [])

  // Derived state for dropdown
  const hasContent = inputValue.trim().length > 0
  const hasHistory = searchHistory.length > 0
  const hasSuggestions = suggestions.length > 0
  const shouldShowDropdown =
    isDropdownOpen && (hasContent ? hasSuggestions || suggestionsLoading : hasHistory && !hideHistoryDropdown)

  const handleInteractiveItemKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
    action: () => void,
  ) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    action()
  }

  const handleSearch = useCallback(
    (searchQuery: string) => {
      if (!searchQuery.trim()) return

      setInputValue(searchQuery)
      setIsDropdownOpen(false)
      clearSuggestions()
      onSearch(searchQuery)
    },
    [clearSuggestions, onSearch],
  )

  const handleInputChange = (value: string) => {
    setInputValue(value)
    setIsDropdownOpen(true)
    if (value.trim()) {
      fetchSuggestions(value)
    } else {
      clearSuggestions()
    }
  }

  const handleClear = () => {
    clearSuggestions()
    onClear?.()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Enter') {
      handleSearch(inputValue)
    }
    if (event.key === 'Escape') {
      clearSuggestions()
      setIsDropdownOpen(false)
      inputRef.current?.blur()
    }
  }

  const handleFocus = () => {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current)
    }
    setIsDropdownOpen(true)
  }

  const handleBlur = () => {
    blurTimeoutRef.current = setTimeout(() => {
      clearSuggestions()
      setIsDropdownOpen(false)
    }, 200)
  }

  return (
    <div
      className={`w-full max-w-3xl ${className ?? ''}`}
      data-suggestions-open={shouldShowDropdown || undefined}
    >
      <Popover open={shouldShowDropdown}>
        <PopoverAnchor asChild>
          <SearchField
            className="w-full"
            size="lg"
            placeholder="搜索电影、剧集..."
            inputRef={inputRef}
            value={inputValue}
            onValueChange={handleInputChange}
            onSearch={handleSearch}
            onClear={handleClear}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            onBlur={handleBlur}
          />
        </PopoverAnchor>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          align="start"
          sideOffset={8}
          onOpenAutoFocus={e => e.preventDefault()}
        >
          <div className="p-1">
            <ScrollArea className="max-h-80 px-3">
              {!hasContent ? (
                // History
                <div>
                  <div className="text-muted-foreground px-3 py-2 text-xs font-medium">
                    最近搜索
                  </div>
                  {searchHistory.map(item => (
                    <div
                      key={item.id}
                      className="hover:bg-accent group flex cursor-pointer items-center rounded-lg px-3 py-2 transition-colors"
                      onClick={() => handleSearch(item.content)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => handleInteractiveItemKeyDown(e, () => handleSearch(item.content))}
                    >
                      <History className="text-muted-foreground mr-3 size-4 shrink-0" />
                      <span className="flex-1 truncate">{item.content}</span>
                      <SearchHistoryDeleteButton content={item.content} onDelete={() => removeSearchHistoryItem(item.id)} />
                    </div>
                  ))}
                </div>
              ) : (
                <SearchSuggestions items={suggestions} loading={suggestionsLoading} onSelect={handleSearch} />
              )}
            </ScrollArea>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
