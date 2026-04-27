# Changelog

## Unreleased

### Added
- Added more unit options for ingredients, including cups, tablespoons, teaspoons, pints, and gallons
- Added support for count-based ingredients with labels like “banana”, “slice”, or “egg”
- Added the ability to choose recipe ingredient units (only matching the ingredient type)
- Added a “Check” button to recipes to see if enough ingredients are available to cook
- Added pop-up confirmation dialogs for deleting items and changing unit types
- Added clearer placeholder text for recipe ingredient selection and units
- Added tab-based navigation to separate Pantry and Recipe management views
- Added live search for pantry ingredients in the Pantry list
- Added live search for recipes, including matching against ingredient names
- Added a searchable ingredient selector when adding ingredients to a recipe
- Added a right-side animated overlay panel for adding and editing pantry ingredients
- Added click-outside and ESC key support to close the pantry form overlay
- Added expandable recipe cards that reveal details only when selected

- Introduced **Basil branding** across the application, including a custom logo and unified color palette.
- Added the **Inter font** to improve readability and establish a warm, modern visual tone.
- Added a **splash screen** that appears on application startup.
- Added an **animated header background texture** using subtle, long-duration motion.
- Added **custom logo rendering** in the header with scalable sizing.
- Added **tagline support** to reinforce application identity and purpose.
- Added **windowed splash screen lifecycle handling** integrated into the Electron main process.
- Added **minimum window size constraints** for improved desktop usability.

- Added History tab UI with right-side placement
- Added History panel to display logged events
- Added Persistent history storage in app data
- Added Automatic logging for:
    - Ingredient additions, edits, and deletions
    - Recipe additions, edits, and deletions
- Added Timestamp tracking for all history entries
- Added History rendering system in the UI
- Added Scrollable history list for large datasets
- Added Centered duplicate warning message overlay

### Changed
- Changed ingredient units from a text box to a dropdown menu with grouped unit types
- Converted ingredient quantities to base units internally while still showing user-entered values
- Updated how recipes store ingredient quantities so units display correctly
- Improved cooking logic so it checks **all** ingredients before cooking
- Updated recipe editing so ingredient selections, quantities, and units reload correctly
- Replaced browser alerts with built-in Electron dialogs for better user experience
- Reworked the Pantry add/edit flow so the form appears as a right-side overlay instead of replacing the list
- Updated the Pantry UI layout so the ingredient list remains visible but dimmed while editing
- Standardized visual styling so the pantry overlay panel matches the pantry list panel
- Changed recipe cards to show only the recipe name by default, reducing visual clutter
- Updated card interaction logic so action buttons appear only when a card is selected

- Renamed the application from **Pantry App** to **Basil**.
- Replaced the text-based header title with a **custom logo image**.
- Updated the header background to a **basil-themed gradient** with subtle texture and motion.
- Refined overall UI typography, spacing, and hierarchy to feel more warm, calm, and home-oriented.
- Adjusted button sizing and visual density to better suit everyday use.
- Updated splash screen timing to coordinate cleanly with main window readiness.
- Improved card hover and active states with subtle elevation and smooth motion.
- Tightened recipe list spacing for better scanability and reduced visual clutter.
- Updated application accent colors for consistency with the Basil design system.
- Improved visual consistency across panels, cards, overlays, and dialogs.

- App state now updated to include history array
- Render pipeline updated to include history rendering
- Data loading logic updated to support older saves without history
- Ingredient edit logic updated to track previous values for logging
- UI layout adjusted to accommodate History tab positioning
- Styling updated for history entry formatting and readability
- Ingredient lists now sort alphabetically automatically
- Recipe lists now sort alphabetically automatically
- Recipe ingredient lists now sort alphabetically automatically
- Duplicate ingredient entries are now prevented (case-insensitive)
- Duplicate ingredient validation added to recipe inputs as a safeguard

### Fixed
- Fixed recipes showing incorrect or “undefined” units
- Fixed unit dropdown not resetting when canceling or editing recipes
- Fixed recipe edit form not selecting the correct ingredient
- Fixed pantry quantities not updating correctly after cooking a recipe
- Fixed form layout issues that caused the add/edit panel to appear in incorrect positions
- Fixed flash of the Pantry form appearing briefly on app load
- Fixed card action buttons remaining visible after clicking elsewhere
- Fixed inconsistent form state when canceling or switching tabs

- Fixed duplicate window creation logic in the Electron main process.
- Fixed inconsistencies in application lifecycle handling on startup.
- Fixed splash screen flicker and race conditions during app initialization.
- Fixed layout alignment issues caused by multiple window creation paths.
- Fixed vertical alignment issues in recipe ingredient action rows.
- Fixed focus and hover inconsistencies in interactive elements.
- Fixed visual inconsistencies between light and dark UI regions.
