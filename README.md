# Fastest Log Secret Redactor: Mask PII & Keys

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/rinoo9/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/rinoo9/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

A make.fun bounty entry. `main.ts` (Node.js 22, standard library only)
reads the one log in `/input` (or `$MAKEFUN_INPUT_DIR`) and writes the
sanitized log to `/output` (or `$MAKEFUN_OUTPUT_DIR`), replacing, in the
brief's order:

1. API keys matching `/(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g` with `[KEY]`
2. email addresses with `[EMAIL]`
3. 16-digit card sequences matching `/\b(?:\d{4}[- ]?){3}\d{4}\b/g`
   with `[CARD]`

Every other byte is preserved exactly, including CR LF line ends, a
missing final newline, and non-ASCII text: the program works on the raw
bytes as a latin1 string, which is equivalent here because every
character the patterns name is ASCII.

The email pass is a direct scan rather than the brief's regex. The regex
backtracks at nearly every word character (greedy local part, no `@`,
give characters back), which dominates the runtime on multi-megabyte
logs. The scan finds each `@` with `indexOf`, expands over the
local-part run before it, and picks the rightmost domain dot with at
least two letters after it -- the same leftmost, non-overlapping matches
the regex produces, including the tricky cases (a key inside an email
is already gone by then, an email followed directly by a card, a second
`@`, a digit after the last domain part). The key and card patterns have
no such backtracking problem, so they stay native regex replaces.

Verified byte-for-byte against all four public examples (including the
1.8 MB practice log), twice each, and against the brief's three-replace
reference on randomized adversarial inputs.
