declare module 'virtual:board' {
  import type { Group } from 'three'
  /** The playing board, when the tool has been given one to stand beside the towns; otherwise nothing. */
  export function raiseBoard(): Promise<Group>
}
