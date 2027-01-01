import type { ComponentProps } from 'react'
import { CODE_LENGTH } from '../net/invite'
import styles from './CodeField.module.css'
import { Field } from './Field'

type Props = Omit<ComponentProps<typeof Field>, 'value' | 'children'> & { value: string }

/** One field that looks like a box for each letter of a code. What is typed in it is drawn in the boxes, as letters are not all as wide. */
export function CodeField({ value, ...field }: Props) {
  return (
    <Field
      {...field}
      value={value}
      className={styles.code}
      autoCapitalize="characters"
      onSelect={({ currentTarget: input }) => {
        // the next letter always goes in the next box
        const end = input.value.length
        if (input.selectionStart === input.selectionEnd && input.selectionEnd !== end) input.setSelectionRange(end, end)
      }}
    >
      <span className={styles.boxes} aria-hidden="true">
        {Array.from({ length: CODE_LENGTH }, (_, i) => <span key={i} data-letter={value[i] ?? ''} data-next={i === value.length || undefined} />)}
      </span>
    </Field>
  )
}
