# SIPRA UI Design Skill
## Typography, Spacing, Sizing & Layout Standards

### 1. Design Philosophy

Build SIPRA interfaces with a consistent, spacious, professional SaaS layout.

Core principles:
- Consistent spacing throughout the application.
- Clear visual hierarchy.
- Comfortable reading experience.
- Predictable component sizing.
- Minimal visual clutter.
- Balanced information density.
- Responsive layouts across all screen sizes.
- Consistent alignment and proportions.

Use BoardUI components as the primary UI foundation. Do not introduce arbitrary component dimensions when an established BoardUI sizing convention exists.

---


---

### 2. Color System

SIPRA uses an orange-led, light-first visual identity. Keep the interface professional, approachable, and readable. BoardUI components should use these shared color tokens wherever possible.

#### Brand colors

| Token | Hex | Usage |
|---|---|---|
| brand-50 | `#FFF7ED` | Very light orange backgrounds |
| brand-100 | `#FFEDD5` | Subtle highlighted surfaces |
| brand-200 | `#FED7AA` | Soft borders and selected states |
| brand-300 | `#FDBA74` | Decorative accents |
| brand-400 | `#FB923C` | Secondary brand emphasis |
| brand-500 | `#F97316` | Primary brand color |
| brand-600 | `#EA580C` | Hover and active states |
| brand-700 | `#C2410C` | Strong emphasis |
| brand-800 | `#9A3412` | High-contrast brand text |
| brand-900 | `#7C2D12` | Deep brand tone |

Use `brand-500` as the default primary action color. Use `brand-600` for hover and active states. Do not use orange for every element; reserve it for primary actions, selected navigation, key highlights, and brand moments.

#### Neutral colors

| Token | Hex | Usage |
|---|---|---|
| neutral-0 | `#FFFFFF` | Main cards and surfaces |
| neutral-50 | `#FAFAFA` | Subtle page backgrounds |
| neutral-100 | `#F4F4F5` | Muted backgrounds |
| neutral-200 | `#E4E4E7` | Borders and dividers |
| neutral-300 | `#D4D4D8` | Stronger borders |
| neutral-400 | `#A1A1AA` | Placeholder and disabled text |
| neutral-500 | `#71717A` | Secondary text |
| neutral-600 | `#52525B` | Supporting text |
| neutral-700 | `#3F3F46` | Strong body text |
| neutral-800 | `#27272A` | Headings |
| neutral-900 | `#18181B` | Primary text |

#### Semantic colors

Use semantic colors consistently for feedback and status. Do not use them as decorative accents.

| Purpose | Light background | Foreground |
|---|---|---|
| Success | `#F0FDF4` | `#15803D` |
| Warning | `#FFFBEB` | `#B45309` |
| Error / destructive | `#FEF2F2` | `#B91C1C` |
| Information | `#EFF6FF` | `#1D4ED8` |

Use appropriate darker border colors when a semantic component requires a visible outline. Ensure text and icons have sufficient contrast against their backgrounds.

#### Semantic UI tokens

Map palette colors to these application-level roles instead of hardcoding hex values throughout components.

| Token | Value | Usage |
|---|---|---|
| `--background` | `#FAFAFA` | Application page background |
| `--foreground` | `#18181B` | Primary text |
| `--surface` | `#FFFFFF` | Cards, panels and menus |
| `--surface-muted` | `#F4F4F5` | Muted sections |
| `--surface-hover` | `#FAFAFA` | Hovered neutral surfaces |
| `--border` | `#E4E4E7` | Default borders and dividers |
| `--border-strong` | `#D4D4D8` | Emphasized borders |
| `--primary` | `#F97316` | Primary actions and selected states |
| `--primary-hover` | `#EA580C` | Primary hover state |
| `--primary-foreground` | `#FFFFFF` | Text/icons on primary surfaces |
| `--muted-foreground` | `#71717A` | Secondary text |
| `--success` | `#15803D` | Success indicators |
| `--warning` | `#B45309` | Warning indicators |
| `--destructive` | `#B91C1C` | Error and destructive actions |
| `--info` | `#1D4ED8` | Informational indicators |

