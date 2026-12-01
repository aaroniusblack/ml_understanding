import type { ComponentProps } from 'react'
import * as SliderPrimitive from '@radix-ui/react-slider'
import { cn } from '@/lib/utils'

type ThumbAria = Pick<ComponentProps<typeof SliderPrimitive.Thumb>, 'aria-label' | 'aria-labelledby' | 'aria-valuetext' | 'aria-describedby'>

/** Hairline track with a rectangular fader cap. ARIA naming props go to the Thumb (the element with role="slider"), not the Root. */
export function Slider({
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-valuetext': ariaValuetext,
  'aria-describedby': ariaDescribedby,
  ...props
}: ComponentProps<typeof SliderPrimitive.Root> & ThumbAria) {
  const thumbs = props.value ?? props.defaultValue ?? [0]
  return (
    <SliderPrimitive.Root className={cn('relative flex h-4 w-full touch-none items-center select-none data-[disabled]:opacity-50', className)} {...props}>
      <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-xs bg-input">
        <SliderPrimitive.Range className="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      {thumbs.map((_, i) => (
        <SliderPrimitive.Thumb
          key={i}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-valuetext={ariaValuetext}
          aria-describedby={ariaDescribedby}
          className="block h-4 w-2.5 cursor-grab rounded-xs border border-card bg-foreground transition-colors duration-150 hover:bg-primary active:cursor-grabbing"
        />
      ))}
    </SliderPrimitive.Root>
  )
}
