# Design System Strategy: The Monastic Archive

## 1. Overview & Creative North Star
**Creative North Star: The Digital Sanctuary**

This design system rejects the frantic, "attention-economy" aesthetic of traditional financial tools. Instead, it adopts the persona of a high-end, private archival system. It is designed to move beyond the "SaaS-template" look by utilizing **intentional asymmetry, extreme tonal layering, and editorial typographic hierarchies.** 

The goal is "Digital Calm." By removing the visual noise of borders and drop shadows, we allow the data—the user's subscriptions and privacy—to breathe. We treat the interface like a piece of premium stationery: tactile, spacious, and authoritative.

---

## 2. Colors & Surface Philosophy

The palette is rooted in a "Sophisticated Grayscale" foundation, using the soft amber accent (`#FFBF00`) not as a primary brand color, but as a functional "alert" or "focus" mechanism.

### The "No-Line" Rule
Traditional 1px borders are prohibited for sectioning. They create visual clutter. Instead, boundaries must be defined through:
*   **Background Shifts:** Transitioning from `surface` to `surface-container-low`.
*   **Whitespace:** Using generous padding as a structural divider.

### Surface Hierarchy & Nesting
Treat the UI as a series of stacked, physical layers. 
*   **Base:** `surface` (#f9f9f9).
*   **Secondary Sections:** `surface-container-low` (#f3f3f3) for grouping content.
*   **Primary Elements (Cards):** `surface-container-lowest` (#ffffff) to create a subtle "lift" against the gray background.
*   **Active/Modal Layers:** `surface-container-highest` (#e2e2e2) for high-impact interactions.

### Signature Textures & Glassmorphism
To avoid a "flat" or "cheap" feel, floating elements (like bottom navigation bars or sticky headers) must utilize Glassmorphism:
*   **Value:** `surface` at 80% opacity with a `backdrop-filter: blur(20px)`.
*   **CTA Soul:** For primary buttons, use a subtle vertical gradient from `primary` (#000000) to `primary-container` (#3c3b3b) to add depth that a flat hex code cannot achieve.

---

## 3. Typography: Editorial Authority

We use a high-contrast pairing of **Manrope** for expressive displays and **Inter** for functional clarity.

*   **Display & Headlines (Manrope):** These are our "Editorial" voices. Use `display-lg` with tight tracking (-2%) and bold weights to ground the page. These should feel like headers in a premium lifestyle magazine.
*   **Body & Labels (Inter):** Inter handles the "Data." Use `body-md` for standard text and `label-md` for metadata. 
*   **The Power of Bold:** Key financial data (e.g., "$14.99/mo") should always be 2-3 weight steps heavier than its surrounding label to ensure instant scannability.

---

## 4. Elevation & Depth: Tonal Layering

We explicitly avoid traditional drop shadows to maintain a "clean" and "modern" footprint.

*   **The Layering Principle:** Depth is achieved by "stacking." A `surface-container-lowest` card sitting on a `surface-container-low` background creates a soft, natural lift without a single shadow pixel.
*   **Ambient Shadows (The Exception):** If a floating element (like a FAB) requires a shadow for accessibility, it must be an "Ambient Shadow": `box-shadow: 0 20px 40px rgba(0,0,0, 0.04)`.
*   **The Ghost Border Fallback:** For input fields or containers where a boundary is legally or functionally required, use a "Ghost Border": `outline-variant` (#c6c6c6) at **15% opacity**. Never use 100% opaque borders.

---

## 5. Components

### Cards & Lists (Subscription Items)
*   **Rule:** Forbid divider lines. 
*   **Layout:** Use a `surface-container-low` wrapper with `xl` (0.75rem) roundedness. Inside, subscription items are separated by 24px of vertical whitespace. 
*   **Amber Accent:** Use `tertiary` (#4e3800) for "Upcoming Bill" indicators or "Warning" states to draw the eye without breaking the grayscale serenity.

### Buttons
*   **Primary:** Solid `primary` (#000000) with `on_primary` text. `md` (0.375rem) roundedness.
*   **Secondary:** `surface-container-high` (#e8e8e8) with `on_surface` text. No border.
*   **Tertiary (Text-only):** No background. Use `label-md` bold in `primary` with 2px underline at 20% opacity.

### Inputs (Privacy Fields)
*   **Style:** Minimalist. A bottom border of `outline-variant` (#c6c6c6) at 40% opacity that becomes `primary` (#000000) at 100% opacity on focus. 
*   **Typography:** The input text should use `title-md` for a premium, high-readability feel.

### Subscription Status Chips
*   **Active:** `surface-container-highest` with `on_surface` text.
*   **Paused:** `surface-container-low` with `on_surface_variant`.
*   **Upcoming (Amber):** Background `tertiary_fixed_dim` (#5c4300) with text `on_tertiary` (#ffdfa0).

---

## 6. Do's and Don'ts

### Do:
*   **Do** use asymmetrical layouts. Let the page title "hang" further to the left than the content list to create an editorial feel.
*   **Do** use "Amber" (#FFBF00) sparingly. It is a surgical tool, not a decorative one. Use it only for things that require immediate action.
*   **Do** embrace the `xl` (0.75rem) roundedness for large containers to soften the "Brutalist" grayscale palette.

### Don't:
*   **Don't** use "Card Shadows." If an element needs to stand out, change its background color to `surface-container-lowest` (#ffffff).
*   **Don't** use pure red for errors unless absolutely critical. Prefer `error` (#ba1a1a) in a small, sophisticated icon next to the data point.
*   **Don't** crowd the screen. If a screen feels "busy," increase the vertical spacing between sections by 2x. Privacy and calm require space.