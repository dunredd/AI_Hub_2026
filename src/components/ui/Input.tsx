import { type InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  icon?: React.ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, icon, className = '', ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && <label className="text-sm text-text-secondary">{label}</label>}
        <div className="relative">
          {icon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            className={`w-full h-9 bg-bg-elevated border border-border-default rounded-[var(--radius-md)] px-3 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-accent-primary transition-colors ${icon ? 'pl-9' : ''} ${className}`}
            {...props}
          />
        </div>
      </div>
    )
  }
)
