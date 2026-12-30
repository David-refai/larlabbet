/* Units whose story pages are read aloud: app/public/story/<unit>-<page>.mp3, one file per page, and <unit>-<page>-slow.mp3 (0,85×).
   Made with tools/make-voice-lessons.py. Record a page again when its text changes. */
export const STORY_VOICE = new Set(["sv4a"]);
