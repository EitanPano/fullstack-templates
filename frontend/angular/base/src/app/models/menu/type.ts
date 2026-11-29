// One row of a dropdown menu. `labelKey` is a key of the copy table. A link navigates; an action
// and a radio run their callback; a radio is one choice of its group (`checked` marks the current).
export type MenuItem =
  | { kind: 'link'; labelKey: string; link: string }
  | { kind: 'action'; labelKey: string; run: () => void }
  | { kind: 'radio'; labelKey: string; checked: boolean; run: () => void }
