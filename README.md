# Text Manipulation Tool

> A powerful, zero-dependency text utility with 83 operations in 10 groups. It runs entirely in your browser on any platform.
> No installation, no upload, no server. Works offline once downloaded.

Originally built by **Rashid Saleem** for internal data mining and text assessment work, and open-sourced so everyone can use and contribute. Redesigned, overhauled and now maintained by **[Ahmad](https://ahmad.science)**.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Tool-141414?style=flat-square)](https://ahmadscience.github.io/TextManipulationTool/)

---

![The tool with its list of operations on the left and a text editor on the right](tool.PNG)

---

## Table of Contents

- [Download & Open](#download--open)
- [Features](#features)
- [How to Use](#how-to-use)
- [The X and Y Fields](#the-x-and-y-fields)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Tutorial](#tutorial)
- [What Changed in the Overhaul](#what-changed-in-the-overhaul)
- [Credits](#credits)

---

## Download & Open

| | How |
|---|---|
| 🌐 **Use online (no download)** | [ahmadscience.github.io/TextManipulationTool](https://ahmadscience.github.io/TextManipulationTool/): open in any browser, nothing to install |
| 💾 **Download for offline use** | [`TextManipulationTool.html`](TextManipulationTool.html): save the file, open it locally, works with no internet |

Works on Windows, macOS, and Linux. No dependencies, no build step, no server.

---

## Features

83 operations grouped into 10 categories, all accessible from a collapsible sidebar with a live search filter.

### Edit lines
| Button | What it does |
|--------|-------------|
| Add text to start and end | Prepend **X** and append **Y** to every non-empty line |
| Replace X with Y | Replace every **X** with **Y**, case-sensitive (Ctrl/⌘-click evaluates **Y** as a JS expression) |
| Number the lines | Prefix each line with its line number (`1.`, `2.`, `3. …`) |
| Join lines into one | Collapse all lines into one string joined by **X** |
| Split into lines at X | Split each line into multiple lines at every **X** |
| Delete lines containing X | Delete every line that contains **X** |
| Keep lines containing X | Keep only lines that contain **X** |
| Repeat every line | Double every line (A → A, A) |
| Pad lines to a width | Left-pad every line to **X** chars wide using **Y** (default space) |

### Delete part of each line
| Button | What it does |
|--------|-------------|
| Delete first X characters | On each line, remove the first **X** characters |
| Delete up to first X | On each line, remove everything up to and including the first **X** |
| Delete from X to Y | On each line, remove the first **X**, the next **Y** and everything between them |
| Delete from last X to end | On each line, remove everything from the last **X** onwards |

### Sort and reorder
| Button | What it does |
|--------|-------------|
| Sort A to Z | Sort lines in dictionary order, with numbers by value (`item2` before `item10`) |
| Sort Z to A | The same order, reversed |
| Reverse line order | Reverse the order of all lines |
| Shuffle lines | Randomly shuffle line order (Fisher-Yates) |
| Write lines backwards | Reverse characters within each line (`hello` → `olleh`) |

### Change case
| Button | What it does |
|--------|-------------|
| UPPERCASE | Convert all text to UPPER CASE |
| lowercase | Convert all text to lower case |
| Title Case | Capitalize the first letter of every word |
| Sentence case | Capitalize the first letter of each sentence |
| camelCase | Convert to camelCase |
| PascalCase | Convert to PascalCase |
| snake_case | Convert to snake_case |
| kebab-case | Convert to kebab-case |
| CONSTANT_CASE | Convert to CONSTANT_CASE |
| dot.case | Convert to dot.case |
| aLtErNaTiNg cAsE | Alternate case character by character: `hElLo` |
| Swap upper and lower | Swap uppercase ↔ lowercase each letter |
| Make a URL slug | Lowercase, remove accents, replace spaces/punctuation with `-` |

### Clean up
| Button | What it does |
|--------|-------------|
| Remove duplicate lines | Remove duplicate lines, keeping the first occurrence |
| Remove blank lines | Delete lines that are empty or hold only spaces |
| Trim spaces at both ends | Strip leading and trailing whitespace from each line |
| Remove extra spaces | Turn tabs and repeated spaces into one space, and trim each line |
| Remove HTML tags | Remove tags, scripts and styles, leaving plain text |
| Mix top and bottom lines | Deduplicate + remove blanks, then interleave lines |
| Remove accents (é to e) | Normalize and strip accent marks (é → e) |
| Remove punctuation | Strip all punctuation characters |
| Remove digits | Strip all digit characters |
| Keep only basic ASCII | Strip any character with codepoint > 127 |
| Remove repeated words | Remove duplicate words within each line |

### Encode and decode
| Button | What it does |
|--------|-------------|
| Encode for a URL | URL-encode the entire text (`encodeURIComponent`) |
| Decode a URL | URL-decode the entire text (`decodeURIComponent`) |
| Text to Base64 | Base64-encode the entire text |
| Base64 to text | Base64-decode the entire text |
| Escape HTML | Encode HTML special characters (`&` → `&amp;`, `<` → `&lt;`, etc.) |
| Unescape HTML | Decode HTML entities back to plain characters |
| ROT13 cipher | Apply the ROT13 cipher |
| Text to hex | Convert text to space-separated hex bytes |
| Hex to text | Parse hex bytes back to text |
| Text to binary | Convert text to space-separated 8-bit binary groups |
| Binary to text | Parse binary groups back to text |
| Text to \u codes | Escape every character as `\uXXXX` |
| \u codes to text | Convert `\uXXXX` sequences back to characters |
| Escape for JSON | Escape the string as a JSON string value |
| Unescape JSON | Unescape a JSON string value |
| Text to Morse code | Convert text to Morse code (dots and dashes) |
| Morse code to text | Convert Morse code back to text |

### Checksums
| Button | What it does |
|--------|-------------|
| MD5 checksum | Compute MD5 hash (pure JS, not secure) |
| SHA-1 checksum | Compute SHA-1 hash (Web Crypto, not secure) |
| SHA-256 checksum | Compute SHA-256 hash (Web Crypto) |
| SHA-512 checksum | Compute SHA-512 hash (Web Crypto) |

### Convert and extract data
| Button | What it does |
|--------|-------------|
| Format JSON | Pretty-print JSON (indent = **X**, default 2) |
| Compact JSON | Minify JSON to a single line |
| CSV to JSON | Parse CSV (commas, semicolons or tabs) and output a JSON array of objects |
| JSON to CSV | Convert a JSON array of objects to CSV, with a column for every key |
| JSON to Markdown table | Render a JSON array as a Markdown table |
| CSV to Markdown table | Render CSV as a Markdown table |
| Keep only column X | Keep column **X** of comma, semicolon, tab or space separated text (`1,3` keeps two columns) |
| Count repeated lines | List each different line with how often it appears, most frequent first |
| Extract email addresses | Find all email addresses, one per line |
| Extract web links | Find all `http`, `https` and `www.` addresses, one per line |
| Extract numbers | Find all numbers (integer and decimal), one per line |
| Decode a JWT token | Decode a JWT and pretty-print its header and payload (does not verify the signature) |

### Insert new text
| Button | What it does |
|--------|-------------|
| Placeholder text | Generate **X** paragraphs of Lorem Ipsum (default 3) |
| Random UUIDs | Generate **X** random UUID v4 values (default 1) |
| Random numbers | Generate **X** random integers from 0 to **Y** |
| Count from X to Y | Generate a sequence of numbers from **X** to **Y** |
| Unix timestamp | Insert the current Unix timestamp (seconds) |
| Date and time | Insert the current ISO 8601 datetime |

### Jump to a line
| Button | What it does |
|--------|-------------|
| Go to line X | Move the cursor to the line number in **X** |
| Select line X | Select the entire line at line number **X** |

---

## How to Use

**Option A, online:** Visit [ahmadscience.github.io/TextManipulationTool](https://ahmadscience.github.io/TextManipulationTool/) in any browser. No install, no download.

**Option B, offline:** Download `TextManipulationTool.html`, save it anywhere, and open it in your browser. Works with no internet connection.

Either way:
1. Paste your text into the large editing area on the right
2. Set **X** and **Y** in the footer bar as needed
3. Click a button in the sidebar. The result appears instantly

Hover over a button (or reach it with Tab) to see what it does, what X and Y mean for it, and a before-and-after example. On a phone, the explanation is printed on the button.

After each operation a short message says what changed. To change only part of the text, select it first.

The sidebar has a **search box** at the top. Type to search across all 83 operations.

---

## The X and Y Fields

Almost every operation uses the **X** and **Y** input fields (in the footer bar) as parameters:

- **X**: the search string, delimiter, left boundary, or target line number
- **Y**: the replacement string, suffix, right boundary, or padding character

In both boxes `\n` means a line break and `\t` means a tab. Type `\\n` for the two characters themselves.

**Insert example:** X = `[`, Y = `]` → wraps every line so `hello` becomes `[hello]`

**Replace with Ctrl/⌘-click:** Set Y to a JavaScript expression. The variable `i` is the match index (zero-based). For example, Y = `` `[${i}] ` `` numbers each match sequentially.

---

## Keyboard Shortcuts

| Key | What it does |
|-----|-------------|
| `Ctrl/⌘` + `Z` | Undo |
| `Ctrl/⌘` + `Shift` + `Z` | Redo |
| `Ctrl/⌘` + `Y` | Redo (Windows alternative) |
| `Ctrl/⌘` + `F` | Open Find panel |
| `Ctrl/⌘` + `H` | Open Find & Replace panel |
| `Ctrl/⌘` + `S` | Download as text file |
| `Ctrl/⌘` + `Shift` + `C` | Copy all text to clipboard |
| `Escape` | Close Find panel |
| `Tab` (in editor) | Insert a real tab character. Press `Escape` first to move focus out instead |
| `Ctrl/⌘`-click **Sort A to Z** | Same as **Sort Z to A** |
| `Ctrl/⌘`-click **Replace X with Y** | Evaluate Y as a JS expression (dynamic replacement) |

---

## Tutorial

### The Basics

1. **Open** `TextManipulationTool.html` in your browser (or use the [live demo](https://ahmadscience.github.io/TextManipulationTool/))
2. **Paste** your text into the large editing area on the right
3. **Set X and Y** in the footer bar. These are the parameters used by most operations
4. **Click a button** in the sidebar. The result appears instantly
5. **Undo** anything with `Ctrl/⌘+Z`. The tool keeps 100 history states, and typing is grouped by pauses

To change only part of the text, select it before clicking. After each operation a short message says what changed, such as "Removed 2 lines, 5 left".

The live status bar shows **lines**, **characters**, **words**, and **selection size** as you type.

---

### Example 1: Clean up a messy list

You have a list copied from a website with extra spaces, blank lines, and duplicates:

```
  Apple  
  Banana

  Apple
    Cherry  
```

Steps:
1. Paste the text into the editor
2. Click **Trim spaces at both ends** → removes leading/trailing spaces from every line
3. Click **Remove blank lines** → deletes the empty lines
4. Click **Remove duplicate lines** → removes the duplicate "Apple"

Result: `Apple`, `Banana`, `Cherry`, one per line, clean.

---

### Example 2: Add a prefix and suffix to every line

You have a list of names and want to wrap each in SQL single quotes: `'Alice'`, `'Bob'`, `'Carol'`

1. Paste: `Alice`, `Bob`, `Carol` (one per line)
2. Set **X** = `'` and **Y** = `'`
3. Click **Add text to start and end**

---

### Example 3: Replace text across a block

You copied a config file and need to change every `localhost` to `production.server.com`:

1. Paste the config text
2. Set **X** = `localhost`, **Y** = `production.server.com`
3. Click **Replace X with Y**

---

### Example 4: Number a list

You have 10 lines and want them numbered `1.`, `2.`, `3. …`:

1. Paste the lines
2. Click **Number the lines**

To remove the numbers later: set **X** = `. ` and click **Delete up to first X**.

---

### Example 5: Extract data between two delimiters

You have lines like `name: "Alice" age: 25` and want just the names:

1. Set **X** = `"` and **Y** = `"`
2. Click **Delete up to first X** to remove everything up to and including the first quote
3. Click **Delete from last X to end** to remove everything from the last quote onwards

---

### Example 6: Convert a comma-separated string to lines

Input: `apple, banana, cherry, date`

1. Set **X** = `, `
2. Click **Split into lines at X**. Each item becomes its own line

---

### Example 7: Encode text for use in a URL

1. Paste your text (e.g., `hello world & more`)
2. Click **Encode for a URL** → `hello%20world%20%26%20more`
3. Click **Decode a URL** to restore the original

---

### Example 8: Get the checksum of a string

1. Paste the string
2. Click **SHA-256 checksum** (or MD5, SHA-1, SHA-512)
3. The hex digest replaces the text instantly

These are fast checksums. Do not use them to store passwords.

---

### Example 9: Convert CSV to JSON

1. Paste your CSV (first row = headers)
2. Click **CSV to JSON**
3. Get a JSON array of objects

---

### Example 10: Generate UUIDs

1. Set **X** = `10` (or any number)
2. Click **Random UUIDs**. It generates 10 random UUID v4 values, one per line

---

### Example 11: Sort and deduplicate a word list

1. Paste your words (one per line)
2. Click **Remove duplicate lines** → remove duplicates
3. Click **Sort A to Z** → sort A → Z
4. Or click **Sort Z to A** for the opposite order

---

### Dynamic Replace (Advanced)

Hold `Ctrl` (Windows/Linux) or `⌘` (Mac) and click **Replace X with Y**. The **Y** field is evaluated as a JavaScript expression. The variable `i` is the zero-based match index.

**Example:** Set X = `item`, Y = `` `item_${i+1}` ``, then Ctrl/⌘-click Replace to number each match: `item_1`, `item_2`, `item_3` …

---

## What Changed in the Overhaul

The original Windows-only files used IE-only APIs and a flat horizontal toolbar. The tool has been completely modernised into a single cross-platform file:

| Old (original) | New |
|----------------|-----|
| Three separate files (HTA, Windows HTML, Mac HTML) | **One universal file** for all platforms |
| Flat horizontal toolbar (15 then 29 buttons) | **Collapsible sidebar** with live filter search |
| 15 → 29 operations | **83 operations** across 10 categories |
| No undo/redo | **Undo/Redo** (100 history states, Ctrl+Z/Shift+Z) |
| No dark mode | **Dark mode** that follows the system setting and remembers your choice |
| Text lost on reload | **Text survives a reload** and is deleted when the tab closes |
| No find/replace panel | **Find & Replace panel** (Ctrl+F/H) with regex + case options |
| No file open/save | **Drag-drop open**, file picker, **Download** button |
| No copy-all button | **Copy all** to clipboard |
| No hash functions | **MD5 + SHA-1/256/512** hash operations |
| No data tools | **CSV/JSON conversion**, table generators, JWT decode |
| No generators | **Lorem ipsum, UUID v4, random numbers**, sequences |
| No case variants | **13 case transforms** incl. camelCase, snake, kebab, slugify |
| No encode variants | **Hex, binary, Unicode escape, JSON escape, Morse** encode/decode |
| `document.selection.createRange()` | `setSelectionRange()` (standard) |
| `event.srcElement` | `e.target` (standard) |
| Global `event` object | Event parameter `e` passed explicitly |
| String-based event assignments | `addEventListener` |
| `escape()` / `unescape()` (deprecated) | `encodeURIComponent` / `decodeURIComponent` |
| `Array.prototype.unique` mutation | `Object.create(null)` filter, no prototype pollution |
| `document.write()` button generation | Static HTML with `data-action` attributes |
| Hard-coded `HEIGHT:600` | CSS Grid layout, fills viewport |
| `fixedsys` / `microsoft sans serif` | Cross-platform system font stack |
| No status bar | Lines · chars · words · selection count |
| X/Y in separate row | **X/Y moved to footer**, more editor space |

---

## Credits

| Role | Who |
|---|---|
| Original author | Rashid Saleem |
| Redesign and overhaul, current owner and maintainer | [Ahmad](https://ahmad.science) ([GitHub](https://github.com/ahmadscience)) · [Hire me or contact](https://www.linkedin.com/in/ahmadscience/) |

The original tool was designed and built by Rashid Saleem for internal data mining and text assessment tasks. Rashid's creativity and engineering made this tool what it is. It was open-sourced by agreement so the wider community can use and extend it.

---

## License

[MIT](LICENSE)

---

## Contributing

Bug reports, feature requests, and pull requests are welcome. Open an issue or submit a PR.

To run the tests (Node 22 or later):

```
npm install
npx playwright install chromium
npm test
```

The tests run every example in `index.html` through the real tool, so if you change an operation, update its example too.
