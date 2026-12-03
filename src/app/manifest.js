export default function manifest() {
  return {
    name: 'Catampo Student Portal',
    short_name: 'Catampo',
    description: 'Classmate directory and student profile portal',
    start_url: '/',
    display: 'standalone',
    background_color: '#061539',
    theme_color: '#1d4ed8',
    icons: [
      {
        src: '/icon.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any maskable',
      },
    ],
  };
}