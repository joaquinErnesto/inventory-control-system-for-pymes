import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex h-10 items-center justify-center gap-2 rounded-[6px] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30 disabled:cursor-not-allowed disabled:opacity-60',
  {
    variants: {
      variant: {
        primary: 'bg-palm text-paper hover:bg-[#184A3D] active:bg-[#133D32]',
        danger: 'bg-danger text-paper hover:bg-danger/90 active:bg-danger/80',
        ghost: 'text-muted hover:text-ink',
      },
      fullWidth: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      fullWidth: false,
    },
  },
)
