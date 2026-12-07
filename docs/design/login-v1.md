# Login page design v1 (LOCKED) — "Sakhi Setu / सखी सेतु"

Locked on 7 Dec 2026 in Claude Design (canvas: https://claude.ai/artifact/BEug4mxE8Q5ZnGg8FevPQF,
artboards "Desktop — Login" and "Mobile — Login"). Uses every global rule and token from
[`landing-v1.md` §0](./landing-v1.md) — fonts, colours, 860px breakpoint, marigold highlight, no
gradients/italics/emoji/animation. The design's header is the global Navbar (not rebuilt in the page).

## Layout

- Desktop (≥860px): 2 equal columns under the Navbar.
  - **Left (cream):** column max 480px, right-aligned, padding 48/64/72/32. h1 with marigold highlight,
    lead, white form card (1px border-soft, radius 14, padding 32, gap 20), then a leaf lock-icon note.
  - **Right (indigo panel, full height):** column max 480px. Photo `hero-embroidery.jpg` 420px tall
    (radius 14, photo shadow) with the floating pickle card (same as the hero), then h2 (Baloo 28px
    white) and 3 perks with 28px marigold check circles (18px, `--color-on-indigo-muted`).
- Mobile (<860px): one column. Form first (padding 20px, inputs/button 52px), then the indigo panel
  as a band with only the title + perks (photo hidden).

## Form

- Inputs 56px, 1.5px border-strong, radius 8, 18px text; focus = indigo border + indigo-tint ring;
  error = alta border + 15px alta message under the field.
- Password: 44px eye button inside the input (show/hide, `aria-pressed`, translated `aria-label`).
- "Forgot password?" sits right-aligned directly under the password field (indigo 600, marigold underline).
- Submit: full width, indigo bg, white 700 19px, radius 8, arrow icon; hover = indigo-deep.
- Under a subtle divider: "New here? **Create a free account**" (marigold 2px underline).
- Form-level API error = existing `FormMessage`.

## Copy (hi / en)

| Key | hi | en |
|---|---|---|
| heading | वापसी पर **[स्वागत]** है | Welcome **[back]** |
| lead | अपने कोर्स, अपनी दुकान और खरीद अनुरोध देखने के लिए लॉगिन कीजिए। | Log in to see your courses, your shop and buyer requests. |
| submit | लॉगिन करें | Log in |
| signup | खाता नहीं है? मुफ़्त खाता बनाएं | New here? Create a free account |
| safe note | आपकी जानकारी सुरक्षित है। हम इसे किसी से साझा नहीं करते। | Your details are safe. We never share them with anyone. |
| side title | लॉगिन करके आप कर सकती हैं | Once you log in, you can |
| perks | जहाँ छोड़ा था, वहीं से कोर्स आगे देखें · अपनी दुकान में नया सामान जोड़ें · खरीदारों के नए अनुरोध देखें | Continue a course where you left off · Add new items to your shop · See new requests from buyers |

Full strings: `frontend/src/messages/{hi,en}/login.json`.

## Register (same layout, added 7 Dec 2026)

- Built in code from this spec (no separate canvas). Same `AuthSplit` shell; form column max 540px.
- Heading "आज ही **[मुफ़्त]** जुड़िए" / "Join **[free]** today"; lead "सीखना, बेचना और खरीदना, सब एक ही जगह, आपकी अपनी भाषा में।"
- Role picker on top ("आप कौन हैं?"): 2 cards styled like the landing Learn/Sell/Buy tabs — active =
  indigo bg + white text + marigold icon circle; inactive = white, 1.5px border-strong. Icon 40px, title Baloo 19px.
- Fields (all 56px `size="lg"`): name, email, password (eye toggle), phone (+91 prefix, hint),
  SHG name (members), district + state side by side (stacked on mobile), occupation (members).
- Indigo panel: photo `kulhad-making.jpg` (no floating card); title + 3 perks switch with the role
  (member: free courses / own shop / buyers contact directly; buyer: buy from makers / post a request / no middleman).

## Shared code

- `features/Auth/components/AuthSplit` — page shell + indigo panel. `features/Auth/components/PasswordInput`.
- `features/Auth/styles/authForm.module.scss` — heading, lead, card, submit, footer, safe note.
- `components/Input` and `components/SearchableSelect` got an opt-in `size="lg"`; `Input` also a `trailing` slot.
  Default size unchanged, so other forms look the same.
