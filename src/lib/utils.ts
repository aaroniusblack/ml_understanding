import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge, validators } from 'tailwind-merge'

/** tailwind-merge that knows the semantic tokens in index.css (text-label/body/title, gap-sm, px-md …). */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['label', 'body', 'title'],
      spacing: [validators.isTshirtSize],
    },
  },
})

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))
