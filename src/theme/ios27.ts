/**
 * Design von iOS 27 (Liquid Glass) für die iOS-App: https://github.com/webview-native-ui/ionic-theme-ios27
 * Wird in main.tsx nur in der App geladen; die Web-App behält Ionics bisherigen iOS-Stil und lädt davon nichts.
 * Die Dunkel-Palette von Ionic steht schon in main.tsx, darum hier die Einzeldateien statt «styles/system.css».
 */
import '@rdlabo/ionic-theme-ios27/dist/css/default-variables.css'
import '@rdlabo/ionic-theme-ios27/dist/css/ionic-theme-ios27.css'
import '@rdlabo/ionic-theme-ios27/dist/css/ionic-theme-ios27-dark-system.css'
import './ios27.css'

export { ios27ThemeConfig, registerSegmentEffect, registerTabBarEffect, supportSeachbarCancelButtonIcon } from '@rdlabo/ionic-theme-ios27'
