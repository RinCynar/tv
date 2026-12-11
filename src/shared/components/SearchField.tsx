import { forwardRef, useState, type RefObject } from 'react'
import { Terminal, Search, X } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'

import { Input } from '@/shared/components/ui/input'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'

// Motion-enabled Button used for the magnifier pill so it can show M3
// effects-spring hover tone and spatial-spring press feedback.
const MotionButton = motion.create(Button)

// Effects spring for the hover state-layer opacity change (a property change).
const HOVER_SPRING = { type: 'spring' as const, stiffness: 500, damping: 30 }
// Spatial spring for the press scale-back (a position/size change).
const TAP_SPRING = { type: 'spring' as const, stiffness: 500, damping: 18, mass: 0.5 }
// Target opacity of the hover state-layer overlay. The overlay uses the
// `bg-primary-foreground` (on-primary) token, a dark tone that contrasts
// strongly with the button's light `bg-primary` fill. The opacity is raised
// above the M3 state-layer default so the hover tone shift is clearly
// perceptible to the eye while staying a token-driven, tonal change (no
// hardcoded color).
const HOVER_OVERLAY_OPACITY = 0.4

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
    const reduceMotion = useReducedMotion()
    // Imperative hover tracking for the magnifier button. We do NOT rely on
    // framer-motion variant propagation to drive the hover overlay: variant
    // propagation is fragile across mount contexts (direct URL load, refresh,
    // lazy/Suspense mount) and can leave the overlay stuck in a non-rest state,
    // which both hides the magnifier icon at rest and breaks hover. Instead we
    // track hover with pointer events and drive the overlay's opacity with an
    // explicit numeric `animate`, initialized to 0 at mount so every mount
    // context rests correctly.
    const [hovered, setHovered] = useState(false)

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

    // `relative` anchors the hover state-layer overlay to the pill. `hover:bg-primary`
    // and `transition-none` neutralize the shared Button's default CSS hover
    // (`hover:bg-primary/90` + `transition-all`) so the only hover change is the
    // spring-driven state-layer overlay below.
    const buttonClasses = cn(
      'bg-primary text-primary-foreground relative',
      SIZE_HEIGHT[size],
      'rounded-full py-0',
      SIZE_BUTTON_W[size],
      'hover:bg-primary transition-none',
      buttonClassName,
    )

    // State-layer overlay: a token-driven `bg-primary-foreground` (on-primary)
    // layer. Its opacity is driven IMPERATIVELY from the `hovered` state, NOT by
    // framer-motion variant propagation. Variant propagation is fragile across
    // mount contexts and can leave the overlay stuck in a non-rest state, which
    // both hides the magnifier icon at rest and breaks hover. The imperative
    // `animate={{ opacity: hovered ? HOVER_OVERLAY_OPACITY : 0 }}` with an
    // explicit numeric opacity is deterministic: the overlay rests at opacity 0
    // in every mount context, so the icon is always visible at rest.
    const overlayTransition = reduceMotion ? { duration: 0 } : HOVER_SPRING

    // The button's own gestures: a spatial-spring press compress. Under
    // reduced motion the press compress is disabled so nothing scales.
    const whileTap = reduceMotion ? undefined : { scale: 0.95, transition: TAP_SPRING }

    const renderMagnifier = () => {
      const overlay = (
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: hovered ? HOVER_OVERLAY_OPACITY : 0 }}
          transition={overlayTransition}
          className="pointer-events-none absolute inset-0 rounded-full bg-primary-foreground"
        />
      )

      if (motionLayoutId) {
        return (
          <MotionButton
            type="button"
            disabled={!hasContent}
            onClick={() => onSearch(value)}
            onHoverStart={() => setHovered(true)}
            onHoverEnd={() => setHovered(false)}
            className={buttonClasses}
            layout
            whileTap={whileTap}
          >
            {overlay}
            {motionIconVisible && (
              <motion.span layoutId={motionLayoutId}>
                <Search className="size-4" />
              </motion.span>
            )}
          </MotionButton>
        )
      }
      return (
        <MotionButton
          type="button"
          disabled={!hasContent}
          onClick={() => onSearch(value)}
          onHoverStart={() => setHovered(true)}
          onHoverEnd={() => setHovered(false)}
          className={buttonClasses}
          whileTap={whileTap}
        >
          {overlay}
          <Search className="size-4" />
        </MotionButton>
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
