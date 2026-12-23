import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.screwmaster.game',
  appName: 'Screw Master',
  webDir: 'dist',
  backgroundColor: '#2a1a12',
  ios: { contentInset: 'never', scrollEnabled: false },
}

export default config
