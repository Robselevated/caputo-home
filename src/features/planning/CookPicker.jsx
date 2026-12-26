import { Pill } from '../../components/ui/Pill'
import { COOKS } from './cooks'

// "Who is cooking?" with a chip per person. The value is that person's list.
export function CookPicker({ value, onChange }) {
  return (
    <div role="group" aria-label="Who is cooking?" className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[15px] text-ink-2">Who is cooking?</span>
      {COOKS.map(({ section, name }) => (
        <Pill key={section} active={value === section} onClick={() => onChange(section)}>{name}</Pill>
      ))}
    </div>
  )
}
