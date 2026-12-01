# TruthBeTold Design Guidelines

## Design Approach
**System-Based Approach**: Drawing from Material Design and government emergency portal patterns, optimized for rapid information consumption during crisis scenarios. Emphasis on clarity, transparency, and trust-building through systematic visual hierarchy.

## Core Design Principles
1. **Information Clarity First**: Remove visual noise; every element serves information delivery
2. **Trust Through Transparency**: Make verification process visible and understandable
3. **Speed of Comprehension**: Users should grasp verification status in <3 seconds
4. **Crisis-Appropriate Tone**: Professional, authoritative, reassuring without being alarmist

---

## Typography System

**Primary Font**: Inter (via Google Fonts CDN)
**Secondary Font**: Source Sans Pro for data displays

**Hierarchy**:
- Page Headlines: 3xl to 4xl, bold (700)
- Section Headers: 2xl, semibold (600)
- Trust Card Titles: xl, semibold (600)
- Body Text: base, regular (400)
- Metadata/Timestamps: sm, medium (500)
- Status Labels: xs to sm, bold (700), uppercase with letter-spacing

---

## Layout System

**Spacing Units**: Use Tailwind units of 2, 4, 6, 8, 12, and 16 consistently
- Component padding: p-4 to p-6
- Section spacing: py-12 to py-16
- Card gaps: gap-4 to gap-6
- Container max-width: max-w-7xl for dashboards, max-w-6xl for public portal

**Grid Patterns**:
- Dashboard: 12-column responsive grid
- Trust Cards: 1 column mobile, 2-3 columns tablet/desktop
- Verification Sources: 2-4 column grid for source citations

---

## Component Library

### Navigation
- **Top Bar**: Fixed position with platform logo, main navigation, real-time update indicator
- **Crisis Category Tabs**: Horizontal scrollable tabs (Disasters, Health, Social) with active state indicators
- Height: h-16 for top bar, h-12 for tabs

### Trust Cards (Core Component)
**Structure**:
- Card container with subtle border and shadow
- Verification status badge (prominent, top-right)
- Claim headline (xl, semibold)
- Credibility score visualization (progress bar or radial indicator)
- Source count indicator with icons
- Timestamp (relative time format)
- Expand/collapse for full verification details

**Card Dimensions**: min-h-48, responsive width, p-6 internal padding

### Verification Status System
**Visual Indicators** (implement as badge components):
- Verified: Checkmark icon + bold label
- Disputed: Alert triangle icon + label
- False: X icon + bold label
- Under Review: Clock icon + label
- Each with distinct background treatment and icon

### Credibility Score Display
**Dual Representation**:
1. Numerical score (0-100 scale, text-2xl)
2. Visual indicator (horizontal progress bar or semi-circular gauge)
- Include explanatory text below ("Based on X verified sources")

### Source Citation Grid
**Layout**:
- 2x2 or 3x3 grid of source cards
- Each source card: Logo/icon placeholder, source name, verification timestamp, link icon
- Compact design: p-3, rounded corners

### Real-Time Feed Component
**Streaming Layout**:
- Reverse chronological list
- New item indicator (subtle animation on entry)
- Item height: min-h-20 with claim preview
- Scrollable container with max-h-screen

### Dashboard Stats Panel
**4-Column Layout** (stacks to 2 cols on tablet, 1 on mobile):
- Total Claims Monitored
- Claims Verified Today
- Active Alerts
- Average Verification Time
- Each stat: Large number (text-4xl), small label, trend indicator (arrow icon)

### Admin Agent Activity Monitor
**Timeline Visualization**:
- Vertical timeline showing agent actions
- Agent type indicator (icon + label)
- Action description
- Status indicator
- Timestamp
- Gap-4 between timeline items

---

## Icons
**Library**: Heroicons (via CDN)
**Usage**:
- Verification status: Check, X, Alert Triangle, Clock
- Sources: Globe, Newspaper, Building (government), Users (social)
- Navigation: Home, Dashboard, Settings, Bell (notifications)
- Actions: Expand, Collapse, External Link, Filter
- Size variants: w-4 h-4 (small), w-5 h-5 (standard), w-6 h-6 (large)

---

## Interactive States

### Buttons
**Primary Action**: Rounded, medium padding (px-6 py-3), semibold text, with hover lift effect
**Secondary Action**: Outlined style, same padding
**Icon Buttons**: Square or circular, p-2 to p-3

### Cards
- Subtle hover state (slight shadow increase)
- Cursor pointer for clickable cards
- Active state for expanded cards (deeper shadow)

### Filters & Controls
- Dropdown menus with check indicators
- Toggle switches for real-time monitoring on/off
- Date range pickers with calendar icon

---

## Responsive Behavior

**Breakpoints**:
- Mobile (<640px): Single column, stacked cards, hamburger navigation
- Tablet (640-1024px): 2-column grids, condensed dashboard
- Desktop (>1024px): Full multi-column layout, expanded dashboard

**Priority Stacking** (mobile):
1. Verification status
2. Claim headline
3. Credibility score
4. Source count
5. Timestamp

---

## Images

**Hero Section** (Public Portal Homepage):
- Large hero image showing diverse people checking their phones during a calm moment, conveying trust and information access
- Dimensions: Full width, h-96 on desktop, h-64 on mobile
- Overlay: Semi-transparent treatment with centered headline and CTA
- CTA Button: Blurred background, white text, no hover/active modifications

**Trust Indicators**: Use icon-based visualizations rather than decorative images

**Source Logos**: Placeholder squares (w-12 h-12) for actual source logos in citation grid

---

## Accessibility Requirements

- High contrast ratios for all verification status indicators (minimum 4.5:1)
- Screen reader labels for all icons
- Keyboard navigation for all interactive elements
- Focus visible states with clear outline
- ARIA labels for Trust Cards with verification status
- Semantic HTML structure (main, article, section)
- Skip to content link

---

## Animation Guidelines

**Use Sparingly**:
- New claim entry: Subtle fade-in (300ms)
- Status change: Gentle pulse on status badge (500ms)
- Page transitions: None (prioritize speed)
- Loading states: Spinner or skeleton screens only

**Avoid**: Auto-playing sliders, distracting scroll effects, complex animations that slow comprehension

---

## Special Considerations

**Crisis Mode Optimization**:
- Reduce cognitive load with clear visual hierarchy
- Make verification status instantly recognizable from distance
- Ensure readability in high-stress scenarios
- Maintain performance with real-time updates (optimize re-renders)

**Trust Building Elements**:
- Transparent methodology section (how verification works)
- Source diversity visualization
- Verification timestamp prominence
- Clear "Under Review" states to manage expectations