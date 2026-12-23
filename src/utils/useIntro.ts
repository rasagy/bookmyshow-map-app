import { useCallback, useEffect, useState } from 'react'

export type IntroState = 'pending' | 'playing' | 'done'

const MAX_WAIT_MS = 1000 // start anyway if the map is slow
const LENGTH_MS = 1100 // longest delay + longest animation, with a little slack

/**
 * Opening sequence, played once per page load. Call `start` when the map is
 * ready. The list and the map both read `intro`, so they move together.
 */
export function useIntro() {
  const [intro, setIntro] = useState<IntroState>('pending')
  const start = useCallback(() => setIntro((s) => (s === 'pending' ? 'playing' : s)), [])

  useEffect(() => {
    if (intro === 'done') return
    const timer =
      intro === 'pending'
        ? setTimeout(start, MAX_WAIT_MS)
        : setTimeout(() => setIntro('done'), LENGTH_MS)
    return () => clearTimeout(timer)
  }, [intro, start])

  return { intro, start }
}
