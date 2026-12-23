// npm run build type-checks this file and bundles it with the modules it imports
// into public/assets/scripts/send-spike.js.
import { alertDuration, loadAlertPanel, makeAlert, type Alert } from "./alert";
import { makeChevron } from "./chevron";
import { loadCubeFaces, makeCube } from "./cube";
import { smoothstep } from "./easing";
import { fbiReplyDuration, loadFbiArt, makeFbi, type Fbi } from "./fbi";
import { loadLabelFonts } from "./label";
import { loadGlobe } from "./globe";
import { loadLockScreen, lockScreenDuration, makeLockScreen, slideDuration } from "./orbit-screen";
import { atlanticPanEnd, loadTraceMap, makeTrace, traceEnd, type Trace } from "./map";
import { DPadState, loadMonitor, makeMonitor } from "./trace-screen";
import { Application, Container, Graphics, UPDATE_PRIORITY } from "./pixi";
import { loadPixi3D } from "./pixi3d";
import { loadPromptArt, makePrompt, type Prompt } from "./trace-prompt";
import { loadSpike } from "./spike";
import { charactersPerSecond, loadTerminalFont } from "./terminal";

/** A playhead position in seconds, an accessible status, and a scene-local renderer. */
type Scene = [at: number, description: string, view: Container, draw: (time: number) => void];

/** The width of the screen, in pixels. */
const width = 640;
/** The height of the screen, in pixels. */
const height = 480;

// The times below are in seconds. Those that end in At or Start are measured from the start
// of the monitor's sequence, unless their comment says otherwise.

/** How long the empty command prompt waits before the alert covers it. */
const openingHold = 5;
/** When the alert comes up. */
const alertAt = openingHold;
/** When Boris starts to type the command that sends the spike. */
const sendSpikeAt = alertAt + alertDuration;
/** When the confirmation of the spike appears. */
const spikeSentAt = sendSpikeAt + 2.4;
/** When Boris starts to type the command that starts the search program. */
const searchStart = spikeSentAt + 1.5;
/** When the prompt asks for the password. */
const passwordPromptAt = searchStart + 3.55;
/** When Boris starts to type the password. */
const passwordAt = passwordPromptAt + 3;
/** The password as the prompt shows it. */
const maskedPassword = "*****";
/** How long after the last character of the password the map comes up. */
const mapDelay = 2;
/** When the map comes up. */
const mapStart = passwordAt + maskedPassword.length / charactersPerSecond + mapDelay;
/** How long the map shows the dot on Severnaya alone, before the trace starts and the line leaves the dot. */
const traceHold = .5;
/** When the trace starts. */
const traceStart = mapStart + traceHold;
/** When the FBI card comes up, measured from the start of the trace: a moment after the line reaches Atlanta. */
const fbiRevealStart = traceEnd + .3;
/** The share of its full size at which the FBI card comes up. */
const fbiInsetScale = .1;
/** When the FBI card starts to grow, measured from the start of the trace. */
const fbiZoomStart = traceEnd + .9;
/** When the FBI card covers the screen, measured from the start of the trace. */
const fbiRevealEnd = traceEnd + 2.25;
/** How long the card covers the screen alone before its reply starts to type. */
const fbiReplyDelay = 1.5;
/** When the reply on the FBI card starts to type. */
const fbiReplyStart = traceStart + fbiRevealEnd + fbiReplyDelay;
/** How long the FBI card stays after its reply is typed. */
const fbiFadeDelay = 2;
/** When the FBI card starts to fade away over the empty prompt. */
const fbiFadeStart = fbiReplyStart + fbiReplyDuration + fbiFadeDelay;
/** How long the FBI card takes to fade away. */
const fbiFadeDuration = .75;
/** How long the empty prompt waits again before Boris types his last line. */
const finalPromptDelay = 2;
/** When Boris starts to type his last line. */
const finalPromptStart = fbiFadeStart + fbiFadeDuration + finalPromptDelay;
/** How long the monitor's sequence takes. Without the lock screen, this is the whole loop. */
const desktopDuration = finalPromptStart + 6;
/** How long the icon cube takes to fade out, and the spike to fade in, when the map comes up. */
const swapDuration = .5;

