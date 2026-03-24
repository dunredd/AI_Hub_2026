import { type HTMLAttributes } from 'react'
import { motion } from 'framer-motion'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hover?: boolean
}

export function Card({ hover = false, children, className = '', ...props }: CardProps) {
  const Comp = hover ? motion.div : 'div'
  const hoverProps = hover ? { whileHover: { y: -2, transition: { duration: 0.2 } } } : {}

  return (
    <Comp
      className={`bg-bg-secondary border border-border-default rounded-[var(--radius-lg)] p-4 ${className}`}
      {...(hoverProps as any)}
      {...props}
    >
      {children}
    </Comp>
  )
}
