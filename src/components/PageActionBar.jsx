import { useLayoutEffect } from 'react'

const HEIGHT = '71px'

// A row of buttons pinned just above the tab bar. Its height is published as
// --nav-extra so the page padding and the toasts clear it too.
export function PageActionBar({ children }) {
  useLayoutEffect(() => {
    const root = document.documentElement.style
    root.setProperty('--nav-extra', HEIGHT)
    return () => root.setProperty('--nav-extra', '0px')
  }, [])
  return (
    <div className="fixed inset-x-0 z-40 border-t border-hairline bg-ground bottom-[calc(59px+max(env(safe-area-inset-bottom,0px),0.75rem))]">
      <div className="mx-auto flex max-w-md gap-2 px-5 py-2.5">{children}</div>
    </div>
  )
}
