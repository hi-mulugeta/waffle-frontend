# Waffle (ዋፍል) — Highland Emerald & Honey Gold Design System

## 1. Visual Identity (Google Stitch)
- **Stitch Project:** `projects/8424390216460356670`
- **Active Stitch Design System:** `assets/10462629181895359847` (*Waffle Highland Emerald & Honey Gold*)
- **Fonts:** `Outfit` (geometric display headings) + `Inter` (body & tabular numbers) + `Noto Sans Ethiopic` (Amharic).
- **Signature Mood:** Trustworthy fintech prosperity meets Ethiopian highland warmth (Limestone Cotton, Deep Obsidian Pine, Highland Emerald, Honey Gold / Tej).

## 2. Color Tokens (`tailwind.config.ts`)
| Token | Hex | Role |
| :--- | :--- | :--- |
| `background` | `#F7F6F1` | Warm Limestone Cotton canvas |
| `surface` | `#FFFFFF` | Pure crisp card/header/modal surface |
| `surfaceMuted` | `#EFECE3` | Warm Sand recessed fills |
| `ink` / `textPrimary` | `#0F1F1B` | Deep Obsidian Pine primary text (16.4:1 contrast) |
| `textSecondary` | `#53635E` | Muted Slate Sage secondary text (5.7:1 contrast) |
| `accent` | `#0B6E4F` | Highland Emerald primary CTA & trust color |
| `accentHover` | `#08543C` | Deep Emerald hover/pressed state |
| `accentSubtle` | `#E3F3EC` | Soft Mint tint for odds cards & highlights |
| `gold` | `#D99018` | Ethiopian Honey Gold for scarcity badges, ticker & certificates |
| `goldSubtle` | `#FDF4E2` | Soft Honey background tint |
| `border` | `#E0DDD2` | Crisp 1px section divider hairlines |
| `borderStrong` | `#CBC6B6` | Hover & spotlight borders |
| `success` / `warning` / `error` | `#15803D` / `#C2410C` / `#BE123C` | Verified/mine, held/urgent, paid-by-others/errors |

## 3. Section Dividers & Pagination Strategy
- Every major homepage section is separated by crisp `1px solid #E0DDD2` horizontal hairlines (`border-b border-border`).
- **Marketplace Waffles Grid:** True infinite scroll (`useInfiniteProducts` + `IntersectionObserver`).
- **Winner Stories (Testimonials):** Clean Prev/Next pagination (3 per page on Home, 6 per page on Admin).
- **My Entries / Wins:** Paginated (10 entries/page, 6 wins/page).
- **Global Spot Board (`SpotPicker`):** Paginated (100 spots/page) with `Jump to #` and `Lucky pick`.
