export const videoKeys = {
  video: (videoId: string) => ['video', videoId] as const,
  playback: (videoId: string) => ['video-playback', videoId] as const,
};
