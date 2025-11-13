# Design Guidelines: Nexus Compliance Platform

## Design Approach
**System:** Material Design-inspired with enterprise refinement
**Rationale:** Data-intensive compliance platform requiring clear information hierarchy, robust data visualization, and professional credibility. Material Design provides proven patterns for tables, status indicators, and complex workflows while maintaining accessibility.

## Typography System

**Font Family:**
- Primary: 'Inter' (via Google Fonts) - excellent readability for data-dense interfaces
- Monospace: 'JetBrains Mono' - for CPF masks, API responses, audit logs

**Type Scale:**
- Display (Dashboard titles): text-3xl font-bold
- Headings (Section titles): text-xl font-semibold
- Subheadings (Card headers): text-base font-medium
- Body (Data labels, descriptions): text-sm
- Small (Timestamps, metadata): text-xs
- Data values (Metrics, scores): text-2xl font-bold

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, 12, 16
- Consistent padding: p-6 for cards, p-4 for compact components
- Section spacing: space-y-8 for main sections, space-y-4 for related groups
- Grid gaps: gap-6 for card grids, gap-4 for form fields

**Container Widths:**
- Dashboard: max-w-7xl mx-auto
- Data tables: w-full with horizontal scroll
- Forms: max-w-2xl
- Modals: max-w-3xl

**Layout Structure:**
- Sidebar navigation (fixed left, w-64)
- Main content area (ml-64, min-h-screen)
- Top bar with tenant switcher and user menu (h-16, sticky)

## Component Library

### Navigation & Layout
**Sidebar:**
- Fixed position, full height
- Grouped navigation items with icons (Heroicons)
- Active state: filled background with subtle left border accent
- Collapsible section headers

**Top Bar:**
- Tenant dropdown (left) - shows current tenant with switch capability
- Breadcrumbs (center) - current page context
- User menu + notifications (right)

### Data Display

**Metric Cards (Dashboard):**
- Grid layout: grid-cols-1 md:grid-cols-2 lg:grid-cols-4
- Structure: Large number (text-3xl font-bold), label below (text-sm), trend indicator
- Border with subtle shadow (border rounded-lg shadow-sm)
- Padding: p-6

**Status Badges:**
- Approved: filled with success styling
- Rejected: filled with error styling
- Manual Review: filled with warning styling
- Pending: outlined neutral styling
- Size: text-xs font-medium px-3 py-1 rounded-full

**Data Tables:**
- Striped rows for readability (even:bg-gray-50)
- Sticky header (sticky top-0 z-10)
- Column headers: text-xs font-medium uppercase tracking-wider
- Row height: py-4 for comfortable scanning
- Interactive rows: hover state with cursor pointer
- Sorting indicators in headers

**Risk Score Visualization:**
- Circular progress indicator (0-100 scale)
- Segment-based: 0-30 (low risk), 31-70 (medium), 71-100 (high)
- Display: Large centered number with label beneath

**Process Timeline:**
- Vertical timeline with connecting line
- Each entry: date badge (left), card with process details (right)
- Latest entry highlighted

### Forms & Inputs

**CPF Input Field:**
- Automatic masking (000.000.000-00)
- Real-time validation with check/error icons
- Helper text below for format guidance
- Size: h-12 with border-2 focus state

**Search & Filters:**
- Combined search bar with filter dropdown
- Date range picker for historical queries
- Clear/reset button always visible when active

**Action Buttons:**
- Primary: filled, h-11, px-6, rounded-lg
- Secondary: outlined, same dimensions
- Icon buttons: w-10 h-10, rounded-lg
- Disabled state: reduced opacity + cursor-not-allowed

### Feedback & Alerts

**Toast Notifications:**
- Top-right positioning (fixed top-4 right-4)
- Auto-dismiss after 5s with progress bar
- Success/Error/Info variants

**Empty States:**
- Centered icon (w-16 h-16)
- Heading + description
- Primary CTA button
- Subtle border container

**Loading States:**
- Skeleton loaders for tables/cards
- Spinner for inline actions (w-5 h-5 animate-spin)
- Loading overlay for full-page operations

### Modals & Overlays

**Process Details Modal:**
- Full JSON payload viewer with syntax highlighting
- Tabbed interface: Summary | Raw Data | Audit Trail
- Fixed header with close button
- Scrollable content area (max-h-[80vh])

**Confirmation Dialogs:**
- Center-aligned, max-w-md
- Clear heading, description, dual action buttons
- Destructive actions highlighted in error styling

## Data Visualization Specifics

**Compliance Distribution Chart:**
- Donut chart showing approved/rejected/pending percentages
- Legend with counts and percentages
- Interactive hover states

**Cost Savings Metrics:**
- Stacked comparison: API cost vs. cached cost
- Percentage saved prominently displayed
- Month-over-month trend line

**Audit Log Table:**
- Fixed timestamp column (w-32)
- Action type with icon prefix
- User info with avatar
- IP address in monospace font
- Expandable row details

## Responsive Behavior

**Desktop (lg+):** Full multi-column layouts, expanded sidebar
**Tablet (md):** 2-column grids, collapsible sidebar
**Mobile:** Single column, bottom navigation bar, simplified tables with horizontal scroll

## Icons
**Library:** Heroicons (via CDN)
**Usage:**
- Navigation: 20px icons
- Action buttons: 16px icons
- Status indicators: 12px icons
- Empty states: 64px icons

## Accessibility
- Focus indicators: ring-2 ring-offset-2 for all interactive elements
- ARIA labels for icon-only buttons
- Semantic HTML for data tables (thead, tbody, th, td)
- Keyboard navigation support (Tab, Enter, Escape)
- Screen reader announcements for status changes

## Animation
**Minimal, purposeful animations only:**
- Sidebar collapse/expand: transition-all duration-200
- Modal entry: fade + scale-95 to scale-100
- Table row hover: transition-colors duration-150
- No scroll-triggered or decorative animations