import React from 'react'
import { cn } from '@/lib/utils'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'lavender' | 'teal' | 'success' | 'warning' | 'neutral'
}

export const Badge: React.FC<BadgeProps> = ({ className, variant = 'default', children, ...props }) => {
  const styles: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#EDE8F7] text-[#55418D] border-[#D8CFF0]',
    lavender: 'bg-[#EDE8F7] text-[#55418D] border-[#D8CFF0]',
    teal: 'bg-[#E6F5F3] text-[#1D746C] border-[#BCE3DF]',
    success: 'bg-[#EAF5EE] text-[#226B41] border-[#C5E3D0]',
    warning: 'bg-[#FDF4E3] text-[#8A5B10] border-[#F2DCAD]',
    neutral: 'bg-[#F3F2F8] text-[#56526A] border-[#E8E5EF]',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[14px] font-medium leading-none',
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
