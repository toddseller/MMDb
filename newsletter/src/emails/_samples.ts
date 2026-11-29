import type { CollectionProps } from './_collection.tsx'
import { THEMES } from './_themes.ts'

const tmdb = (size: string, path: string) => `https://image.tmdb.org/t/p/${size}${path}.jpg`

const movie = (title: string, year: string, poster: string, plain: string, titled: string, blurb: string) => ({
  title, year, blurb, link: '#', poster: tmdb('w342', poster), backdrop: tmdb('w780', plain), titledArt: tmdb('w780', titled),
})

export const SAMPLE: CollectionProps = {
  date: 'December 1, 2026',
  title: 'Naughty List',
  hook: 'Be naughty this Christmas with these classic non-Christmas Christmas movies!',
  theme: THEMES.dark,
  cards: [
    movie('Die Hard', '1988', '/7Bjd8kfmDSOzpmhySpEhkUyK2oH', '/bvk2AAH64lP2YZs02Q3jskfHT8j', '/njmGzxPm3oBLwlwBKPMklO8rizw',
      "NYPD cop John McClane's plan to reconcile with his estranged wife is thrown for a serious loop when, minutes after he arrives at her office's holiday party, the entire building is overtaken by a group of terrorists."),
    movie('Kiss Kiss Bang Bang', '2005', '/aWfjIkpENFX6Uw82pET7EQ6jnrd', '/kKdBNPXfjENj3wG5qtiCrZ2wflp', '/lcAbdc6niS6GDZpMJvUrhlT40Qw',
      'A petty thief posing as an actor is brought to Los Angeles for an unlikely audition and finds himself in the middle of a murder investigation.'),
    movie('L.A. Confidential', '1997', '/7jqrauDn3HabyvKfeKTBjzKNeom', '/hUn13Hom8OWMYpR1ay0diwswwdP', '/vFjbnicroBmBLq7FOb1i7cQQhBM',
      'Three detectives in the corrupt and brutal L.A. police force of the 1950s use differing methods to uncover a conspiracy behind a mass murder.'),
    movie('Edward Scissorhands', '1990', '/e0FqKFvGPdQNWG8tF9cZBtev9Em', '/uNLIMPxknsV4n3IAEDpS1iqF5dm', '/2XaShDSpiXNydFMrQyYRVUMOtcC',
      'A gentle man, with scissors for hands, is brought into a new community after living in isolation.'),
  ],
  viewUrl: '#',
  unsubscribeUrl: '#',
  recipient: 'reader@example.com',
}
