# Contributing to Primordial

Thanks for helping. Small changes are welcome without asking first. For a new era, a rule change or a new library, open an [idea](https://github.com/kroy3/primordial-app/issues/new?template=idea.yml) before you build it, so you don't spend time on something that won't fit.

## Your first change

1. Fork the repository and create a branch.
2. Run `python3 -m http.server 8000 -d Primordial/Web` and open <http://localhost:8000>.
3. Edit a file and reload the page. There is no build step. If an old version keeps appearing, turn on "Disable cache" and "Bypass for network" (Application > Service workers) in the browser's developer tools.
4. Run `npm test`. It needs Node 22 and no packages. Then run `npm run format`.
5. Open a pull request. The same tests run there.

Settings > **Open every era** in the game lets you jump to the part you are changing.

## Recipes

All paths are inside `Primordial/Web/`.

**Fix or simplify text.** Almost all of it is in `js/content.js`. Aim for short sentences a 9-year-old can follow. Explain a technical word the first time it appears.

**Correct the science.** Change the text in `js/content.js` and link the study in your pull request. If a claim is too simple to be fully true, say so in the field guide.

**Change a phage dilemma.** Edit the era's entry in `CASE` in `js/content.js`. Each has two versions (`v`) with two strategies. The conditions should change which one is right, and the wrong one needs an explanation. The tests check all of this.

**Teach Dr. Phage-Bot something.** Add a rule to `RULES` in `js/agent.js` and its words to `BOT` in `js/content.js`. It asks questions and doesn't name the best button, except on the easiest level. Every rule must fire in simulated games.

**Change the odds or rules.** Edit `js/engine.js`, then run `npm run balance -- soup` before and after. The era names are `soup`, `swap`, `nitro`, `oxygen`, `merger`, `together`, `land` and `today`. Put both results in your pull request. Constantly pressing one button shouldn't beat a sensible plan.

**Replace a picture.** Put it in `assets/images/`, then update `FIGS` in `js/content.js`, including the labels and what the picture gets wrong. Say who made it and under which license.

**Add a file.** List it in `sw.js`. A listed file that doesn't exist breaks offline play.

## Ground rules

- **No network requests, trackers or CDNs.** The game must work offline.
- **Keep `engine.js` and `agent.js` free of screen code**, and don't use `Math.random` in them. The same seed must give the same game.
- **Keep saved games working.** Players' progress is stored under `primordial.v2`.
- **Keep the formatting consistent.** Run `npm run format` before you commit. It downloads Prettier the first time. The settings are in `.prettierrc`.
- **AI tools are fine**, but you are responsible for what you submit. Test it, and check every scientific claim against its source.

## Licensing

By contributing, you agree that your code is released under the [MIT license](LICENSE) and your text and pictures under [CC BY 4.0](LICENSE-CONTENT). Only submit work you have the right to share.

Please follow the [code of conduct](CODE_OF_CONDUCT.md).
