let sound;
export function signal() {
  if (!sound) return;
  const tone = sound.createOscillator(),
    volume = sound.createGain();
  volume.gain.value = 0.09;
  tone.frequency.value = 760;
  tone.connect(volume).connect(sound.destination);
  tone.start();
  tone.stop(sound.currentTime + 0.35);
  navigator.vibrate?.([180, 90, 180]);
}
export async function stopSound() {
  await sound?.close();
  sound = null;
}
export async function toggleSound() {
  if (sound) {
    await stopSound();
    return false;
  }
  sound = new AudioContext();
  await sound.resume();
  signal();
  return true;
}