#### Suggested CSS variables

```css
:root {
  color-scheme: light;

  --background: #fafafa;
  --foreground: #18181b;

  --surface: #ffffff;
  --surface-muted: #f4f4f5;
  --surface-hover: #fafafa;

  --border: #e4e4e7;
  --border-strong: #d4d4d8;

  --primary: #f97316;
  --primary-hover: #ea580c;
  --primary-foreground: #ffffff;

  --muted-foreground: #71717a;

  --success: #15803d;
  --success-background: #f0fdf4;

  --warning: #b45309;
  --warning-background: #fffbeb;

  --destructive: #b91c1c;
  --destructive-background: #fef2f2;

  --info: #1d4ed8;
  --info-background: #eff6ff;
}
```

Adapt these variables to the theming API and token conventions used by the installed BoardUI setup. Avoid maintaining competing color systems.

#### Color usage rules

- Use orange as the primary brand accent, not as a general background color.
- Keep most page backgrounds neutral and most content surfaces white.
- Use dark neutral colors for headings and primary text.
- Use muted neutral colors for secondary text, placeholders, and metadata.
- Use subtle borders to separate surfaces; avoid heavy outlines.
- Use semantic colors only when their meaning is clear.
- Do not communicate status using color alone; include text, icons, or labels.
- Maintain accessible contrast for text, controls, and focus indicators.
- Keep hover, focus, selected, disabled, and active states visually consistent.
- Avoid introducing additional accent colors without a clear semantic or product reason.
- Use the same color tokens across marketing, teacher, and student workspaces.

#### Dark mode

The initial SIPRA interface should be light-first. Do not introduce a separate dark palette or dark-mode styling unless dark mode is explicitly added as a product requirement. Keep token-based styling so a future dark theme can be introduced without rewriting components.

### 3. Typography

#### Font families

| Purpose | Font |
|---|---|
| English | Inter |
| Sinhala | Noto Sans Sinhala |
| Numeric data | Inter |
| Code / technical data | JetBrains Mono |

Use appropriate font fallbacks.

```css
font-family: "Inter", "Noto Sans Sinhala", sans-serif;
```

#### Font sizes

| Usage | Size | Weight |
|---|---:|---:|
| Main page title | 28px | 600 |
| Section heading | 22px | 600 |
| Subsection heading | 18px | 600 |
| Card heading | 16px | 600 |
| Body text | 14px | 400 |
| Secondary text | 13px | 400 |
| Small metadata | 12px | 400 |
| Labels | 13px | 500 |
| Button text | 14px | 500 |
| Large statistics | 30px | 600 |
| Table content | 13px | 400 |

#### Typography rules

- Use 400 for regular body text.
- Use 500 for labels and medium emphasis.
- Use 600 for headings and important information.
- Avoid excessive bold typography.
- Maintain consistent font sizes across equivalent components.
- Avoid using more than four primary text sizes within a single content section.
- Use tabular numerals for financial values, statistics and counts.

#### Line heights

| Text type | Line height |
|---|---:|
| Headings | 1.25 |
| Body text | 1.5 |
| Compact labels | 1.4 |
| Tables | 1.5 |
| Long descriptions | 1.65 |

---

### 4. Spacing System

Use an 8px-based spacing system with 4px as the smallest spacing unit.

#### Standard spacing scale

| Token | Value | Usage |
|---|---:|---|
| space-1 | 4px | Tight inline spacing |
| space-2 | 8px | Icon and text gaps |
| space-3 | 12px | Compact element spacing |
| space-4 | 16px | Standard element spacing |
| space-5 | 20px | Content grouping |
| space-6 | 24px | Card internal spacing |
| space-8 | 32px | Section spacing |
| space-10 | 40px | Major content separation |
| space-12 | 48px | Large section spacing |
| space-16 | 64px | Page-level separation |

#### Spacing rules

