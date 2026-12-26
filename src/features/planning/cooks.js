import { DEFAULT_SECTIONS, resolveSection } from '../../lib/mealSections'

const shortName = (section) => (section.startsWith('Rob') ? 'Rob' : 'Chey')

// Who can cook: each person is one picks list.
export const COOKS = DEFAULT_SECTIONS.map(section => ({ section, name: shortName(section) }))

// Who's cooking, from the list the pick came from.
export const cookName = (pick) => shortName(resolveSection(pick.section))
