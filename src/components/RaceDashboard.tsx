import type { ReactNode } from 'react'
import './RaceDashboard.css'

type Props = {
  wpm: number
  accuracy: number
  position: string
  progress: number
  children: ReactNode
}

export default function RaceDashboard({
  wpm,
  accuracy,
  position,
  progress,
  children,
}: Props) {
  return (
    <div className="dashboard">
      <div className="dash-side">
        <dl className="dash-mini">
          <div>
            <dt>WPM</dt>
            <dd>{Math.round(wpm)}</dd>
          </div>
          <div>
            <dt>Acc</dt>
            <dd>
              {Math.round(accuracy)}
              <small>%</small>
            </dd>
          </div>
        </dl>
        <div className="dash-big">
          <strong>{position}</strong>
          <span>Position</span>
        </div>
      </div>

      <div className="dash-center">{children}</div>

      <div className="dash-side dash-side-right">
        <div className="dash-big">
          <strong>
            {Math.round(progress * 100)}
            <small>%</small>
          </strong>
          <span>Progress</span>
        </div>
      </div>
    </div>
  )
}
