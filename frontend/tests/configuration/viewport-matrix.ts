export interface ViewportSpec {
  name: string;
  width: number;
  height: number;
}

export const VIEWPORT_MATRIX: readonly ViewportSpec[] = [
  { name: "small-mobile", width: 320, height: 568 },
  { name: "android-mobile", width: 360, height: 800 },
  { name: "standard-mobile", width: 390, height: 844 },
  { name: "large-mobile", width: 430, height: 932 },
  { name: "small-tablet", width: 640, height: 960 },
  { name: "tablet-portrait", width: 768, height: 1024 },
  { name: "large-tablet", width: 820, height: 1180 },
  { name: "tablet-landscape", width: 1024, height: 768 },
  { name: "small-desktop", width: 1280, height: 720 },
  { name: "pos-terminal", width: 1366, height: 768 },
  { name: "laptop", width: 1440, height: 900 },
  { name: "large-laptop", width: 1536, height: 864 },
  { name: "desktop", width: 1920, height: 1080 },
  { name: "large-monitor", width: 2560, height: 1440 },
] as const;

export const REPRESENTATIVE_VIEWPORTS: readonly ViewportSpec[] = [
  VIEWPORT_MATRIX[0], // 320x568 small-mobile
  VIEWPORT_MATRIX[2], // 390x844 standard-mobile
  VIEWPORT_MATRIX[5], // 768x1024 tablet-portrait
  VIEWPORT_MATRIX[9], // 1366x768 pos-terminal
  VIEWPORT_MATRIX[12], // 1920x1080 desktop
] as const;
