import type { LookParams, RGB, Rng } from '../core/pixels';

export interface StripGeom {
  W: number;
  H: number;
  side: number;
  top: number;
  foot: number;
  gap: number;
  /** side length of each square photo */
  size: number;
  rects: { x: number; y: number }[];
}

export interface StripStyle {
  stock: string;
  /** rgba() used for the soft uneven light on the stock */
  glow: string;
  hairline: string;
  creditColor: string;
  captionColor: string;
  metaColor: string;
  caption: string;
  captionFont: string;
  metaFont: string;
  /** CSS font shorthands to await before drawing text */
  fonts: string[];
  /** "r,g,b" strings for the light leaks and lens flare */
  leak: { edge: string; soft: string; hot: string; ghosts: [string, string, string, string] };
  /** drawn on the bare stock before the photos */
  paintBack(g: CanvasRenderingContext2D, geom: StripGeom, rnd: Rng): void;
  /** drawn over the photos: garlands, snow caps, ornaments */
  paintFront(g: CanvasRenderingContext2D, geom: StripGeom, rnd: Rng): void;
}

export interface LookPreset {
  label: string;
  values: Omit<LookParams, 'fx'>;
}

export interface Theme {
  id: string;
  name: string;
  /** inclusive [month, day] window used when the theme is picked by date */
  window: { from: [number, number]; to: [number, number] };
  themeColor: string;
  /** every key becomes a CSS custom property: --key */
  palette: Record<string, string>;
  copy: {
    title: string;
    description: string;
    brand: string;
    label: string;
    headline: string[];
    seg: string[];
    blurb: string;
    howtoHead: string;
    howto: string[];
    start: string;
    upload: string;
    idle: string;
    enter: string;
    hint: string;
    hintTouch: string;
    marquee: string;
    plate: string;
    coin: string;
    adjust: string;
    fxLabel: string;
    shareName: string;
  };
  look: {
    presets: Record<string, LookPreset>;
    default: string;
    fxDefault: number;
    /** colour the photos wash toward as "fade" rises */
    fadeTo: RGB;
  };
  lobby: {
    /** colours of the marquee and cabinet bulbs, cycled */
    bulbColors: string[];
    /** SVG markup painted behind the booth; the page blurs it */
    scene: string;
    /** extra SVG art dressed onto the booth */
    art: { topper: string; swag: string; gifts: string };
    bokeh: string[];
    snow: boolean;
  };
  strip: StripStyle;
  story: { bg: string; ink: string; soft: string; dots: string };
}
