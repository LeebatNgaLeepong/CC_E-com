# Side Menu Login Button and the Search Overlay Overflow (Spec)

Two changes from the latest phone screenshot and your request:

1. **The search overlay runs off the right edge of the phone.** The Close control isn't visible.
2. **Add a login entry to the side menu.**

Like `HERO_WHEEL.md`, this describes **what to build and how it should behave**, not the code.

Builds on `MOBILE_MENU_SUPPORT.md` and `DARK_MODE_AND_MENU.md` (the left drawer), `AUTH_PORTAL_SETUP.md` (sign in) and `THEME_FIXES.md` (Round 2, section 11, the search overlay).

---

# Part 1: Search overlay overflow

## 1. What the screenshot shows

On a phone in dark mode, the search bar starts about 37 px from the left edge but **continues past the right edge** of the screen. The "Search" button is cut off by the edge, and the **Close control is not visible at all**. That makes the overlay a dead end: with the keyboard open, a visitor has no way to dismiss it except the browser's back button.

## 2. Why it happens (check in this order)

1. **The input won't shrink.** A text field has a built-in minimum width. Inside a row of items, it refuses to get narrower than that, so the row grows wider than the screen. The input needs `min-width: 0` so it can shrink. This is the most common cause.
2. **The buttons are too wide for a phone.** On small screens, "Search" and "Close" with text labels take about 200 px between them, leaving the input almost no room.
3. **The bar is wider than the screen.** For example its width uses the full viewport width plus side margins, or it has a fixed width, or its padding is added on top of 100% without `box-sizing: border-box`.
4. **The overlay is offset.** It is positioned with a left offset but a full width.

### Find it in a minute
Open the page in the phone emulator with the overlay open. In the browser console run:

```js
[...document.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1)
```

The elements it lists are the ones sticking out. The first one that is the search bar (or a child of it) is your culprit. Also check whether `document.documentElement.scrollWidth > innerWidth` (a sideways scrollbar exists).

## 3. Required behavior

**The bar**
- Width is the screen width minus **16 px margins on each side** (more in landscape or on devices with a notch, using the safe-area insets), with a maximum of about **640 px**, centered
- It never causes sideways scrolling, at any width from 320 px up

**The row inside the bar**
- The search field takes **all the remaining space** and can shrink to nothing without pushing anything out. It never forces the bar wider
- The controls beside it are fixed in size and **never shrink**

**Small phones (under about 400 px wide)**

| Control | Behavior |
|---|---|
| Search | **Icon-only** 44 px round button (magnifier), with an `aria-label`. The extra magnifier icon at the left of the field is removed, since the button already has one |
| Close | **Icon-only** 44 px round button (X) with an `aria-label`, always visible at the right end |

**Larger screens**
- Search shows its text label as the primary action, and Close can show its text label, as in `THEME_FIXES.md` Round 2

**Always**
- **Close is always visible and reachable.** It sits inside the bar, never beyond it
- The field has the search keyboard key (`enterkeyhint="search"`, `type="search"`) so Enter submits on a phone keyboard
- The field is focused when the overlay opens
- Escape closes it
- Focus stays inside the overlay while it is open, and returns to the Search control in the header when it closes
- Page scroll is locked while it is open
- It sits at the top of the layer scale (**60**, as set in `HERO_WHEEL_FIXES.md` section 26)
- Colors follow the theme tokens (the glass bar, the field, the quiet Close, the one dark Search button)

## 4. Acceptance

- No sideways scroll and no clipped control at **320, 360, 390 and 430 px**, in portrait **and** landscape
- Close is visible and works at every width
- Typing a long query doesn't widen the bar
- With the on-screen keyboard open, both Search and Close are still reachable
- Works in light and dark mode, and with the keyboard only

---

# Part 2: Login entry in the side menu

## 5. What to add

An **account block** in the left drawer, between the navigation links and the Dark mode row. It has two states.

### Signed out
- A full-width **quiet pill** button: **Sign in** (with a person icon), linking to `/login`
- Under it, a small text link: **"New here? Create an account"**, linking to `/register`