- Prefer multiples of 4px.
- Use 16px as the default gap between related form elements.
- Use 24px between independent content groups.
- Use 32px between major sections.
- Avoid arbitrary spacing values.
- Maintain consistent vertical rhythm throughout each page.

---

### 5. Application Layout

#### Desktop application structure

Use a collapsible left sidebar with a persistent top navigation header.

Recommended dimensions:

| Element | Dimension |
|---|---:|
| Expanded sidebar | 256px |
| Collapsed sidebar | 72px |
| Header height | 64px |
| Main content padding | 32px |
| Content maximum width | 1440px |
| Minimum page gutter | 24px |

#### Main content structure

```text
+------------------------------------------------------+
| Sidebar | Header                                     |
|         +--------------------------------------------+
|         |                                            |
|         | Page Title                                 |
|         | Description / Breadcrumbs                  |
|         |                                            |
|         | Main Content                               |
|         |                                            |
|         | Cards / Tables / Forms                     |
|         |                                            |
|         +--------------------------------------------+
+------------------------------------------------------+
```

#### Sidebar

- Expanded width: 256px.
- Collapsed width: 72px.
- Navigation item height: 40–44px.
- Navigation item horizontal padding: 12px.
- Icon size: 18–20px.
- Gap between icon and label: 12px.
- Group spacing: 20–24px.
- Sidebar internal padding: 12–16px.

#### Header

- Height: 64px.
- Horizontal padding: 24px.
- Standard icon size: 20px.
- Maintain consistent vertical alignment.
- Keep header content vertically centered.

---

### 6. Page Layout and Content Rhythm

Every application page should follow a consistent structure.

Recommended page composition:

1. Breadcrumb navigation (when needed).
2. Page heading.
3. Short page description.
4. Primary actions.
5. Summary statistics (when relevant).
6. Main content.
7. Supporting information.

#### Page spacing

| Element relationship | Spacing |
|---|---:|
| Breadcrumb to title | 12px |
| Title to description | 4px |
| Page heading to content | 24–32px |
| Statistics to main content | 24px |
| Independent sections | 32px |
| Section heading to content | 16–20px |

Do not force every page to contain statistics cards or unnecessary sections.

---

### 7. Cards and Containers

| Property | Standard |
|---|---:|
| Card padding | 20–24px |
| Compact card padding | 16px |
| Card border radius | 12px |
| Large container radius | 16px |
| Small element radius | 6–8px |
| Card internal gap | 12–16px |

Rules:
- Keep equal-sized cards consistent.
- Align card headings and content.
- Avoid unnecessarily tall cards.
- Maintain consistent internal padding.
- Avoid nesting multiple cards without a clear structural reason.

---

### 8. Form Layout

Use consistent form dimensions.

| Element | Standard |
|---|---:|
| Input height | 40px |
| Large input height | 44px |
| Compact input height | 36px |
| Label to input gap | 8px |
| Form field spacing | 16–20px |
| Form section spacing | 24–32px |
| Textarea minimum height | 100px |
| Button height | 40px |
| Large button height | 44px |

Form rules:
- Labels should appear consistently above inputs.
- Align fields within the same row.
- Use equal widths for related fields.
- Avoid overcrowded forms.
- Keep form actions consistently aligned.
- On mobile, stack multi-column forms vertically.

---

### 9. Tables and Data Layout

| Property | Standard |
|---|---:|
| Table header height | 44px |
| Table row height | 52px |
| Compact row height | 44px |
| Cell horizontal padding | 12–16px |
| Cell vertical padding | 12px |
| Table text size | 13px |
| Pagination height | 48px |

Rules:
- Maintain consistent column alignment.
- Right-align financial and numerical values.
- Left-align names and descriptions.
- Avoid excessively wide columns.
- Use consistent row heights.
- Allow horizontal scrolling when necessary on smaller screens.

---

### 10. Grid System

Use responsive CSS Grid and Flexbox.

Recommended desktop layouts:

| Layout | Columns |
|---|---|
| Dashboard statistics | 4 |
| Main dashboard content | 2 |
| Three-item overview | 3 |
| Standard content | 1 |
| Form layout | 2 |

