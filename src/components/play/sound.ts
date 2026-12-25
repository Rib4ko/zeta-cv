"use client";

export type Sound = "yes" | "no" | "drum" | "jump" | "win";

/** Short tones: [Hz, start, length], made on the spot so there is nothing to download. */
const NOTES: Record<Sound, [number, number, number][]> = {
  yes: [[660, 0, 0.09], [880, 0.08, 0.14]],
  no: [[300, 0, 0.08]],
  drum: [[95, 0, 0.22], [82, 0.16, 0.3]],
  jump: [[420, 0, 0.06], [560, 0.05, 0.06], [760, 0.1, 0.1]],
  win: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.12], [1047, 0.33, 0.34]],
};

let audio: AudioContext | null = null;

export function playSound(sound: Sound) {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const now = audio.currentTime;
    for (const [hz, start, length] of NOTES[sound]) {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = sound === "drum" ? "sine" : sound === "jump" ? "square" : "triangle";
      tone.frequency.setValueAtTime(hz, now + start);
      if (sound === "drum") tone.frequency.exponentialRampToValueAtTime(hz / 2, now + start + length);
      volume.gain.setValueAtTime(sound === "drum" ? 0.5 : sound === "jump" ? 0.05 : 0.14, now + start);
      volume.gain.exponentialRampToValueAtTime(0.001, now + start + length);
      tone.connect(volume).connect(audio.destination);
      tone.start(now + start);
      tone.stop(now + start + length);
    }
  } catch {
    // A game without sound is still a game.
  }
}
