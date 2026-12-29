# Design

Two people, the same goal, the same stake. Every picture shows that: your things
are green, your friend's are navy, and the coins are between them.

- **Colors:** tokens in `src/app/globals.css`, with a value for each theme. Do
  not use other colors in components. You are always green, your friend always
  has the text color, and a missed day is always grey. Yellow (`sun`) belongs to
  the pictures and is never a color of the interface.
- **Pictures:** rendered in Blender by `art/scene.py`, which builds every scene
  in code. Plain objects on one bright background, with nothing else in view.
  They are stored in `src/images`. Text on a picture goes inside `.daylight`, so
  it stays readable in the dark theme.
- **App:** every signed-in screen uses the frame in `signed-in.tsx`: a top bar,
  and tabs at the bottom on phones. Wide screens have the task on the left and
  its facts on the right. Each category has its picture (`lib/habits.ts`), and
  icons come from `icons.tsx` only.
- **States:** a screen that loads shows `Loading`, a failed one `LoadFailed`.
  Data that was on the screen before appears at once (`lib/store.ts`).
- **Type:** Gabarito for the large headings of the home page, Geist for
  everything else. Numbers that line up use `tabular-nums`.
- **Shape:** buttons and inputs have a radius of 12 px, panels and pictures 16 to
  24 px. Panels use the surface color instead of borders or shadows. Only the
  phone frame has a shadow.
- **Logo:** an S made of two equal hooks, one for each player.
- **Meaning:** never by color alone. Every bar has its number, and screen
  readers get "target met" or "missed".
- **Copy:** say what is not verified as plainly as what is. Buttons name what
  they do.
