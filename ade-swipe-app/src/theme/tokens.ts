export const colors = {
  bg: { 0: '#0B0C10', 1: '#0F1115', 2: '#111827' },
  accent: { techno: '#00E6FF', hard: '#FF2DF0', dnb: '#B6FF2E', gradient: ['#FF2DF0', '#00E6FF'] as const },
  glass: { bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.12)', 'bg-opacity-25': 'rgba(255,255,255,0.25)', 'border-opacity-50': 'rgba(255,255,255,0.50)' },
};

export const radii = { xl: 24, '2xl': 32 } as const;

export const motion = {
  curve: 'cubic-bezier(0.16,1,0.3,1)',
  dur: { short: 180, medium: 260, long: 420 },
};


