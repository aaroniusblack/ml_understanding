import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-xs rounded-md text-body font-medium whitespace-nowrap transition-[color,background-color,border-color,scale] duration-150 ease-out-quart active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary font-semibold text-primary-foreground hover:bg-primary/90',
        secondary:
          'border border-border bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground aria-pressed:border-primary aria-pressed:bg-accent',
        ghost: 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
      },
      size: { default: 'h-8 px-sm', sm: 'h-7 px-xs', icon: 'size-8', 'icon-sm': 'size-6' },
    },
    defaultVariants: { variant: 'secondary', size: 'default' },
  },
)

export function Button({ className, variant, size, type = 'button', ...props }: ComponentProps<'button'> & VariantProps<typeof buttonVariants>) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
