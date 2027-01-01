import type { CapacitorConfig } from '@capacitor/cli'

// iOS-App: Anleitung in README.md («iOS-App»). Die appId ist ab dem ersten App-Store-Upload fest.
const config: CapacitorConfig = {
  appId: 'app.littlefootnotes.default',
  appName: 'Little Footnotes',
  webDir: 'dist',
  backgroundColor: '#fbf3e4',
  ios: {
    // Ionic berücksichtigt Kerbe und Home-Balken selbst (safe-area-inset)
    contentInset: 'never',
  },
  plugins: {
    // Dialoge rücken über die Tastatur, ohne die ganze Seite zu verkleinern
    Keyboard: { resize: 'ionic' },
  },
}

export default config
