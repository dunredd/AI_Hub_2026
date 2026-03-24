interface SliderProps {
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
  label?: string
}

export function Slider({ value, min = 0, max = 1, step = 0.1, onChange, label }: SliderProps) {
  const percent = ((value - min) / (max - min)) * 100

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <div className="flex justify-between items-center">
          <span className="text-sm text-text-secondary">{label}</span>
          <span className="text-xs text-text-tertiary font-mono">{value.toFixed(1)}</span>
        </div>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
        style={{
          background: `linear-gradient(to right, var(--color-accent-primary) ${percent}%, var(--color-bg-elevated) ${percent}%)`,
        }}
      />
    </div>
  )
}
