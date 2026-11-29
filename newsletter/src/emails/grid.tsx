import { CollectionFrame, type CollectionProps } from './_collection.tsx'
import { Cards, HeroCard } from './_parts.tsx'
import { SAMPLE } from './_samples.ts'

export default function Grid(props: CollectionProps) {
  const { cards, theme } = props
  const [first, ...rest] = cards
  const hero = first?.backdrop ? { ...first, backdrop: first.backdrop } : undefined
  return (
    <CollectionFrame {...props}>
      <HeroCard hero={hero} theme={theme} />
      <Cards cards={hero ? rest : cards} theme={theme} />
    </CollectionFrame>
  )
}

Grid.PreviewProps = SAMPLE
