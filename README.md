# MixCheck

**Would checkout completion still have improved if the share of card payments had stayed the same?** Three synthetic stores each went from 60% to 70%. Only one store has evidence of improvement at the original payment mix.

| Store | Later completion at the original mix | Can the agent claim improvement? |
| --- | --- | --- |
| Lagoon | 50% | No. Both payment channels lost 10 percentage points. |
| Bridge | 70% | Yes. Both channels improved. |
| Island | 35% to 85% | Abstain. There were no later transfer observations. |

Download and extract the [repository ZIP](https://github.com/DevEben/mixcheck/archive/refs/heads/main.zip). Open [MixCheck/index.html](MixCheck/index.html) locally. Switch between **Original mix** and **Observed mix** for each store. The viewer works offline.

## Reproduce the evidence

From the repository root, use Node.js 24, npm and a filesystem supporting hard links. Installation needs internet. The replay runs locally.

```sh
cd MixCheck
npm ci --ignore-scripts --no-audit --no-fund
npm test
node replay.mjs --claim island IMPROVED
```

Expect 20 passing tests, the viewer check and an MCP replay ending in `Fresh receipt verified. Altered copy rejected.` The final command returns [this JSON answer](MixCheck/island-answer.json) with the two source IDs, bounds and citation. Change `island` to `lagoon` or `bridge` to test the same claim against different evidence.

The Knolo receipt verifies retrieval. The [calculation](MixCheck/engine.mjs) and [decision rule](MixCheck/cards/decision.md) explain the answer. These examples describe synthetic samples and make no causal claims.

## Knolo Lane 3

[Submission](https://github.com/HiveForensics-AI/knolo-core/issues/294#issuecomment-8150234489) · [Guide](MixCheck/README.md) · [Pack pin and verification](MixCheck/verify.json) · [Citation](MixCheck/citation.json) · [Apache-2.0](MixCheck/LICENSE)

Created and tested with OpenAI Codex assistance.