/** Orders the monitor's scenes by start time so playback and seeking use the same timeline. */
function makeTimeline(prompt: Prompt, alert: Alert, trace: Trace, fbi: Fbi): Scene[] {
  const command = "Send Spike";
  const search = "Initiate Search Program";
  const password = "Enter Password";
  const finalLine = "I AM INVINCIBLE!";

  /** Draws the trace and, once it reaches Atlanta, grows the FBI card out of that marker. */
  function showTrace(time: number): void {
    const atlanta = trace.show(time);
    if (time <= fbiRevealStart) return;
    const zoom = smoothstep((time - fbiZoomStart) / (fbiRevealEnd - fbiZoomStart));
    const opacity = smoothstep((time - fbiRevealStart) / .75);
    const scale = fbiInsetScale + (1 - fbiInsetScale) * zoom;
    const x = (atlanta.x - width * fbiInsetScale / 2) * (1 - zoom);
    const y = (atlanta.y + 8) * (1 - zoom);
    fbi.show(x, y, scale, opacity);
  }

  return [
    [0, "Command prompt", prompt.view, time => prompt.type(time, [""])],
    // The alert covers the empty prompt, which has no chevron for as long.
    [alertAt, "Unauthorized access detected", prompt.view, time => { prompt.print([]); alert.show(time); }],
    [sendSpikeAt, command, prompt.view, time => prompt.type(time, [command])],
    // The confirmation appears at once and blinks. No chevron follows it: there is nothing left to type.
    [spikeSentAt, "Spike Sent", prompt.view, time => prompt.print([command, "Spike Sent"], time)],
    [searchStart, search, prompt.view, time => prompt.type(time, [search])],
    // The password prompt blinks twice on its own clock and then stays lit, while the chevron waits on the row
    // below it. The password is typed only after that: passwordAt leaves the blinks more than enough time.
    [passwordPromptAt, password, prompt.view, time => prompt.type(time, [search, password, ""], 1)],
    [passwordAt, "Entering the password", prompt.view, time => prompt.type(time, [search, password, maskedPassword])],
    // The map holds its first frame until the trace starts.
    [mapStart, "Tracing the connection across Eurasia", trace.view, time => showTrace(Math.max(0, time - traceHold))],
    [traceStart + atlanticPanEnd, "Tracing the connection to Atlanta, Georgia", trace.view, time => showTrace(time + atlanticPanEnd)],
    [traceStart + fbiRevealEnd, "FBI Headquarters, Computer Fraud Division", fbi.view, () => fbi.show()],
    [fbiReplyStart, "Better Luck Next Time, Slug-heads!", fbi.view, time => fbi.show(0, 0, 1, 1, time)],
    [fbiFadeStart, "Command prompt", prompt.view, time => prompt.type(time, [""])],
    [finalPromptStart, finalLine, prompt.view, time => prompt.type(time, [finalLine])],
  ];
}

/** What the page's address asks for. A parameter counts when it is present, whatever its value. */
type PageParameters = { webgl: boolean; dinosaur: boolean; controls: boolean };

/** Reads the parameters that follow the ? in the page's address. */
function readParameters(): PageParameters {
  const parameters = new URLSearchParams(location.search);
  return {
    // ?no-webgl plays the way a browser without WebGL does. It also works without the hyphen, as ?nowebgl.
    webgl: !parameters.has("no-webgl") && !parameters.has("nowebgl"),
    // ?dinosaur confirms that the viewer is one, in M's sense of the word, and will not be offended
    // by the film's lock screen with the pin-up, which the loop starts with only when it is set.
    // The dinosaur button in the playback bar adds and removes it.
    dinosaur: parameters.has("dinosaur"),
    // ?controls keeps the playback bar on screen during playback, when it otherwise hides
    // until the pointer or the keyboard focus reaches it.
    controls: parameters.has("controls"),
  };
}

/** Adds the dinosaur parameter to the page's address or removes it. The page does not reload. */
function writeDinosaurParameter(present: boolean): void {
  const address = new URL(location.href);
  if (present) address.searchParams.set("dinosaur", "");
  else address.searchParams.delete("dinosaur");
  // Changing a parameter rewrites all of them with an = sign. Drop it where no value follows,
  // so the address reads ?dinosaur&no-webgl, as the links in the README do.
  address.search = address.search.replace(/=(?=&|$)/g, "");
  // Replace the history entry, so that the Back button does not step through every press.
  history.replaceState(history.state, "", address);
}

