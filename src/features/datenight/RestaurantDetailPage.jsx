import { useState } from 'react'
import { useParams, useNavigate } from 'react-router'
import { MapPin, Heart, RotateCcw, X, UtensilsCrossed } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useRestaurants, averageScore, parseScore, PEOPLE, scoreDigits, formatScoreDigits, scoreToDigits } from '../../hooks/useRestaurants'
import { BackButton } from '../../components/ui/BackButton'
import { Card, SectionTitle } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { IconButton } from '../../components/ui/IconButton'
import { Input } from '../../components/ui/Field'
import { EmptyState } from '../../components/ui/EmptyState'
import { ListSkeleton } from '../../components/ui/Skeleton'
import { mapsLink } from './placesSearch'
import { visitDate } from './visitDate'
import { PlaceDetailsCard } from './PlaceDetailsCard'

// One note. Tap the text to edit it in place; Enter or leaving the box
// saves, Escape puts it back, and clearing it deletes the note.
function NoteItem({ note, onEdit, onRemove }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(note.body)

  const start = () => { setText(note.body); setEditing(true) }
  const save = () => { setEditing(false); if (text.trim() !== note.body) onEdit(note.id, text) }

  return (
    <li className="flex min-h-[48px] items-center gap-1 border-b border-hairline">
      {editing ? (
        <Input
          value={text}
          autoFocus
          aria-label="Edit note"
          maxLength={500}
          enterKeyHint="done"
          onChange={(e) => setText(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') { setText(note.body); setEditing(false) }
          }}
          className="min-w-0 flex-1 !h-11"
        />
      ) : (
        <button type="button" aria-label={`Edit note: ${note.body}`} onClick={start} className="min-h-[44px] min-w-0 flex-1 py-2 text-left">
          {note.body}
        </button>
      )}
      <IconButton label={`Delete note: ${note.body}`} onClick={() => onRemove(note.id)}>
        <X size={17} aria-hidden="true" />
      </IconButton>
    </li>
  )
}

// One person's score. Digits only: the last digit is the tenths, so typing 97
// shows 9.7 and 100 shows 10.0; a typed dot is ignored. Saved on blur or
// Enter; an empty box clears it.
function ScoreField({ person, saved, onSave }) {
  const [digits, setDigits] = useState(scoreToDigits(saved))
  const id = `score-${person.key}`

  const handleChange = (e) => {
    const next = scoreDigits(e.target.value)
    if (next != null) setDigits(next)
  }

  const commit = () => {
    const score = digits ? parseScore(formatScoreDigits(digits)) : null
    if (score !== saved) onSave(score)
  }

  return (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-1.5 rounded-bar bg-olive-dark py-2 pl-3 pr-2">
      <label htmlFor={id} className="min-w-0 truncate font-semibold">{person.label}</label>
      <input
        id={id}
        inputMode="numeric"
        pattern="[0-9]*"
        enterKeyHint="done"
        autoComplete="off"
        value={formatScoreDigits(digits)}
        placeholder="-"
        onChange={handleChange}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        className="h-11 w-[54px] shrink-0 rounded-sm2 bg-butter text-center font-heading text-xl font-bold text-ink placeholder:text-ink focus:outline-none focus:ring-2 focus:ring-white"
      />
    </div>
  )
}

