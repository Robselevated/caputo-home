import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import { IconButton } from './IconButton'

// Round back control on a sub-page. `label` says where it goes, so the name
// reads right in a screen reader's button list.
export function BackButton({ to, onClick, label, variant = 'control' }) {
  const navigate = useNavigate()
  return (
    <IconButton label={label} variant={variant} size={46} onClick={onClick ?? (() => navigate(to))}>
      <ChevronLeft size={21} aria-hidden="true" />
    </IconButton>
  )
}

// Title row of a sub-page: back control, then a smaller heading.
export function SubPageHeader({ title, ...back }) {
  return (
    <div className="flex items-center gap-3.5">
      <BackButton {...back} />
      <h1 className="min-w-0 flex-1 font-heading text-[30px] font-extrabold leading-[1.05] tracking-[-0.03em] text-olive-dark">{title}</h1>
    </div>
  )
}
