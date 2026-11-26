import { Grid2X2, Shapes, Eye, Hash, PackageOpen } from 'lucide-react'
import type { TranslationDict } from '@/i18n/en'
import type { GameSlug, Difficulty } from '@/types'

export function getGameInfo(slug: GameSlug, t: TranslationDict) {
  switch (slug) {
    case 'memory-match':
      return {
        slug,
        name: t.games.memoryMatch.name,
        shortDesc: t.games.memoryMatch.shortDesc,
        instructions: t.games.memoryMatch.instructions,
        icon: Grid2X2,
        accentBg: 'bg-[#EDE8F7]',
        accentText: 'text-[#55418D]',
      }
    case 'pattern-recognition':
      return {
        slug,
        name: t.games.patternRecognition.name,
        shortDesc: t.games.patternRecognition.shortDesc,
        instructions: t.games.patternRecognition.instructions,
        icon: Shapes,
        accentBg: 'bg-[#E6F5F3]',
        accentText: 'text-[#299C91]',
      }
    case 'attention-challenge':
      return {
        slug,
        name: t.games.attentionChallenge.name,
        shortDesc: t.games.attentionChallenge.shortDesc,
        instructions: t.games.attentionChallenge.instructions,
        icon: Eye,
        accentBg: 'bg-[#EDE8F7]',
        accentText: 'text-[#55418D]',
      }
    case 'number-sequence':
      return {
        slug,
        name: t.games.numberSequence.name,
        shortDesc: t.games.numberSequence.shortDesc,
        instructions: t.games.numberSequence.instructions,
        icon: Hash,
        accentBg: 'bg-[#E6F5F3]',
        accentText: 'text-[#299C91]',
      }
    case 'object-recall':
      return {
        slug,
        name: t.games.objectRecall.name,
        shortDesc: t.games.objectRecall.shortDesc,
        instructions: t.games.objectRecall.instructions,
        icon: PackageOpen,
        accentBg: 'bg-[#EDE8F7]',
        accentText: 'text-[#55418D]',
      }
  }
}

export function getDifficultyLabel(diff: Difficulty, t: TranslationDict): string {
  if (diff === 'easy') return t.games.easy
  if (diff === 'medium') return t.games.medium
  return t.games.hard
}
