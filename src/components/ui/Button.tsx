import React from 'react'
import { cn } from '@/lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'teal' | 'danger'
  size?: 'md' | 'lg' | 'xl'
  loading?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'lg', loading, disabled, children, ...props }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55418D] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none'

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary: 'bg-[#55418D] text-white hover:bg-[#463477] active:bg-[#3A2B64] shadow-sm',
      secondary: 'bg-[#EDE8F7] text-[#55418D] hover:bg-[#E2DAF3] active:bg-[#D5CAE9]',
      teal: 'bg-[#299C91] text-white hover:bg-[#228278] active:bg-[#1C6E65] shadow-sm',
      outline: 'border-2 border-[#E8E5EF] bg-white text-[#252238] hover:bg-[#F8F7FC] hover:border-[#55418D]/40',
      ghost: 'text-[#252238] hover:bg-[#EDE8F7]/60',
      danger: 'bg-[#C94A4A] text-white hover:bg-[#B03D3D]',
    }

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      md: 'min-h-[44px] px-4 py-2.5 text-[15px]',
      lg: 'min-h-[50px] px-6 py-3 text-[17px]',
      xl: 'min-h-[56px] px-8 py-4 text-[18px]',
    }

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <span
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          />
        )}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
