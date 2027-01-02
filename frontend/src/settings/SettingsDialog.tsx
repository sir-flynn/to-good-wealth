import { type SettingsProps, SettingsSheet } from './SettingsSheet'
import { WorldChoice } from './WorldChoice'

export const SettingsDialog = (props: SettingsProps) => <SettingsSheet {...props}><WorldChoice /></SettingsSheet>
