import React from 'react'
import { cn } from '@/lib/utils'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-[16px] font-medium text-[#252238]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={cn(
            'min-h-[48px] w-full rounded-xl border border-[#E8E5EF] bg-white px-4 py-3 text-[17px] text-[#252238] placeholder:text-[#777487] transition-colors',
            'focus:border-[#55418D] focus:outline-none focus:ring-2 focus:ring-[#55418D]/20',
            error && 'border-[#C94A4A] focus:border-[#C94A4A] focus:ring-[#C94A4A]/20',
            className
          )}
          {...props}
        />
        {helperText && !error && <p className="text-[14px] text-[#777487]">{helperText}</p>}
        {error && (
          <p role="alert" className="text-[14px] font-medium text-[#C94A4A]">
            {error}
          </p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
