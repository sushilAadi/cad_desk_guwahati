// The three times of day: where the sun or moon stands, and the colour of everything the open air lights up.
import { SUN } from './garden.js';
export const TIMES = {
  day: { label: 'Day', dir: SUN, sun: [1, 0.92, 0.8], power: 3, open: [1, 1, 1], card: [1, 1, 1], hills: [1, 1, 1], fog: '#cfdfe9', out: 1, env: 1, lamps: 0, shade: 0.35, glow: 0.7,
    sky: { low: [0.72, 0.82, 0.88], high: [0.20, 0.42, 0.74], cloud: [1.02, 1.01, 0.99], halo: [1, 0.9, 0.7], wide: 0.12, disc: 6, size: 1800, stars: 0 } },
  // 21 March, about 40 minutes before the sun goes down: low in the west, behind the house
  sunset: { label: 'Sunset', dir: [-0.077, 0.156, -0.985], sun: [1, 0.56, 0.27], power: 2.7, open: [0.60, 0.46, 0.42], card: [0.62, 0.42, 0.30], hills: [0.62, 0.42, 0.42], fog: '#d9a386', out: 2, env: 0.6, lamps: 1, shade: 0.55, glow: 0.9,
    sky: { low: [0.98, 0.55, 0.30], high: [0.20, 0.27, 0.50], cloud: [1.0, 0.52, 0.38], halo: [1, 0.55, 0.22], wide: 0.75, disc: 5, size: 900, stars: 0 } },
  night: { label: 'Night', dir: [-0.36, 0.62, 0.70], sun: [0.55, 0.70, 1], power: 0.075, open: [0.016, 0.023, 0.042], floor: [0.55, 0.55, 0.85], card: [0.010, 0.017, 0.030], hills: [0.022, 0.032, 0.055], fog: '#0b1220', out: 4.4, env: 0.05, lamps: 3, shade: 0.5, glow: 0.9,
    sky: { low: [0.034, 0.050, 0.088], high: [0.006, 0.010, 0.026], cloud: [0.030, 0.040, 0.066], halo: [0.75, 0.85, 1], wide: 0.02, disc: 1.4, size: 2600, stars: 1 } }
};
// The tour: walk to a place, look round, go on. cut = fade to it instead of walking. at = where to stand and look; without it the room's own view is used.
export const TOUR = [
  { time: 'day', cut: 1, at: [21, 101, 0, 21.5, 40, 0.16], text: 'Your house from the front road. It faces east, on a corner with two roads.' },
  { at: [23, 74, 0, 29, 40, 0.16], text: 'The gate slides open into the front garden, 40 ft deep.' },
  { room: [0, 'Drawing room'], text: "Ground floor drawing room, 14'3\" × 14'." },
  { room: [0, 'Dining'], text: "Dining, 10' × 8', open to the drawing room." },
  { room: [0, 'Kitchen'], text: "Kitchen, 8' × 8', with the utility behind it." },
  { room: [0, 'Bedroom 1'], text: "Bedroom 1, 14' × 14', with its own toilet." },
  { room: [1, 'Verandah'], text: "Up the stairs to the 1st floor verandah, 17'2\" × 9'8\"." },
  { room: [1, 'Drawing room'], text: 'The upper drawing room is larger and has a balcony.' },
  { room: [1, 'Bedroom 4'], text: "Bedroom 4, 12' × 12', with a south balcony." },
  { time: 'sunset', cut: 1, room: [3, 'Balcony of bedroom 1'], text: 'Sunset. The balcony of bedroom 1 on the 3rd floor looks west.' },
  { cut: 1, at: [28, 30, 45.5, 18, -60, -0.02], text: 'The roof terrace at sunset.' },
  { time: 'night', cut: 1, room: [2, 'Drawing room'], text: 'Night. The lamps are on in the 2nd floor drawing room.' },
  { room: [2, 'Bedroom 2'], text: "Bedroom 2, 14'4\" × 14', by lamplight." },
  { cut: 1, at: [23, 84, 0, 21.5, 40, 0.24], text: 'Home at night. That is the whole tour: walk on wherever you like.' }
];