### Signed in
- A small line showing who is signed in: the **name** if there is one, otherwise the **email**, truncated with an ellipsis if long
- A full-width quiet pill button to the visitor's dashboard, labeled by role:

| Role | Label | Goes to |
|---|---|---|
| Customer | My account | `/account` |
| Seller | Seller dashboard | `/seller` |
| Admin | Admin dashboard | `/admin` |

- A text button: **Sign out**

The drawer's order from top to bottom is now: close button, navigation links, **account block**, Dark mode row, then (pinned to the bottom) the support line and the **Contact support** button.

## 6. Design rules

- **Contact support stays the only dark primary button** in the drawer. Sign in and My account are **quiet pills** (the soft background, about 5% ink), so there is still one primary action
- No glass inside the glass drawer (everything inside is solid)
- All controls at least 44 px tall, with visible focus rings, and readable in light and dark mode
- Use the theme tokens. Don't hard-code colors
- On short phones the drawer's content **scrolls inside the drawer** if it doesn't fit, with the Contact support button always reachable

## 7. Behavior and data

- The header already runs on the server. It should read the current user and pass the menu **only what it needs** (role, name, email), never the whole session
- **Sign out** is a server action. After signing out, return the visitor to the home page, and the menu shows the signed-out state
- Tapping Sign in, Create an account, or a dashboard link **closes the drawer** (as the other links already do)
- Sign in goes to the normal login page, which already has the **Customer and Seller tabs**, so sellers can sign in from the same entry
- **Do not link to the admin sign-in page from anywhere in the menu.** It stays hidden. A signed-in admin sees the "Admin dashboard" link, because they are already authenticated

## 8. Accessibility

- The account block is labeled (for example a group labeled "Account")
- Sign in and the dashboard link are real links. Sign out is a real button
- The signed-in line is plain text, not announced as a live region
- Focus order follows the visual order: close, links, account block, Dark mode, Contact support

## 9. Acceptance

- Signed out: the drawer shows **Sign in** and **Create an account**, and both go to the right pages
- Signed in as each role (customer, seller, admin): the right name or email, the right dashboard label and the right destination
- Sign out works, and the menu returns to the signed-out state
- The drawer closes after tapping any of the new links
- Contact support is still the only dark button, and still pinned at the bottom
- On a short phone (about 667 px tall) nothing is cut off: the drawer scrolls
- No layout shift or overflow, in light and dark mode

---

# Both parts

## 10. Decisions to confirm

1. **Desktop.** The desktop header has no login or account link. Do you want a person icon in the header that goes to Sign in (or to the dashboard when signed in)? I recommend yes, so desktop visitors aren't left with only the URL.
2. **"Sell with us" link.** Add a small link under the account block for visitors who want to apply as a seller? (It would go to `/register?as=seller`.)
3. **Return to the same page after signing in.** Right now sign in lands on the role's dashboard. Returning the visitor to the page they came from needs a safe "next" parameter. Worth it?
4. **Admin sees "Admin dashboard" in the menu.** Fine, or should admins only reach it by typing the address?

---

## 11. Ready-to-paste prompt

> Make two changes as described in `MENU_LOGIN_AND_SEARCH_FIX.md`. (1) Fix the search overlay so it never overflows the screen: let the search field shrink with `min-width: 0`, make Search and Close icon-only 44 px buttons under about 400 px, keep Close always visible inside the bar, cap the bar at 640 px with 16 px side margins plus safe-area insets, and add the focus, Escape and scroll-lock behavior from the spec. (2) Add an account block to the left drawer between the navigation links and the Dark mode row: signed out shows a quiet **Sign in** pill linking to `/login` and a "Create an account" link to `/register`; signed in shows the name or email, a quiet pill to the right dashboard by role (`/account`, `/seller`, `/admin`) and a **Sign out** server action. Header passes only role, name and email to the menu. Keep Contact support as the only dark button, make the drawer content scroll on short screens, and do not link to the admin sign-in page. Use theme tokens. Do not change anything else.
