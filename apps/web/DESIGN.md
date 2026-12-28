# Design

A plain white page, one green, and the score. You are always green, your friend
always has the text color, and a missed day is always grey.

- **Colors:** tokens in `src/app/globals.css`, with a value for each theme. Do
  not use other colors in components.
- **Type:** Geist. Headings are bold with tight tracking, and numbers that line
  up use `tabular-nums`.
- **Shape:** buttons and inputs have a radius of 12 px, panels 16 to 24 px.
  Panels use the surface color instead of borders or shadows. Only the phone
  frame has a shadow.
- **Logo:** an S made of two equal hooks, one for each player.
- **Meaning:** never by color alone. Every bar has its number, and screen
  readers get "target met" or "missed".
- **Copy:** say what is not verified as plainly as what is. Buttons name what
  they do.
