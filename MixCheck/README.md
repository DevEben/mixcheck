# MixCheck · Did checkout really improve?

All three stores went from 72/120 to 84/120 successful checkouts. An agent comparing the totals would tell all three teams the same story. Ask a more precise question. **Would completion still have improved at the original channel mix?**

Open [index.html](index.html) locally. Select a store and move the slider to 50%. No network, signup or model needed. All data is synthetic.

| Store | Card | Transfer | Later rate at original mix | Verdict |
|---|---|---|---|---|
| Lagoon | 54/60 → 80/100 | 18/60 → 4/20 | 50% | Declined 10 points |
| Bridge | 54/60 → 57/60 | 18/60 → 27/60 | 70% | Improved 10 points |
| Island | 54/60 → 84/120 | 18/60 → 0/0 | 35%–85% | Unknown |

**Lagoon is Simpson’s paradox.** Both rates fell 10 points. Holding the later rates fixed, shifting traffic toward cards added 20 points. The dashboard correctly shows a 10-point gain. It cannot tell you that either channel improved.

**Island measures restraint.** A blank transfer row cannot be interpreted as zero successful transfers out of a positive sample. Half of 70% plus half of an unknown rate between 0 and 100% gives a range straddling 60%. These are logical bounds, not confidence intervals. The protocol describes observed samples and makes no causal claim.

## Reproduce in a clean folder

Start at the repository root with Node 24 and npm on a filesystem that supports hard links. If you are already in the folder containing `package.json`, skip the first command. Dependency installation needs internet. The replay runs locally.

~~~sh
cd MixCheck
npm ci --ignore-scripts --no-audit --no-fund
npm test
~~~

The twelve tests include an exact fractional tie, changing channel shares, invalid inputs and missing evidence. The runner also checks viewer consistency, verifies the saved receipt, mounts files.v5 with the policy, searches for checkout through MCP, checks the result root, retrieves all four objects via knolo_get and compares them to cards/. It computes the verdicts from those retrieved counts. Finally it exports, verifies and cites a fresh receipt and checks that verification rejects an altered image copy. Scratch output stays under work/.

### Independent receipt check

~~~sh
npx --no-install knolo receipt verify checkout.json --pack files.v5
npx --no-install knolo receipt cite checkout.json --pack files.v5
~~~

See [verify.json](verify.json) and [citation.json](citation.json) for exact outputs. The receipt checks the retrieval against a pinned image. The separate arithmetic is inspectable in engine.mjs. Neither establishes that real-world transactions occurred. The offline viewer is an illustration and does not run Knolo.

### Reuse

Pass rows of [channel, earlier successes, earlier attempts, later successes, later attempts] to compare in engine.mjs. Use one per channel with identical definitions across periods. The descriptive rate difference uses earlier weights and exact integer comparisons. A new channel gets zero baseline weight. Check for missing channels before interpreting results. Upstream aggregation must enforce unique checkouts and complete outcomes. The program cannot detect duplicates within aggregate counts.

Run npm run build to build a separate V5 image from the four Markdown cards into work/build. Only the files scope is populated. The replay uses the shipped image so changes to source cards will fail comparison. A rebuilt image can have a different pin. Regenerate proofs before distributing a changed pack. Run node viewer.mjs to refresh the offline page. The slider supports two channels including card, in either order. Other configurations show the comparison without a slider.

### Provenance

Original synthetic counts, protocol, code and viewer released under Apache-2.0. AI assistance from OpenAI Codex was used to create and test the pack. Dependencies retain their own licenses. Prepared for [Knolo #294, Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294).
