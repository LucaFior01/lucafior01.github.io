// A slider over fixed steps (years, or numbers of areas), with an optional play button.

import { common, type Language } from "./words";

export interface SliderOptions<T> {
  steps: readonly T[];
  start: T;
  /** The step as text, shown beside the label and read out by screen readers. */
  text: (step: T, lang: Language) => string;
  label: (lang: Language) => string;
  onChange: (step: T) => void;
  /** Milliseconds per step when playing. Left out: no play button. */
  playEvery?: number;
}

export class Slider<T> {
  readonly element = document.createElement("div");
  private readonly input = document.createElement("input");
  private readonly caption = document.createElement("span");
  private readonly value = document.createElement("output");
  private readonly button = document.createElement("button");
  private timer: number | null = null;
  private lang: Language = "en";

  constructor(private readonly options: SliderOptions<T>) {
    const { steps, start, playEvery } = options;
    this.element.className = "slider";
    this.input.type = "range";
    this.input.min = "0";
    this.input.max = String(steps.length - 1);
    this.input.step = "1";
    this.input.value = String(Math.max(0, steps.indexOf(start)));
    this.input.addEventListener("input", () => {
      this.pause();
      this.changed();
    });
    this.button.type = "button";
    this.button.className = "slider-play";
    this.button.addEventListener("click", () => (this.timer === null ? this.play() : this.pause()));
    const head = document.createElement("div");
    head.className = "slider-head";
    head.append(this.caption, this.value);
    this.element.append(head, this.input);
    if (playEvery !== undefined) this.element.append(this.button);
    this.show(this.lang);
  }

  get step(): T {
    return this.options.steps[Number(this.input.value)] as T;
  }

  /** Move without calling `onChange`, as when a story sets the year. */
  set(step: T): void {
    this.pause();
    const index = this.options.steps.indexOf(step);
    if (index >= 0) this.input.value = String(index);
    this.show(this.lang);
  }

  show(lang: Language): void {
    this.lang = lang;
    const label = this.options.label(lang);
    const text = this.options.text(this.step, lang);
    this.caption.textContent = label;
    this.value.textContent = text;
    this.input.setAttribute("aria-label", label);
    this.input.setAttribute("aria-valuetext", text);
    this.button.textContent = this.timer === null ? "▶" : "❚❚";
    this.button.setAttribute("aria-label", common(lang, this.timer === null ? "play" : "pause"));
  }

  private changed(): void {
    this.show(this.lang);
    this.options.onChange(this.step);
  }

  private play(): void {
    const last = this.options.steps.length - 1;
    if (Number(this.input.value) === last) this.input.value = "0";
    this.timer = window.setInterval(() => {
      this.input.value = String(Math.min(last, Number(this.input.value) + 1));
      if (Number(this.input.value) === last) this.pause();
      this.changed();
    }, this.options.playEvery);
    this.changed();
  }

  private pause(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.show(this.lang);
  }
}
