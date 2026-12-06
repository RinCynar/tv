import { forwardRef, type RefObject } from 'react'
import { Terminal, Search, X } from 'lucide-react'
import { motion } from 'framer-motion'

import { Input } from '@/shared/components/ui/input'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'

// Motion-enabled Button used for the mobile expand/collapse icon morph.
const MotionButton = motion.create(Button)

export type SearchFieldSize = 'md' | 'lg'

const SIZE_HEIGHT: Record<SearchFieldSize, string> = {
  md: 'h-10',
  lg: 'h-11',
}

// Explicit width for the magnifier pill, sized so its width clearly exceeds its
// height and it reads as an elongated pill rather than a circle. A fixed width
// cannot be reduced by the shared Button's base `has-[>svg]:px-3` padding, so
// the pill ratio is guaranteed even though the button has a direct `<svg>` child.
const SIZE_BUTTON_W: Record<SearchFieldSize, string> = {
  md: 'w-14',
  lg: 'w-16',
}

const SIZE_INPUT_TEXT: Record<SearchFieldSize, string> = {
  md: 'text-sm',
  lg: 'text-base md:text-base',
}

export interface SearchFieldProps {
  /** Controlled input value. */
  value: string
  /** Called whenever the input value changes. */
  onValueChange: (value: string) => void
  /** Called when search is triggered (Enter key or magnifier button click). */
  onSearch: (query: string) => void
  /** Input placeholder text. */
  placeholder?: string
  /** Field height preset: compact (top bar) or tall (search hub). */
  size?: SearchFieldSize
  /** Optional ref to the underlying input, used for focus after clear/expand. */
  inputRef?: RefObject<HTMLInputElement | null>
  /** Called when the clear button is clicked. The shared component already clears the value and refocuses the input. */
  onClear?: () => void
  /** Optional keydown handler on the input (e.g. Escape to close the dropdown). Enter is handled internally. */
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void
  /** Optional focus handler on the input (e.g. to open the dropdown). */
  onFocus?: (event: React.FocusEvent<HTMLInputElement>) => void
  /** Optional blur handler on the input (e.g. to close the dropdown). */
  onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void
  /** Classes for the capsule container (display, sizing, positioning, visibility). */
  className?: string
  /** Extra classes for the magnifier button (e.g. per-call-site color variant). */
  buttonClassName?: string
  /**
   * When set, the magnifier button is rendered as a motion button and the Search
   * icon is wrapped in a motion.span with this layoutId, enabling an icon morph
   * between a trigger and this field (mobile expand/collapse).
   */
  motionLayoutId?: string
  /** Whether the motion icon is currently visible. Controls rendering of the layoutId span. */
  motionIconVisible?: boolean
}

/**
 * Shared single-capsule search field used by both the top-bar SearchBox and the
 * search-hub SearchHubInput.
 *
 * Renders one rounded-pill capsule with a left Terminal (">_") icon, a fully
 * transparent input, a clear (X) button, and the single magnifier button flush
 * against the capsule's inner right edge (no container right padding; the
 * button fills the right end). No shadow, blur, or backdrop-filter; colors
 * come from theme tokens.
 *
 * The component is structural: it holds no search-store or dropdown logic. All
 * differences between call sites (size, placeholder, mobile interaction, search
 * trigger, clear behaviour) are expressed through props.
 */
export const SearchField = forwardRef<HTMLDivElement, SearchFieldProps>(
  function SearchField(
    {
      value,
      onValueChange,
      onSearch,
      placeholder,
      size = 'md',
      inputRef,
      onClear,
      onKeyDown,
      onFocus,
      onBlur,
      className,
      buttonClassName,
      motionLayoutId,
      motionIconVisible = true,
    },
    ref,
  ) {
    const hasContent = value.trim().length > 0

    const handleClear = () => {
      onValueChange('')
      onClear?.()
      inputRef?.current?.focus()
    }

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        onSearch(value)
      }
      onKeyDown?.(event)
    }

    const buttonClasses = cn(
      'bg-primary text-primary-foreground hover:bg-primary/90',
      SIZE_HEIGHT[size],
      'rounded-full py-0 transition-colors',
      SIZE_BUTTON_W[size],
      buttonClassName,
    )

    const renderMagnifier = () => {
      if (motionLayoutId) {
        return (
          <MotionButton
            type="button"
            disabled={!hasContent}
            onClick={() => onSearch(value)}
            className={buttonClasses}
            layout
          >
            {motionIconVisible && (
              <motion.span layoutId={motionLayoutId}>
                <Search className="size-4" />
              </motion.span>
            )}
          </MotionButton>
        )
      }
      return (
        <Button
          type="button"
          disabled={!hasContent}
          onClick={() => onSearch(value)}
          className={buttonClasses}
        >
          <Search className="size-4" />
        </Button>
      )
    }

    return (
      <div
        ref={ref}
        className={cn(
          'relative flex items-center rounded-full bg-muted shadow-none dark:bg-input/30 focus-within:border focus-within:border-ring',
          SIZE_HEIGHT[size],
          className,
        )}
      >
        <Terminal
          className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2"
          size={18}
        />
        <Input
          ref={inputRef}
          placeholder={placeholder}
          value={value}
          onChange={e => onValueChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={onFocus}
          onBlur={onBlur}
          className={cn(
            'w-full flex-1 border-0 bg-transparent shadow-none rounded-none overflow-ellipsis',
            'pl-10 pr-2 py-0',
            'focus-visible:ring-0 focus-visible:ring-transparent dark:bg-transparent',
            SIZE_INPUT_TEXT[size],
          )}
        />
        {hasContent && (
          <button
            type="button"
            onClick={handleClear}
            className="text-muted-foreground hover:text-foreground flex items-center justify-center p-1 transition-colors"
          >
            <X size={16} />
          </button>
        )}
        {renderMagnifier()}
      </div>
    )
  },
)

export default SearchField
