# Bunk Buddy — 75% Attendance Calculator

**Bunk Buddy** is a fast, mobile-friendly web app that helps students check their attendance percentage instantly and know exactly where they stand against the **75% attendance rule**.

## What It Does

- **Instant Attendance Calculator:** Enter *Total Classes Held* and *Classes Attended* to see your percentage update live as you type—no page reloads or extra clicks.
- **Safe Bunk & Recovery Math (75% Threshold):**
  - **At or above 75%:** Calculates the exact number of upcoming classes you can safely bunk while staying at or above 75% (e.g., `30 / 40` → `75%`, **0 classes** can be safely bunked; `36 / 40` → `90%`, **8 classes** can be safely bunked).
  - **Below 75%:** Calculates how many consecutive classes you must attend in a row to get back to 75% (e.g., `20 / 40` → `50%`, **40 classes in a row** to recover).
  - **Next-Class Preview:** Shows what happens to your percentage if you attend vs. bunk the very next class.
- **Strict Input Validation:** Rejects empty fields, negative numbers, zero total classes, decimal/non-numeric values, and `attended > total` with clear inline feedback.
- **Level-Up Extra — Multi-Subject Semester Tracker:**
  - Add multiple subjects with individual class counts.
  - Log classes in one tap with **`+1 Attended`** and **`+1 Missed`** buttons.
  - View an **Overall Semester Summary** (combined percentage, total attended/held, and number of subjects below 75%).
  - Automatically saves your subjects in `localStorage` (plus a **Load Sample Data** button for quick testing).

## How to Run It

Bunk Buddy uses zero external build tools or dependencies—just HTML, CSS, and vanilla JavaScript.

### Option 1: Open directly in a browser
1. Clone or download this repository.
2. Double-click `index.html` (or open it in Chrome, Edge, Firefox, or Safari).

### Option 2: Run with a local static server
If you prefer serving over `http://localhost`:

```bash
# Using Node.js
npx serve .

# Or using Python
python -m http.server 8080
```

Then open `http://localhost:8080` (or the port shown in your terminal).

### Running the Unit Tests
- **In any browser:** Open `tests/test-runner.html` directly to run all 11 math & validation test cases.
- **With Node.js:**
  ```bash
  node tests/calculator.test.js
  ```

## Sample Output

| Total Classes Held | Classes Attended | Percentage | Status | Output Message |
| :---: | :---: | :---: | :--- | :--- |
| `40` | `30` | `75%` | Right on 75% | You can safely bunk **0 classes**. |
| `40` | `20` | `50%` | Below 75% | Attend **40 classes** in a row to reach 75%. |
| `40` | `36` | `90%` | Safe Zone | You can safely bunk **8 classes**. |
| `21` | `16` | `76.19%` | No Bunk Buffer | You can safely bunk **0 classes**. |
| `30` | `31` | `—` | Invalid Input | Classes attended cannot be more than total classes held. |
| `40` | `-2` | `—` | Invalid Input | Class counts cannot be negative. |

> **Tip before submitting:** Once you deploy to GitHub Pages, Netlify, or Vercel, take a screenshot of the live site, save it as `screenshot.png` in the repo root, and embed it here with `![Bunk Buddy Screenshot](screenshot.png)`.

## Project Structure

```text
AscentLabs_BunkBuddy/
├── index.html              # Semantic page markup (calculator + subject tracker)
├── styles.css              # Responsive mobile-first styles & 75% progress bar
├── js/
│   ├── calculator.js       # Pure math & validation functions (no DOM access)
│   └── app.js              # DOM updates, event listeners, localStorage persistence
├── tests/
│   ├── calculator.test.js  # Shared unit tests (Node.js + browser compatible)
│   └── test-runner.html    # Zero-setup browser test runner
└── README.md               # Project documentation & sample outputs
```

## How the Math Works

To avoid floating-point rounding bugs right on the 75% (`3/4`) boundary, `calculateAttendance()` in `js/calculator.js` uses exact integer arithmetic:

- **Above or at 75%** (`4 * attended >= 3 * total`):
  `safeToBunk = Math.floor((4 * attended - 3 * total) / 3)`
- **Below 75%** (`4 * attended < 3 * total`):
  `mustAttend = 3 * total - 4 * attended`

## Deploying for Free

- **GitHub Pages:** Push to a public repository named `AscentLabs_BunkBuddy`, then go to **Settings → Pages → Deploy from a branch (`main` / `/root`)**.
- **Netlify / Vercel:** Connect the GitHub repository (no build command needed; publish directory is `.`).
