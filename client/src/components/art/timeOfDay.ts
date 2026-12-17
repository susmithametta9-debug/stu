/**
 * TIME OF DAY
 * ===========
 * The painted landscapes follow the real clock: a lavender dawn, a pale
 * spring day, a rose-gold dusk, and a starry indigo night. Each time of day
 * has its own palette, chosen so the colors stay soft and harmonious.
 */
import { useEffect, useState } from "react";

export type TimeOfDay = "dawn" | "day" | "dusk" | "night";

/**
 * Which painting to show. Usually the time of day, with two exceptions so
 * the scene always belongs to the page around it:
 *   night mode           always the night scene (Yozakura: blossoms under the moon)
 *   day mode, at night   "moonlight": a pale moonlit sky, not a dark hole in a light page
 */
export type Scene = TimeOfDay | "moonlight";

export function sceneFor(timeOfDay: TimeOfDay, theme: "light" | "dark"): Scene {
  if (theme === "dark") return "night";
  return timeOfDay === "night" ? "moonlight" : timeOfDay;
}

export function getTimeOfDay(date = new Date()): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "dusk";
  return "night";
}

/** The current time of day, re-checked every minute. */
export function useTimeOfDay(): TimeOfDay {
  const [timeOfDay, setTimeOfDay] = useState(getTimeOfDay);
  useEffect(() => {
    const timer = setInterval(() => setTimeOfDay(getTimeOfDay()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return timeOfDay;
}

export interface ScenePalette {
  sky: [top: string, middle: string, bottom: string];
  /** The sun, or the moon at night. */
  light: string;
  glow: string;
  farMountains: string;
  fuji: string;
  snow: string;
  mist: string;
  hills: string;
  nearHills: string;
  tree: string;
  blossoms: [string, string, string];
  /** Text drawn on top of the scene, and a wash behind it for legibility. */
  ink: string;
  inkSoft: string;
  scrim: string;
}

export const SCENE_PALETTES: Record<Scene, ScenePalette> = {
  dawn: {
    sky: ["#D6D0E6", "#EED8DE", "#FBE7D3"],
    light: "#FFE9C2",
    glow: "#FFD9A6",
    farMountains: "#D3C8DB",
    fuji: "#C3B7D0",
    snow: "#F8F2F6",
    mist: "#FBEFEA",
    hills: "#ADA2BE",
    nearHills: "#8D83A3",
    tree: "#4E4152",
    blossoms: ["#FADEE5", "#F4C4D1", "#EBA7BB"],
    ink: "#2F2A3D",
    inkSoft: "#5C5470",
    scrim: "#F3E3E6",
  },
  day: {
    sky: ["#C6DAE5", "#E3EBEA", "#F7F1E5"],
    light: "#FFF8E8",
    glow: "#FFF0C8",
    farMountains: "#C2CED5",
    fuji: "#AFC0CB",
    snow: "#FBFBF8",
    mist: "#F6F3EC",
    hills: "#A1B39D",
    nearHills: "#7D9475",
    tree: "#51443F",
    blossoms: ["#FBDDE4", "#F5C3D0", "#EDA6B9"],
    ink: "#26303A",
    inkSoft: "#55626B",
    scrim: "#EEF1EE",
  },
  dusk: {
    sky: ["#8D7CA8", "#E2A9A8", "#F6CFA5"],
    light: "#F5A577",
    glow: "#F8BC8E",
    farMountains: "#BC94A3",
    fuji: "#AA8198",
    snow: "#F6DCD8",
    mist: "#F4CBBB",
    hills: "#8E6C83",
    nearHills: "#604B65",
    tree: "#3B2D3A",
    blossoms: ["#F9D3DA", "#F1B2C2", "#E494AA"],
    ink: "#35203A",
    inkSoft: "#5E4258",
    scrim: "#EDBDB3",
  },
  night: {
    sky: ["#070B1E", "#131A39", "#272D55"],
    light: "#F6EFD9",
    glow: "#CFC7A6",
    farMountains: "#252D56",
    fuji: "#2A335F",
    snow: "#8B91B4",
    mist: "#3B4272",
    hills: "#1A2147",
    nearHills: "#11162F",
    tree: "#0B0E20",
    blossoms: ["#F4C7D4", "#E8A4BA", "#D987A1"],
    ink: "#F4EEDF",
    inkSoft: "#C9C4D8",
    scrim: "#0B1026",
  },
  moonlight: {
    sky: ["#B4BAD6", "#D5D3E6", "#EEE7E8"],
    light: "#FFFCF0",
    glow: "#F6F0DE",
    farMountains: "#BCBFD6",
    fuji: "#ABAFCB",
    snow: "#F4F3F8",
    mist: "#ECE8EF",
    hills: "#9CA1BB",
    nearHills: "#7C819E",
    tree: "#3F3949",
    blossoms: ["#FBE1E8", "#F3C6D3", "#E8A9BE"],
    ink: "#262A3D",
    inkSoft: "#525672",
    scrim: "#E4E2EE",
  },
};

/** A greeting for the hour, with its kanji: 朝 morning, 昼 midday, 夕 evening, 夜 night. */
export function greetingFor(date = new Date()): { kanji: string; text: string } {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return { kanji: "朝", text: "Good morning" };
  if (hour >= 12 && hour < 17) return { kanji: "昼", text: "Good afternoon" };
  if (hour >= 17 && hour < 21) return { kanji: "夕", text: "Good evening" };
  if (hour >= 21) return { kanji: "夜", text: "Good evening" };
  return { kanji: "夜", text: "Still up" };
}
