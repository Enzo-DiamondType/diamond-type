import { useEffect, useRef } from 'react'
import './TypingText.css'

type Props = {
  text: string
  position: number
  hasError: boolean
  started: boolean
}

export default function TypingText({
  text,
  position,
  hasError,
  started,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const currentRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const box = scrollRef.current
    const current = currentRef.current
    if (!box || !current) return

    const lineHeight = Number.parseFloat(getComputedStyle(box).lineHeight)
    if (!Number.isFinite(lineHeight) || lineHeight <= 0) return

    const relativeTop = current.offsetTop - box.offsetTop
    const currentLine = Math.max(0, Math.floor(relativeTop / lineHeight))
    const targetScroll = Math.max(0, (currentLine - 1) * lineHeight)

    if (Math.abs(box.scrollTop - targetScroll) > lineHeight / 2) {
      box.scrollTo({ top: targetScroll, behavior: 'smooth' })
    }
  }, [position, started])

  return (
    <div className="text-box" aria-label="Typing passage">
      <div className="text-scroll" ref={scrollRef}>
        {started ? (
          text.split('').map((character, index) => {
            let className = 'pending'
            if (index < position) className = 'correct'
            else if (index === position) {
              className = hasError ? 'wrong' : 'current'
            }

            return (
              <span
                key={`${index}-${character}`}
                className={className}
                ref={index === position ? currentRef : null}
              >
                {character}
              </span>
            )
          })
        ) : (
          <span className="pending">Get ready...</span>
        )}
      </div>
    </div>
  )
}
