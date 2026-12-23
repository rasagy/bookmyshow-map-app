// Maki icons by Mapbox (CC0): https://labs.mapbox.com/maki-icons/
// Imported one by one so only these files end up in the bundle.
import cafe from '@mapbox/maki/icons/cafe.svg?raw'
import heart from '@mapbox/maki/icons/heart.svg?raw'
import parking from '@mapbox/maki/icons/parking.svg?raw'
import restaurant from '@mapbox/maki/icons/restaurant.svg?raw'

// Drop the XML prolog and the ids, which would repeat for every icon on the page
const clean = (svg: string) =>
  svg
    .slice(svg.indexOf('<svg'))
    .replace(/ id="[^"]*"/g, '')
    .replace('<svg', '<svg aria-hidden="true"')

// The first three keys match PlaceType, so a place's type is also its icon name
export const MAKI = {
  restaurant: clean(restaurant),
  cafe: clean(cafe),
  parking: clean(parking),
  heart: clean(heart),
}
