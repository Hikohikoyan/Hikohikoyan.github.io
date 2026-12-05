+++
title = "Auditing CAD candidates from public receipts"
description = "What a document-to-solid screening study can disclose, and what a reader can verify from its recorded evidence."
label = "GitHub technical note"
series = "Research reproducibility"
date = "2026-12-05"
date_label = "Dec 2026 · Public artifact review"
topics = ["cad", "geometry", "data", "reproducibility", "open-source"]
+++

A drawing can name an object and give its dimensions while still leaving several plausible solids in a STEP assembly. In Hard-CAD, we tested a narrow question first. Given a dimension tuple with explicit units, how many imported solids have compatible bounding-box extents? I worked on the study methodology and validation with Jiayao Zhang, who implemented the replay. [Published paper and contribution statement](https://doi.org/10.1016/j.cag.2026.104824)

## Keep the screening denominator visible

The public protocol describes 22 document cases and 2,086 imported solid occurrences. Thirteen documents had an explicit-unit tuple suitable for screening. Their associated STEP files supplied 1,576 occurrences. Eight cases retained unresolved units and one lacked a target tuple. Counting dimensions individually would turn 13 targets into an apparent sample of 39 and hide which dimensions belonged together. [Entity-screen study record](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/entity_screen/README.md)

## Increase the band and track what changes

The screen compares the tuples against solid extents with fixed XYZ axes and with the six axis permutations. At the 0.0001 mm numerical band and at 1% and 5%, no tuple found a candidate even when axes could be permuted. At 10%, one tuple had one candidate under a permutation. The fixed-axis version found none at any reported band. These bands describe sensitivity. The 10% candidate still needs entity and frame evidence before any geometry can be measured against a requirement. [Recorded screening outcomes](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/entity_screen/README.md)

## Audit the record at the level it supports

The verifier is designed to check SHA-256 identities for the protocol and recorded output, compare the ordered case list, and recompute summary counts from recorded rows. Its result distinguishes checking those rows from making new measurements. The linked revision contains the replay source and the published summary. Running the verifier also requires companion protocol and result files that are absent from that revision. [Pinned replay source](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/entity_screen/replay.py)
