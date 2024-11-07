# Theme

The look of the game lives in `app/front-end/src/styles`. Pages and components style themselves from it, so a
new screen should need very little CSS of its own. `index.ts` loads the files below in the right order.

| File | What it holds |
| --- | --- |
| `tokens.css` | Colors, the cut corner, spacing and timing |
| `base.css` | The font, page titles and the page frame |
| `components.css` | Panels, buttons, fields and result chips |
| `bootstrap.css` | Bootstrap's components in this theme |
| `toasts.css` | Pop-up messages |
| `motion.css` | What reduced motion turns off |

## Colors

| Token | Color | Its one job |
| --- | --- | --- |
| `--bg` | `#0d0d17` | The page |
| `--surface`, `--surface-2`, `--surface-3` | `#161625`, `#212437`, `#2c3143` | Panels, then what sits on them |
| `--text`, `--soft`, `--muted` | `#ffebeb`, `#d9ced4`, `#a9a8bd` | Text, from strong to quiet |
| `--red` | `#ff4755` | Actions, and where you are |
| `--jade` | `#27b299` | Winning, and being online |
| `--gold`, `--honor` | `#c9a86a`, `#f0dba6` | Ranks and honors only |

For small text on a dark panel use `--red-text` and `--jade-text`, which are lighter.

## Building blocks

- `panel` is the cut-corner box. Add `gilded` for something the player earned, and `crowned` for the one panel a
  screen is about.
- `button` is red. Add `quiet` for a second choice, `small` in tight places, and `hero` for the main button of a
  screen.
- `honor` colors a rank, level or score.
- `<Crest>` frames a portrait, `<Meter>` is a gold bar that fills up, and `<Wordmark>` writes the name of the game.
- `<RankEmblem>` draws the emblem of a rank, with more feathers for a higher tier. The picture is hidden from screen
  readers, so always write the name.
- Bootstrap classes such as `btn btn-primary`, `form-control` and `nav-tabs` already match.

The font is Tektur, for every size of text. Its narrow width, `font-stretch: 75%`, is for large titles. It covers
Latin letters only.

## What the browser would draw by itself

- Write `title` and `required` as usual. `<Hints>` in the root layout shows the title and the message of a wrong field
  in our style.
- Lists (`select` with `text-input`), sliders (`range`) and color fields are styled. Browsers that don't let a page
  draw an open list show their own, in dark. The color chooser always belongs to the browser.
- `empty` is for a list with nothing in it, or that could not be loaded. It draws the small table by itself.
- A page that crashes shows `<ErrorScreen>` and keeps the menus around it. A page whose data can't be loaded shows
  `<ErrorScreen code={errorFor(status)} />`, with the `status` of `usePageData`.
- Every error in `src/lib/errors.ts` also has its own address, such as `/error/503`, for redirects from the back end.
  Its words are under `error` in `src/text/en.json`.

## Around a match

`components/MatchScreens` holds the screens before and after a match, for every kind of match:

- `<MatchStage>` shows the right one for a match on the server: match found, character select, versus, the table and
  the result. Pages only add the buttons of the result.
- `<CharacterSelect>`, `<VersusIntro>` and `<MatchResult>` also work alone, as in the matches at one keyboard.
- A slab next to a portrait has the background color of that portrait, from `lib/game/characters.ts`. That is why the
  picture has no visible edge. A new portrait needs its color there.

The trail, sparks, screen shake and slow motion are in `components/PongGame`: `trail.ts`, `sparks.ts` and `effects.ts`.

## Sounds

`src/lib/sound.ts` makes every sound in the browser, so there are no audio files. Play one with
`playSound('hit')`. The mute button and the volume are already taken into account.

Buttons, links, switches and pop-up messages get their sound without any code. To change one, put
`data-sound="confirm"` on it or around it. `data-sound="none"` keeps it quiet.

In a match, `PongGame/effects.ts` plays the ball and the points, and `lib/game/messages.ts` plays what is around
them: `found`, `count`, `victory` and `defeat`.

## Motion

Players choose reduced motion under Settings, Sound and motion. Until they do, their device decides. CSS
animations follow that choice without extra work. Effects made in JavaScript have to ask `motionIsReduced()` from
`src/lib/preferences.ts`.

## Words

New screens keep their words in `src/text/en.json` and read them with `t('sound.on')` from `src/lib/text.ts`. A
translation will be one more file beside it. Older pages still have their words inside them.
