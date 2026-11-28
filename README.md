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
- See up to five recently visited open tabs above the full tab list, most recent first. Each shows how many times it has been selected during the current browser session. Counts are retained when a tab leaves the recent list and reset when the browser session ends. This list supports the same keyboard controls as the full list.
- Recent tabs are enabled by default. In Settings, turn off `Recently visited tabs` to stop tracking visits and hide the recent section, visit counts, and section labels. Use `Reset recent visits` to clear the recent list and counts across all windows for the current session.
- Navigation with filtering options
  - Search by title, URL, or index
  - Powered by a fuzzy search filtering
  - Navigate between tabs using arrow keys
  - Switch to a tab with 'Enter' or a simple click
- Move the position of the command palette
- Shortcut for duplicate tab.
- Choose from 5 different themes
- Adjust the command palette size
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
- Right-click a recently visited tab and choose `Delete` to clear its session visit count.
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
