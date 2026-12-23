# Send Spike

A fan recreation of the iconic, totally realistic “Send Spike” computer hacking scene from the film [*GoldenEye*](https://www.imdb.com/title/tt0113189/) (1995), drawn in the browser with [PixiJS](https://pixijs.com/).

**Watch it at [spike.dsinternals.com](https://spike.dsinternals.com/).**

<p>
  <img src="./images/orbit.svg" width="48%" alt="The satellite orbit tracker one second into the animation">
  <img src="./images/trace-london.svg" width="48%" alt="The trace reaching London on its way from Severnaya to Atlanta">
</p>

The loop runs for about 50 seconds. An alert warns Boris of unauthorized access. He sends the spike and starts the search program. The trace runs from Severnaya to Atlanta, and Boris declares himself invincible.

> [!NOTE]
> The animation mimics the sequence at the beginning of the film, set in the Severnaya control room. A similar scene later on the train uses a different interface, which the film shows too briefly to recreate faithfully.

## Controls

![Playback bar with play, replay, a display with the elapsed time and the indicators G and 3D, a timeline, a dinosaur button, and a GitHub link](./images/controls.svg)

Move the pointer to the bottom of the window or press <kbd>Tab</kbd> to show the playback bar.
Press <kbd>Space</kbd> to play or pause.

When you return to the browser tab, the animation restarts if it was playing.

Some viewers may find the earlier scene featuring Natalya’s computer mildly inappropriate and is therefore hidden by default.
To reveal it, click the **Dinosaur** button and choose **Continue**.

![Window with M's words to James Bond, “I think you're a sexist, misogynist dinosaur. A relic of the Cold War.”, above a Continue and a Cancel button](./images/dinosaur-dialog.svg)

## Parameters

Add an optional parameter to the address after a `?`, as in [/?no-webgl](https://spike.dsinternals.com/?no-webgl).
Parameters can also be [combined](https://spike.dsinternals.com/?dinosaur&no-webgl) with an `&`.

### [`controls`](https://spike.dsinternals.com/?controls)

Keeps the playback controls on screen while the animation plays.

### [`dinosaur`](https://spike.dsinternals.com/?dinosaur)

Reveals the mildly profane scene and bypasses the confirmation dialog.

### [`no-webgl`](https://spike.dsinternals.com/?no-webgl)

Draws the animation on a 2D canvas, the way a browser without WebGL shows it.

## Contributing

Any code contributions leading to more faithful animations are welcome!
See [CONTRIBUTING.md](./CONTRIBUTING.md) for how the project is laid out and how to build and preview it yourself.

## Credits

- [PixiJS](https://pixijs.com/) library, under the [MIT License](https://github.com/pixijs/pixijs/blob/v8.23.0/LICENSE).
- [VT323](https://fonts.google.com/specimen/VT323) font by Peter Hull, under the [SIL Open Font License](../src/fonts/VT323-OFL.txt).
- [Rationale](https://fonts.google.com/specimen/Rationale) font by Cyreal, under the [SIL Open Font License](../src/fonts/Rationale-OFL.txt).
- [DSEG](https://github.com/keshikan/DSEG) font by keshikan, under the [SIL Open Font License](../src/fonts/DSEG7Classic-OFL.txt).
- [TeX Gyre Heros](https://www.gust.org.pl/projects/e-foundry/tex-gyre/heros) font by GUST e-foundry, under the [GUST Font License](../src/fonts/TeXGyreHeros-GFL.txt).
- Country outlines from [Natural Earth](https://www.naturalearthdata.com/), which is in the public domain.
- [FBI seal](https://commons.wikimedia.org/wiki/File:Seal_of_the_FBI.svg) from Wikimedia Commons.

## Copyright

*GoldenEye* was produced by [Eon Productions](https://www.eon.co.uk/) and released by Metro-Goldwyn-Mayer through United Artists. The film, its characters, and its on-screen designs belong to their respective owners, including Danjaq, LLC and [Metro-Goldwyn-Mayer Studios Inc.](https://www.mgm.com/) Boris Grishenko is played by [Alan Cumming](https://en.wikipedia.org/wiki/Alan_Cumming). The portrait in the command prompt is the film's own caricature of him, taken from its on-screen computer interface.

The hand-drawn Starfleet insignia is reproduced only because it appears in the film's interface. *Star Trek* and related marks and logos are trademarks of CBS Studios Inc. This project is not affiliated with or endorsed by CBS Studios Inc. or Paramount.

Send Spike is a non-commercial, free and open source fan project. It is not affiliated with or endorsed by the film's producers, studios, or cast. We believe in good faith that this recreation constitutes fair use, and no copyright infringement is intended. If you hold rights to this material and have concerns, please [open an issue](https://github.com/MichaelGrafnetter/send-spike/issues).

## Disclaimer

The derogatory message that the animation types under the FBI card is a line from the film. It does not reflect the views of the authors, who have great respect for the employees of the Federal Bureau of Investigation and the work they do.

The FBI name and seal are used solely to recreate the scene. Their use does not imply any affiliation with or endorsement by the FBI or the United States Government.

The animation intentionally preserves the film’s fictional FBI geography.

## AI Use Disclosure

The animation was created with the help of AI tools, namely [ChatGPT](https://chatgpt.com/) by OpenAI and [Claude](https://claude.ai/) by Anthropic.