Grid gaps:

- Compact grids: 12px.
- Standard grids: 16px.
- Dashboard grids: 20–24px.
- Major content sections: 24–32px.

Use flexible grid columns rather than fixed widths wherever possible.

---

### 11. Responsive Breakpoints

Use these standard breakpoints:

| Device | Width |
|---|---:|
| Mobile small | 320–374px |
| Mobile | 375–639px |
| Tablet | 640–767px |
| Tablet landscape | 768–1023px |
| Desktop | 1024–1279px |
| Large desktop | 1280px+ |

#### Mobile rules

- Reduce page padding to 16px.
- Use 12–16px grid gaps.
- Stack multi-column layouts.
- Avoid horizontal overflow.
- Keep important actions accessible.
- Use appropriate touch targets of at least 44px.
- Adapt navigation for smaller screens.

#### Tablet rules

- Use 20–24px page padding.
- Reduce dashboard grid columns when necessary.
- Avoid cramped two-column forms.
- Adapt sidebar behavior to available width.

#### Desktop rules

- Use 24–32px page padding.
- Maintain consistent sidebar dimensions.
- Use multi-column dashboard layouts.
- Preserve readable content widths.

---

### 12. Visual Density and Pacing

SIPRA should feel spacious but not wasteful.

Apply these principles:

- Avoid excessive whitespace between related elements.
- Keep related information visually grouped.
- Separate unrelated sections clearly.
- Avoid placing too much information inside one card.
- Use consistent vertical spacing.
- Maintain predictable page structures.
- Avoid unnecessary decorative elements.
- Keep dashboard information scannable.
- Prioritize readability over information density.

For data-heavy screens such as attendance, student management and payment history, use compact layouts without sacrificing readability.

For dashboards and overview pages, use more generous spacing.

---

### 13. Border Radius and Dimensions

Use a consistent radius scale:

| Token | Value |
|---|---:|
| radius-sm | 4px |
| radius-md | 8px |
| radius-lg | 12px |
| radius-xl | 16px |
| radius-2xl | 20px |
| radius-full | 9999px |

Avoid mixing too many different corner radii within the same interface.

---

### 14. Icon Sizing

Use Lucide icons consistently.

| Usage | Size |
|---|---:|
| Small inline icon | 14px |
| Standard interface icon | 18px |
| Navigation icon | 20px |
| Large action icon | 24px |
| Empty state icon | 40–48px |

Use consistent stroke widths, preferably 1.75–2px.

---

### 15. Implementation Standards

1. Define reusable CSS variables or design tokens for all spacing and sizing values.
2. Avoid arbitrary pixel values scattered throughout components.
3. Reuse BoardUI's existing sizing conventions whenever applicable.
4. Maintain consistent typography across all workspaces.
5. Do not duplicate layout definitions between teacher and student workspaces.
6. Use shared layout components wherever practical.
7. Ensure Sinhala text does not overflow or become clipped.
8. Test layouts at mobile, tablet and desktop widths.
9. Use `min-width: 0` where necessary to prevent flex and grid overflow.
10. Prefer CSS Grid and Flexbox over absolute positioning for normal page layouts.

### 16. Final Design Quality Checklist

Before considering a screen complete:

- [ ] Typography follows the defined scale.
- [ ] Spacing follows the design tokens.
- [ ] Headings have consistent hierarchy.
- [ ] Content is properly aligned.
- [ ] Cards have consistent padding.
- [ ] Forms have consistent dimensions.
- [ ] Tables have readable row heights.
- [ ] No unnecessary whitespace.
- [ ] No overcrowded sections.
- [ ] Responsive layouts work correctly.
- [ ] Sinhala and English text render correctly.
- [ ] No unexpected horizontal overflow.
- [ ] BoardUI conventions are respected.

---

**Core rule:** Every SIPRA screen should feel like part of one unified product. Consistency in typography, dimensions, spacing and visual rhythm is more important than introducing unique layouts for individual pages.