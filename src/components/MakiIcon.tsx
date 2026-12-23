import { MAKI } from '../icons'

/** For React components. The map markers use the MAKI strings directly. */
export default function MakiIcon({ name }: { name: keyof typeof MAKI }) {
  return <span className="maki" dangerouslySetInnerHTML={{ __html: MAKI[name] }} />
}
