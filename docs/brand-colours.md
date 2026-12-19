# CampusGrow brand colours

## Priority

The supplied green palette is CampusGrow's first visual priority. Use it as the source of truth for the product interface, design system, illustrations, and future brand assets. Keep the overall experience calm, clear, student-friendly, and consistent across light and dark themes.

## Core palette

| Role | Colour | Hex |
| --- | --- | --- |
| Main background | Pale green-white | `#F5FBF6` |
| Mint green | Light green surface | `#E8F5E9` |
| Soft green | Soft emphasis | `#B9E4C9` |
| Fresh green | Bright brand accent | `#75C99A` |
| Emerald green | Primary action and links | `#16865A` |
| Deep green | Dark surface and primary text | `#102B24` |
| Secondary text | Muted green-grey | `#557267` |

## How to apply it

- Use the main background for light-theme page canvases and white for elevated content surfaces.
- Use mint green for quiet panels, selected learning-path areas, and secondary surfaces.
- Use soft green and fresh green for progress, illustrations, highlights, and supportive emphasis.
- Use emerald green for primary actions and links. Use deep green for readable text on pale backgrounds.
- Use secondary text for supporting labels and descriptions, not for essential low-contrast text.
- In dark mode, use green-tinted charcoal for the canvas and elevated surfaces. Reserve the supplied deep green for code panels or selected details, and use fresh/soft green for accents, focus, and readable primary controls.
- Reserve warning, danger, success, and information colours for their semantic meaning. Add or adjust related colours only when a UI state requires them, and preserve readable contrast.
- Use `styles/tokens.css` as the shared source of semantic colour values. Components should consume tokens rather than introduce unrelated one-off greens.
