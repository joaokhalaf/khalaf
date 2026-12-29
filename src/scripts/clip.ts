export interface Clip {
  play: () => void;
  pause: () => void;
}

/**
 * Loads a clip on its first play. It goes through memory because Safari only streams video from
 * servers that answer range requests, and the static assets of Cloudflare do not.
 */
export function createClip(video: HTMLVideoElement): Clip {
  const url = video.dataset['clip'];
  let wanted = false;
  let loading = false;

  const start = () => {
    // Refused in low power mode, and cut short when the section leaves. The still image stays in both.
    video.play().catch(() => undefined);
  };
  const load = async () => {
    if (!url) return;
    const response = await fetch(url);
    if (!response.ok) return;
    video.src = URL.createObjectURL(await response.blob());
    if (wanted) start();
  };

  return {
    play() {
      wanted = true;
      if (video.src) start();
      else if (!loading) {
        loading = true;
        load()
          .catch(() => undefined)
          .finally(() => (loading = false));
      }
    },
    pause() {
      wanted = false;
      video.pause();
    },
  };
}
