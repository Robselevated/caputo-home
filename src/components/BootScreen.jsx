import { BUILD_ID } from '../lib/buildId'
import { Logo } from './Logo'

// Full-screen boot state: logo, one line, build id. No spinner; the
// icon is the brand and the line says what is happening.
export default function BootScreen({ heading, message, children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ground px-5 text-center">
      <Logo />
      {heading && <h1 className="mt-5 font-heading text-2xl font-bold text-olive-dark">{heading}</h1>}
      {message && <p role="status" className={`${heading ? 'mt-1.5' : 'mt-5'} text-base text-ink-2`}>{message}</p>}
      {children}
      <p className="mt-8 text-[13px] text-ink-2">v{BUILD_ID}</p>
    </div>
  )
}
