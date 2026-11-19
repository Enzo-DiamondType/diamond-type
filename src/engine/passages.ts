
export type PassageDifficulty = 'Beginner' | 'Intermediate' | 'Advanced'
export type PassageCategory =
  | 'Everyday'
  | 'Motivation'
  | 'Technology'
  | 'Nature'
  | 'Sports'

export type Passage = {
  id: string
  category: PassageCategory
  difficulty: PassageDifficulty
  text: string
}

export const PASSAGES: Passage[] = [
  {
    id: 'everyday-01',
    category: 'Everyday',
    difficulty: 'Beginner',
    text: 'A good routine does not need to be complicated. Start with one small task, give it your attention, and keep going until it is finished.',
  },
  {
    id: 'nature-01',
    category: 'Nature',
    difficulty: 'Beginner',
    text: 'Morning light reached across the quiet field. A few birds called from the trees while the breeze moved gently through the grass.',
  },
  {
    id: 'motivation-01',
    category: 'Motivation',
    difficulty: 'Beginner',
    text: 'Progress is built one step at a time. A little practice today can make tomorrow easier, so stay patient and keep improving.',
  },
  {
    id: 'sports-01',
    category: 'Sports',
    difficulty: 'Intermediate',
    text: 'Every competitor has a different strategy, but preparation matters to everyone. Stay focused, learn from mistakes, and finish with confidence.',
  },
  {
    id: 'technology-01',
    category: 'Technology',
    difficulty: 'Intermediate',
    text: 'A useful tool should make difficult work easier. Good design keeps the important features clear while helping people avoid unnecessary steps.',
  },
  {
    id: 'everyday-02',
    category: 'Everyday',
    difficulty: 'Intermediate',
    text: 'Before starting a project, decide what a successful result should look like. Break the work into smaller parts, then check each part as you go.',
  },
  {
    id: 'nature-02',
    category: 'Nature',
    difficulty: 'Intermediate',
    text: 'A storm can change the shape of a landscape in minutes. When the clouds move away, the air feels fresh and the world seems quiet again.',
  },
  {
    id: 'motivation-02',
    category: 'Motivation',
    difficulty: 'Advanced',
    text: 'Consistency is more dependable than a burst of effort. Set a realistic goal, measure your progress honestly, and adjust your approach when needed.',
  },
  {
    id: 'sports-02',
    category: 'Sports',
    difficulty: 'Advanced',
    text: 'A close competition rewards concentration as much as speed. The best performers stay composed, respond to changing conditions, and avoid careless errors.',
  },
  {
    id: 'technology-02',
    category: 'Technology',
    difficulty: 'Advanced',
    text: 'Reliable software is not created by adding features as quickly as possible. It comes from clear decisions, careful testing, and steady improvements.',
  },
  {
    id: 'everyday-03',
    category: 'Everyday',
    difficulty: 'Advanced',
    text: 'A well-organized workspace makes it easier to concentrate. Keep useful materials nearby, remove distractions, and leave enough room to think clearly.',
  },
  {
    id: 'nature-03',
    category: 'Nature',
    difficulty: 'Advanced',
    text: 'Along the coastline, waves arrive in uneven patterns and retreat across the sand. Each passing tide leaves small changes along the shore.',
  },
]

export function choosePassage(targetWpm: number): Passage {
  const targetCharacters = Math.min(260, Math.max(110, targetWpm * 2.5))
  return [...PASSAGES].sort(
    (a, b) =>
      Math.abs(a.text.length - targetCharacters) -
      Math.abs(b.text.length - targetCharacters),
  )[0]
}
