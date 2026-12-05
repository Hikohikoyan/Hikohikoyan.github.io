+++
title = "What a JSON fence changed in a CAD evaluation"
description = "A controlled Hard-CAD comparison holds model responses fixed and changes how the interface accepts them."
label = "GitHub technical note"
series = "Research reproducibility"
date = "2026-12-05"
date_label = "Dec 2026 · Public artifact review"
topics = ["cad", "data", "interfaces", "reproducibility", "open-source"]
+++

When an interface rejects a model response, every item inside can disappear from the evaluation before its content is checked. Our Hard-CAD proposal experiment makes that failure mode visible. We used 30 template descriptions with explicit part indices, coordinates and units. The authored recipes contained 61 reference cut operations. [Published experiment description](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/contract_proposals/README.md)

## Hold the responses fixed

The strict JSON path accepted 22 of 30 responses and matched 41 of the 61 reference operations. Eight entire responses were rejected. We kept all 61 reference operations in the recall denominator. We left full-cohort precision unavailable because the rejected responses did not provide a verified proposal count.

A post-hoc decoder removed one complete outer JSON code fence. It reused the recorded responses without a fresh inference or field correction. In this controlled set, the decoded path matched 61 of 61 reference operations. The comparison measures sensitivity to a response-format rule on a designed set of briefs. Generalizing to unfamiliar prose would require a separate evaluation. [Frozen comparison and scope](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/contract_proposals/README.md)

## Follow the effect into the measurement layer

The downstream records covered 99 archived CAD endpoints. Under strict parsing, proposals covered 119 of 169 applicable requirement instances. The other 50 were unavailable to that path. After decoding, the stored comparison covered 169 of 169 applicable local verdicts. The study also kept non-applicable endpoints and failed Boolean measurements as separate categories. Without those categories, an interface rejection and a failed geometric condition could end up in the same bucket. [Downstream counts and exclusions](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/contract_proposals/README.md)

## Check identity before recomputing a total

The verifier authored by Jiayao Zhang pins protocol and result files, rebuilds the prompts from the recipes, and compares recorded aggregates against individual cases. It also checks that the decoded branch identifies the same responses as the strict branch. The linked revision lets readers inspect the verifier. Executing it requires companion protocol and result files that are absent from that revision. [Pinned verification source](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/contract_proposals/replay.py) · [Paper and contribution statement](https://doi.org/10.1016/j.cag.2026.104824)