export default function RestaurantDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const householdId = profile?.household_id
  const userId = user?.id
  const { restaurants, ratings, notes, loading, markVisited, moveToList, removeRestaurant, setRating, addNote, editNote, removeNote } = useRestaurants(householdId)
  const [draft, setDraft] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)

  const restaurant = restaurants.find(r => r.id === id)
  const back = <BackButton to="/date-night" label="Back to Date Night" />

  if (!restaurant) {
    return (
      <div className="flex flex-col gap-4 px-5">
        {back}
        {loading ? <ListSkeleton /> : <EmptyState icon={UtensilsCrossed} title="That restaurant isn't here" hint="It may have been removed." />}
      </div>
    )
  }

  const placeRatings = ratings.filter(r => r.restaurant_id === id)
  const average = averageScore(placeRatings)
  const placeNotes = notes.filter(n => n.restaurant_id === id)
  const archived = restaurant.status === 'archived'
  const subtitle = [restaurant.cuisine, archived && restaurant.visited_at ? `Went ${visitDate(restaurant.visited_at)}` : null].filter(Boolean).join(', ')

  // Google's profile leads for a place still to try; for one we've been to, our scores and notes come first.
  const googleProfile = <PlaceDetailsCard placeId={restaurant.place_id} />

  const submitNote = async (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    const res = await addNote(id, userId, draft)
    if (!res?.error) setDraft('')
  }

  const handleRemove = async () => {
    if (!confirmRemove) { setConfirmRemove(true); return }
    const res = await removeRestaurant(id)
    if (!res?.error) navigate('/date-night', { replace: true })
  }

  return (
    <div className="flex flex-col gap-4 px-5">
      {back}
      <div>
        <h1 className="text-balance font-heading text-[38px] font-extrabold leading-[1.02] tracking-[-0.035em] text-olive-dark">{restaurant.name}</h1>
        {subtitle && <p className="mt-1.5 text-ink-2">{subtitle}</p>}
        {restaurant.address && <p className="mt-0.5 text-[15px] text-ink-2">{restaurant.address}</p>}
      </div>

      <div className="flex gap-2">
        {archived ? (
          <Button className="flex-1 !px-2.5" onClick={() => moveToList(id)}>
            <RotateCcw size={19} aria-hidden="true" />
            Let's go back
          </Button>
        ) : (
          <Button className="flex-1 !px-2.5" onClick={() => markVisited(id)}>
            <Heart size={19} aria-hidden="true" />
            We went
          </Button>
        )}
        <a
          href={mapsLink(restaurant)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full bg-control px-2.5 text-[15px] font-bold text-ink active:bg-track"
        >
          <MapPin size={19} aria-hidden="true" />
          Google Maps
        </a>
      </div>
      {archived && <p className="-mt-2 text-sm text-ink-2">Let's go back puts it on Up next again. Scores and notes stay.</p>}
      {!archived && googleProfile}

      {archived && (
        <section className="rounded-hero bg-olive p-5 text-white">
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Our score</h2>
              <p className="text-sm text-olive-pale">Tap a score to change it</p>
            </div>
            {average != null && <p className="font-heading text-5xl font-extrabold leading-none tracking-[-0.03em]">{average.toFixed(1)}</p>}
          </div>
          <div className="flex gap-2.5">
            {PEOPLE.map(p => {
              const saved = placeRatings.find(r => r.person === p.key)
              const score = saved != null ? Number(saved.score) : null
              return (
                <ScoreField
                  key={`${p.key}:${score ?? ''}`}
                  person={p}
                  saved={score}
                  onSave={(next) => setRating(id, p.key, next, userId)}
                />
              )
            })}
          </div>
        </section>
      )}

      <Card as="section" className="p-4">
        <SectionTitle>Notes</SectionTitle>
        {placeNotes.length > 0 && (
          <ul className="mt-1">
            {placeNotes.map(n => <NoteItem key={n.id} note={n} onEdit={editNote} onRemove={removeNote} />)}
          </ul>
        )}
        <form onSubmit={submitNote} className="mt-2.5 flex gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a note"
            aria-label="Add a note"
            maxLength={500}
            enterKeyHint="send"
            className="min-w-0 flex-1"
          />
          <Button type="submit" disabled={!draft.trim()}>Add</Button>
        </form>
      </Card>

      {archived && googleProfile}

      <Button variant={confirmRemove ? 'danger' : 'ghost'} onClick={handleRemove} onBlur={() => setConfirmRemove(false)}>
        {confirmRemove ? 'Tap again to remove' : 'Remove from Date Night'}
      </Button>
    </div>
  )
}
