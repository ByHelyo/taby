<h1 align="center">Taby</h1>

<div align="center">

![Google Chrome](https://img.shields.io/badge/Google%20Chrome-4285F4?style=for-the-badge&logo=GoogleChrome&logoColor=white)
![Firefox](https://img.shields.io/badge/Firefox-FF7139?style=for-the-badge&logo=Firefox-Browser&logoColor=white)
![Edge](https://img.shields.io/badge/Edge-0078D7?style=for-the-badge&logo=Microsoft-edge&logoColor=white)

</div>

<div align=center>
  <img width="600" alt="Taby" src="https://github.com/ByHelyo/taby/assets/70762494/d3836640-7db0-4961-97ac-3e3a89c0ac42" />
</div>

<h2>About</h2>

`Taby` is a navigation extension designed to optimize your browsing experience. Taby provides quick access to all your open tabs, bookmarks, and browsing history through an easy-to-use, mouse-free command palette.

<h3>Functionalities</h3>

- Display all opened tabs, bookmarks and history in current window via a convenient command palette or popup.
- Enable `Recent tabs` in Settings to show recently viewed open tabs in the current window, most recent first, above Most visited and All open tabs. Choose 1–5 entries with `Tabs to show` (default: 5). Each entry shows its index from All open tabs. Selecting a recent tab switches to that existing tab. Closed tabs leave the list, and navigating within a tab updates its title and URL. This section has no opening counts and uses browser-session activity rather than saved page history. Recent tabs are disabled by default and can be enabled independently of Most visited pages.
- See up to five most visited web pages across all normal browser windows, highest opening count first, with the latest opening breaking ties. Most visited entries have no tab index and open their saved URL when selected. Opening a page in a new tab or navigating to it increases its count, including in background tabs. Switching tabs or focusing a window does not. Saved pages and counts persist across browser restarts, independently of open tabs. Browser history supplies the initial pages when there are no saved entries yet. Private browsing pages are not saved.
- Most visited pages are disabled by default. In Settings, turn on `Most visited pages` to enable tracking and show this section and its opening counts. Turning it off stops tracking and hides the section, counts, and section labels. Existing saved preferences are preserved. Use `Reset visits` to clear the saved pages and counts for all windows. Right-clicking an entry and choosing `Delete` removes its saved page and count from Taby.
- Navigation with filtering options
  - Search by title, URL, or index
  - Powered by a fuzzy search filtering
  - Navigate between tabs using arrow keys
  - Switch to a tab with 'Enter' or a simple click
- Move the position of the command palette
- Shortcut for duplicate tab.
- Choose from 5 different themes
- Adjust the command palette size
- Show or hide URLs next to titles using `Show URLs` in Settings.
- Reverse scrolling

### Supports:

![Google Chrome](https://img.shields.io/badge/Google%20Chrome-4285F4?style=for-the-badge&logo=GoogleChrome&logoColor=white)
![Firefox](https://img.shields.io/badge/Firefox-FF7139?style=for-the-badge&logo=Firefox-Browser&logoColor=white)
![Edge](https://img.shields.io/badge/Edge-0078D7?style=for-the-badge&logo=Microsoft-edge&logoColor=white)

#### Links

- https://chromewebstore.google.com/detail/taby/phfppmfanjkdnnbjipmgjbfeijhfeobi
- https://addons.mozilla.org/en-US/firefox/addon/byhelyo-taby/
- https://microsoftedge.microsoft.com/addons/detail/taby/flbcigpnfefmlnppmbpdcpjfhleidgmg

<h2>Getting Started</h2>

<h3>Usage</h3>

- `Alt+Q` to open/close the popup.
- `Alt+W` to open/close the command palette.
- `Escape` to close the menu.
- `Enter` to switch to the selected tab.
- `Delete` to close the selected open tab.
- Right-click a most visited page and choose `Delete` to remove its saved entry and count. Opening it again starts at 1. Previously saved zero-count entries are removed automatically.
- `↑` `↓` arrows to navigate and select tabs above and below the currently selected tab.
- Optional shortcut to duplicate current tab.

<h2>Build</h2>

Requirements:

- pnpm 8
- Node 20

Once you've met the requirements and cloned the project, download the dependencies with `pnpm install`.

<h3>Build for Chrome</h3>

```bash
 pnpm run build:chrome
```

<h3>Build for Firefox</h3>

```bash
 pnpm run build:firefox
```
