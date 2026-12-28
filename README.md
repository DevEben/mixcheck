# MixCheck

Three stores went from 60% to 70% checkout completion. Would they still have improved if the split between cards and transfers had stayed the same?

Download and extract the repository, then open [MixCheck/index.html](MixCheck/index.html) in your browser. Move Lagoon’s card share to 50% and compare it with Bridge and Island. The demo works offline.

## Run the tests and verify the Knolo receipt

Start in the repository root with Node.js 24 and npm on a filesystem that supports hard links.

```sh
cd MixCheck
npm ci --ignore-scripts --no-audit --no-fund
npm test
```

Expect 12 passing tests followed by the viewer check and MCP replay. The final message should read `Fresh receipt verified. Altered copy rejected.`

See the [pack documentation](MixCheck/README.md) for the calculations, [verification output](MixCheck/verify.json), [citation](MixCheck/citation.json), and [Apache-2.0 license](MixCheck/LICENSE).
