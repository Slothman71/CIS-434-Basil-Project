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

### Fixed
- Fixed recipes showing incorrect or “undefined” units
- Fixed unit dropdown not resetting when canceling or editing recipes
- Fixed recipe edit form not selecting the correct ingredient
- Fixed pantry quantities not updating correctly after cooking a recipe
- Fixed form layout issues that caused the add/edit panel to appear in incorrect positions
- Fixed flash of the Pantry form appearing briefly on app load
- Fixed card action buttons remaining visible after clicking elsewhere
- Fixed inconsistent form state when canceling or switching tabs