/** Finds a required preview element and reports a missing selector during startup. */
function requiredElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing Send Spike preview element ${selector}`);
  return element;
}

/** Formats elapsed playback time for the transport's segment-style display. */
function formatPlaybackTime(seconds: number): string {
  const wholeSeconds = Math.floor(seconds);
  const minutes = String(Math.floor(wholeSeconds / 60)).padStart(2, "0");
  const remainder = String(wholeSeconds % 60).padStart(2, "0");
  return `${minutes}:${remainder}`;
}

/** Lights an indicator of the transport's display with one or two letters, and says in words what they mean. */
function setIndicator(indicator: Element, letters: string, meaning: string): void {
  indicator.textContent = letters;
  indicator.setAttribute("aria-label", meaning);
  indicator.setAttribute("title", meaning);
}

/** Initializes the renderer and assets, then wires the playback controls and ticker. */
async function start(): Promise<void> {
  const canvas = requiredElement<HTMLCanvasElement>("#screen");
  const controls = requiredElement(".controls");
  const play = requiredElement<HTMLButtonElement>("#play");
  const replay = requiredElement<HTMLButtonElement>("#replay");
  const seek = requiredElement<HTMLInputElement>("#seek");
  const elapsed = requiredElement("#elapsed");
  const rating = requiredElement("#rating");
  const dimensions = requiredElement("#dimensions");
  const timeline = requiredElement<HTMLElement>(".timeline");
  const status = requiredElement("#status");
  const dinosaur = requiredElement<HTMLButtonElement>("#dinosaur");
  const dinosaurDialog = requiredElement<HTMLDialogElement>("#dinosaur-dialog");
  const { webgl, dinosaur: startsAsDinosaur, controls: keepsControls } = readParameters();
  controls.classList.toggle("is-pinned", keepsControls);
  // Whether the loop starts with the lock screen. The address decides it at first, and the dinosaur button changes it later.
  let isDinosaur = startsAsDinosaur;
  // The dinosaur button starts out the way the address says, even before it can be pressed.
  dinosaur.setAttribute("aria-pressed", String(isDinosaur));
  showRating();
  // PixiJS 3D draws the cube and the spike, and only WebGL 2 can run it. It has to load before the renderer starts.
  // Where it is missing, the cube and the spike are drawn in 2D instead: with WebGL 1, or else on a 2D canvas.
  const pixi3d = webgl ? await loadPixi3D() : undefined;
  const app = new Application();
  await app.init({
    canvas, width, height, autoStart: false, antialias: false,
    backgroundColor: "#080d15", preference: webgl ? ["webgl", "canvas"] : "canvas",
  });
  // The display says 3D only where the cube and the spike are drawn in 3D: PixiJS 3D is loaded, which takes WebGL 2,
  // and PixiJS itself draws with WebGL, not on the 2D canvas that it falls back to.
  // It says 2D with ?no-webgl, with WebGL 1 alone, and with no WebGL at all.
  const draws3D = pixi3d !== undefined && app.renderer.name === "webgl";
  setIndicator(dimensions, draws3D ? "3D" : "2D", draws3D ? "Drawn in 3D" : "Drawn in 2D");

  // Start every download at once. The builders below then run synchronously on the results.
  // The spike arrives built, because what it loads depends on PixiJS 3D.
  // The fonts come last because they have no result: once loaded, the text finds them by name.
  // The monitor draws its labels only once, so their font has to be there before it is built.
  const [
    monitorArt, cubeFaces, spike, alertPanel, promptArt, lockScreenArt, globe, fbiArt, traceMap,
  ] = await Promise.all([
    loadMonitor(), loadCubeFaces(), loadSpike(pixi3d), loadAlertPanel(), loadPromptArt(),
    loadLockScreen(), loadGlobe(draws3D ? pixi3d : undefined, slideDuration), loadFbiArt(), loadTraceMap(), loadTerminalFont(), loadLabelFonts(),
  ]);
  const monitor = makeMonitor(monitorArt);
  const cube = makeCube(pixi3d, cubeFaces, desktopDuration);
  const alert = makeAlert(alertPanel);
  const chevron = makeChevron(desktopDuration);
  // The alert can cover the command prompt.
  const prompt = makePrompt(promptArt, chevron);
  prompt.view.position.set(105, 143);
  prompt.view.addChild(alert.view);
  const fbi = makeFbi(fbiArt, chevron);
  const trace = makeTrace(traceMap);
  // Everything that the monitor shows moves as one, to make way for the lock screen.
  const desktop = new Container({ label: "Desktop" });
  desktop.addChild(monitor.view, cube.view, spike.view, trace.view, prompt.view, fbi.view, chevron.view);
  // The lock screen is another computer's, to the left of this one. For a dinosaur the loop starts on it,
  // lasts that much longer, and ends as it slides back in.
  const lockScreen = makeLockScreen(lockScreenArt, globe, lockScreenDuration + desktopDuration);
  const scanlines = new Graphics({ label: "CRT scanlines" });
  for (let y = 2; y < height; y += 3) scanlines.rect(0, y, width, 1).fill("#000c13");
  scanlines.alpha = .23;
  app.stage.addChild(desktop, lockScreen.view, scanlines);
  fbi.card.cacheAsTexture(true);
  scanlines.cacheAsTexture(true);

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const scenes = makeTimeline(prompt, alert, trace, fbi);
  const sceneViews = [prompt.view, trace.view, fbi.view];
  // The playhead, in seconds from the start of the loop, and how long the loop is, which the dinosaur button changes.
  let position = 0;
  let duration = 0;
  let playing = false;
  // Whether the animation plays again once the dinosaur button's window closes. It waits, paused, while the window is up.
  let playsAfterDialog = false;
  let previousDescription: string | undefined;

  /** Lights the rating on the display: PG with the lock screen, as for a dinosaur, and G otherwise. */
  function showRating(): void {
    setIndicator(rating, isDinosaur ? "PG" : "G", isDinosaur ? "Rated PG" : "Rated G");
  }

  /** Sets the length of the loop: the monitor's sequence, and for a dinosaur the lock screen before it. */
  function setDuration(): void {
    duration = (isDinosaur ? lockScreenDuration : 0) + desktopDuration;
    seek.max = String(duration);
  }

  /** Draws the monitor at a time since its sequence started and returns what it shows, for the accessible status. */
  function showDesktop(time: number): string {
    const [at, description, view, update] = scenes.findLast(([at]) => at <= time) ?? scenes[0];
    for (const candidate of sceneViews) candidate.visible = candidate === view;
    // The chevron blinks on the clock of the monitor's sequence. It and the alert stay hidden unless the scene shows them.
    chevron.blink(time);
    alert.hide();
    update(time - at);
    // The FBI card does not cut to the prompt. It stays on top of the empty prompt for a moment and fades away,
    // and the prompt's chevron comes up as the card goes.
    const cardOpacity = 1 - smoothstep((time - fbiFadeStart) / fbiFadeDuration);
    if (time >= fbiFadeStart && cardOpacity > 0) {
      fbi.fade(cardOpacity);
      chevron.view.alpha = 1 - cardOpacity;
    }
    // The trace types its waypoint onto the lower-right display in place of the minimap.
    const tracing = view === trace.view;
    monitor.setMinimapVisible(!tracing);
    // The spike takes the cube's place while the map is up: it fades in while the cube fades out.
    // The cube returns without a fade once the FBI card covers the monitor,
    // so it is already turning when the card goes.
    const spikeOpacity = tracing ? smoothstep((time - mapStart) / swapDuration) : 0;
    spike.fade(spikeOpacity);
    cube.fade(1 - spikeOpacity);
    if (tracing) spike.show(time - mapStart);
    // The amber D-pad button points the way the cube is turning. It waits in the middle while the spike is on.
    const direction = cube.show(time);
    monitor.setDPad(tracing ? DPadState.Center : direction);
    return description;
  }

  /** Renders the current playhead state and updates the seek control and status. */
  function updateScene(): void {
    // For a dinosaur the monitor's sequence starts as the lock screen starts to slide away. Until then, its time is negative.
    const time = position - (isDinosaur ? lockScreenDuration : 0);
    // How far the monitor has slid in from the right, from 0 to 1, pushing the lock screen out to the left.
    // The first second of its sequence brings it in. The last second takes it out again, as the lock screen returns.
    const slide = isDinosaur ? smoothstep(time / slideDuration) * smoothstep((desktopDuration - time) / slideDuration) : 1;
    desktop.visible = slide > 0;
    desktop.x = Math.round(width * (1 - slide));
    lockScreen.view.visible = slide < 1;
    lockScreen.view.x = desktop.x - width;
    // While both are on screen, the status describes the monitor.
    const lockScreenShows = lockScreen.view.visible ? lockScreen.show(position) : "";
    const description = desktop.visible ? showDesktop(time) : lockScreenShows;
    seek.value = String(position);
    const timecode = formatPlaybackTime(position);
    if (elapsed.textContent !== timecode) elapsed.textContent = timecode;
    timeline.style.setProperty("--progress", `${position / duration * 100}%`);
    seek.setAttribute("aria-valuetext", `${position.toFixed(1)} seconds`);
    if (description !== previousDescription) status.textContent = description;
    previousDescription = description;
  }

  /** Updates the controls and runs the ticker only while the page is visible. */
  function setPlaying(value: boolean): void {
    playing = value;
    play.dataset.playing = String(value);
    play.setAttribute("aria-label", value ? "Pause" : "Play");
    controls.classList.toggle("is-paused", !value);
    if (playing && !document.hidden) app.start();
    else app.stop();
  }

  /** Moves the playhead to a time that the viewer picked on the timeline. The animation waits there, paused. */
  function seekTo(time: number): void {
    setPlaying(false);
    position = time;
    updateScene();
    app.render();
  }

  /** Resets the playhead and renders the opening scene. */
  function restart(autoplay: boolean): void {
    position = 0;
    updateScene();
    app.render();
    setPlaying(autoplay);
  }

  app.ticker.minFPS = 0;
  app.ticker.maxFPS = 24;
  app.ticker.add(ticker => {
    position = (position + ticker.elapsedMS / 1000) % duration;
    updateScene();
  }, undefined, UPDATE_PRIORITY.NORMAL);

  play.addEventListener("click", () => setPlaying(!playing));
  replay.addEventListener("click", () => restart(true));
  seek.addEventListener("input", () => seekTo(seek.valueAsNumber));
  // The arrow keys move the playhead by a whole second. The timeline's own step is a twentieth of a second:
  // right for dragging, but a key press that small would hardly show. The browser still handles the other keys.
  seek.addEventListener("keydown", event => {
    if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    const forward = event.key === "ArrowRight" || event.key === "ArrowUp";
    if (!forward && event.key !== "ArrowLeft" && event.key !== "ArrowDown") return;
    event.preventDefault();
    seekTo(Math.max(0, Math.min(duration, position + (forward ? 1 : -1))));
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return app.stop();
    // An animation that was playing starts over for the viewer who comes back to it.
    // Behind the dinosaur button's window, it waits at the start for the answer like any other.
    if (dinosaurDialog.open ? playsAfterDialog : playing) return restart(!dinosaurDialog.open);
    // A paused one stays paused where the viewer left it. Draw it again, in case the browser dropped the picture.
    app.render();
  });
  // Space plays and pauses from anywhere on the page, as in a video player.
  document.addEventListener("keydown", event => {
    // A held key must not flicker between the two, and Shift+Space and the like belong to the browser.
    if (event.key !== " " || event.repeat || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    // A focused button takes Space as a press of its own, and so do the buttons of the dinosaur button's window.
    // The timeline and the source link do nothing with Space, so there it plays and pauses too.
    if (event.target instanceof Element && event.target.closest("button, dialog")) return;
    // Keep the browser from scrolling the page as well.
    event.preventDefault();
    setPlaying(!playing);
  });

  /**
   * Presses or releases the dinosaur button and makes the page's address match.
   * The loop gains or loses the lock screen, so it plays from the start at its new length.
   */
  function setDinosaur(value: boolean): void {
    isDinosaur = value;
    dinosaur.setAttribute("aria-pressed", String(value));
    showRating();
    writeDinosaurParameter(value);
    setDuration();
    restart(true);
  }

  // Whether Continue has answered the question. It is kept in memory alone, so a reload asks again.
  let dinosaurAcknowledged = false;
  dinosaur.addEventListener("click", () => {
    // Only turning the parameter on takes a confirmation, and only until Continue has given it once.
    if (isDinosaur) return setDinosaur(false);
    if (dinosaurAcknowledged) return setDinosaur(true);
    // Escape closes the window without an answer, which must not pass for the previous one.
    dinosaurDialog.returnValue = "";
    // The animation waits for the answer. It goes on afterwards only if it was playing when the question came.
    playsAfterDialog = playing;
    setPlaying(false);
    dinosaurDialog.showModal();
  });
  dinosaurDialog.addEventListener("close", () => {
    // Cancel and Escape leave the question unanswered, so the next press asks it again.
    // The animation picks up where it waited. One that was paused stays paused.
    if (dinosaurDialog.returnValue !== "continue") return setPlaying(playsAfterDialog);
    dinosaurAcknowledged = true;
    setDinosaur(true);
  });
  // Tab and Shift+Tab step through the window's answers and wrap around, so the focus stays in the window.
  // Enter and Space press the answer that has the focus, which is Continue when the window opens.
  dinosaurDialog.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    event.preventDefault();
    const answers = Array.from(dinosaurDialog.querySelectorAll("button"));
    const focused = answers.findIndex(answer => answer === document.activeElement);
    answers.at((focused + (event.shiftKey ? -1 : 1)) % answers.length)?.focus();
  });
  for (const control of [play, replay, seek, dinosaur]) control.disabled = false;
  setDuration();
  restart(!reducedMotion.matches);
}

start().catch(error => {
  console.error(error);
  const canvas = document.querySelector<HTMLElement>("#screen");
  const status = document.querySelector("#status");
  const message = document.querySelector<HTMLElement>("#error");
  if (canvas) canvas.hidden = true;
  if (status) status.textContent = "";
  if (message) message.hidden = false;
});
