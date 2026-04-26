# Changelog

## Unreleased

### Added
- Added more unit options for ingredients, including cups, tablespoons, teaspoons, pints, and gallons
- Added support for count-based ingredients with labels like “banana”, “slice”, or “egg”
- Added the ability to choose recipe ingredient units (only matching the ingredient type)
- Added a “Check” button to recipes to see if enough ingredients are available to cook
- Added pop-up confirmation dialogs for deleting items and changing unit types
- Added clearer placeholder text for recipe ingredient selection and units

### Changed
- Changed ingredient units from a text box to a dropdown menu with grouped unit types
- Converted ingredient quantities to base units internally while still showing user-entered values
- Updated how recipes store ingredient quantities so units display correctly
- Improved cooking logic so it checks **all** ingredients before cooking
- Updated recipe editing so ingredient selections, quantities, and units reload correctly
- Replaced browser alerts with built-in Electron dialogs for better user experience

### Fixed
- Fixed recipes showing incorrect or “undefined” units
- Fixed unit dropdown not resetting when canceling or editing recipes
- Fixed recipe edit form not selecting the correct ingredient
- Fixed pantry quantities not updating correctly after cooking a recipe