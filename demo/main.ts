import { mochi } from 'mochi-cursor';

const cat = mochi({ size: 4, speed: 1, sleepAfter: 6000, sitOnTyping: true, hoodieColor: '#c9b6ff' });

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
$<HTMLInputElement>('sit').addEventListener('change', (e) => cat.update({ sitOnTyping: (e.target as HTMLInputElement).checked }));
$<HTMLInputElement>('size').addEventListener('input', (e) => cat.update({ size: +(e.target as HTMLInputElement).value }));
$<HTMLInputElement>('hoodie').addEventListener('input', (e) => cat.update({ hoodieColor: (e.target as HTMLInputElement).value }));

// F = film mode: the layout locks to a 16:9 frame, controls hide, and the browser goes fullscreen.
const typing = () => {
  const a = document.activeElement;
  return !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT');
};
const film = (on: boolean) => {
  document.documentElement.classList.toggle('film', on);
  if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
};
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'f' && !typing() && !e.ctrlKey && !e.metaKey && !e.altKey) {
    film(!document.documentElement.classList.contains('film'));
  }
  if (e.key === 'Escape') document.documentElement.classList.remove('film');
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) document.documentElement.classList.remove('film');
});

(window as unknown as { cat: typeof cat }).cat = cat;
