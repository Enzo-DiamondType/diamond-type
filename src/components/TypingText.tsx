import { useEffect, useRef } from 'react'
import './TypingText.css'

type Props = {
  text: string
  position: number
  hasError: boolean
  started: boolean
}

export default function TypingText({ text, position, hasError, started }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const currentRef = useRef<HTMLSpanElement>(null)

  // Keeps the line you are typing on in view. As you move down, the text
  // scrolls so you always see the line above and the line below.
  useEffect(() => {
    const box = scrollRef.current
    const current = currentRef.current
    if (!box || !current) return
    const lineHeight = parseFloat(getComputedStyle(box).lineHeight)
    if (Number.isNaN(lineHeight)) return
    const line = Math.round(current.offsetTop / lineHeight)
    box.scrollTop = Math.max(0, line - 1) * lineHeight
  }, [position])

  return (
    <div className="text-box">
      <div className="text-scroll" ref={scrollRef}>
        {started ? (
          text.split('').map((char, i) => {
            let cls = 'pending'
            if (i < position) cls = 'correct'
            else if (i === position) cls = hasError ? 'wrong' : 'current'
            return (
              <span
                key={i}
                className={cls}
                ref={i === position ? currentRef : null}
              >
                {char}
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
