import React from 'react';

type IconName =
  | 'play'
  | 'stop'
  | 'pause'
  | 'add'
  | 'grid'
  | 'list'
  | 'pencil'
  | 'trash'
  | 'chevron-up'
  | 'chevron-down'
  | 'check'
  | 'back'
  | 'sound-on'
  | 'sound-off'
  | 'bulb-on'
  | 'bulb-off';

type IconPath = { d: string; fill?: boolean };

const ICON_PATHS: Record<IconName, IconPath[]> = {
  play: [{ d: 'M6 4L20 12L6 20Z', fill: true }],
  stop: [{ d: 'M6 6H18V18H6Z', fill: true }],
  pause: [
    { d: 'M7 5H10V19H7Z', fill: true },
    { d: 'M14 5H17V19H14Z', fill: true },
  ],
  add: [{ d: 'M12 5V19' }, { d: 'M5 12H19' }],
  grid: [
    { d: 'M4 4H10V10H4Z' },
    { d: 'M14 4H20V10H14Z' },
    { d: 'M4 14H10V20H4Z' },
    { d: 'M14 14H20V20H14Z' },
  ],
  list: [{ d: 'M5 6H19' }, { d: 'M5 12H19' }, { d: 'M5 18H19' }],
  pencil: [{ d: 'M3 21H7L18 10L14 6L3 17V21Z', fill: true }, { d: 'M13 7L17 11' }],
  trash: [
    { d: 'M3 6H21' },
    { d: 'M8 6V4H16V6' },
    { d: 'M19 6L18 20H6L5 6' },
    { d: 'M10 11V17' },
    { d: 'M14 11V17' },
  ],
  'chevron-up': [{ d: 'M6 15L12 9L18 15' }],
  'chevron-down': [{ d: 'M6 9L12 15L18 9' }],
  check: [{ d: 'M5 13L9 17L19 7' }],
  back: [{ d: 'M15 18L9 12L15 6' }],
  'sound-on': [
    { d: 'M11 5L6 9H2V15H6L11 19Z', fill: true },
    { d: 'M15 9.5C16.5 11 16.5 13 15 14.5' },
    { d: 'M17.5 7C20 9.5 20 14.5 17.5 17' },
  ],
  'sound-off': [
    { d: 'M11 5L6 9H2V15H6L11 19Z', fill: true },
    { d: 'M16 9L22 15' },
    { d: 'M22 9L16 15' },
  ],
  'bulb-on': [
    { d: 'M12 2C8.7 2 6 4.7 6 8C6 10.2 7.1 12.1 8.8 13.2V16H15.2V13.2C16.9 12.1 18 10.2 18 8C18 4.7 15.3 2 12 2Z' },
    { d: 'M9 20H15' },
    { d: 'M10 22H14' },
  ],
  'bulb-off': [
    { d: 'M12 2C8.7 2 6 4.7 6 8C6 10.2 7.1 12.1 8.8 13.2V16H15.2V13.2C16.9 12.1 18 10.2 18 8C18 4.7 15.3 2 12 2Z' },
    { d: 'M9 20H15' },
    { d: 'M10 22H14' },
    { d: 'M5 5L19 19' },
  ],
};

export type { IconName };

export const Icon = ({ name, size = 20 }: { name: IconName; size?: number }) => {
  const paths = ICON_PATHS[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths.map((path, idx) => (
        <path key={`${name}-${idx}`} d={path.d} fill={path.fill ? 'currentColor' : 'none'} />
      ))}
    </svg>
  );
};
