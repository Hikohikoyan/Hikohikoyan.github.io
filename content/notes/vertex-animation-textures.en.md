+++
title = "Bake motion into vertex animation textures"
description = "How vertex animation textures store simulated motion and why changing topology changes the bake."
label = "Technical article"
series = "Simulation and rendering"
date = "2024-04-26"
date_label = "April 2024 · Notebook record"
topics = ["shaders", "animation", "simulation"]
+++

Vertex animation textures let a shader reconstruct a simulated mesh from a texture and a frame number. The bake turns motion into indexed data. For a fixed mesh, the two indices are the vertex and the frame.

## Address one vertex at a time

Lay vertices out across each texture row and advance by the number of rows reserved for a frame. Sample the center of the texel, with the correct orientation for the export and import formats. If positions are normalized into a bounded range, save that range with the clip so the shader can decode it.

## Separate fixed and changing topology

A cloth mesh can often keep its original triangle list throughout the clip. A fluid mesh may gain or lose faces as it moves. One simplified bake reserves enough triangle slots for the largest frame and collapses unused slots at each sample. The extra slots cost texture storage and provide no reliable vertex correspondence between two frames.

## Check a difficult frame

Compare reconstructed positions and lighting with the source at a frame with sharp motion or changing silhouette. A fixed-topology clip can interpolate known vertex correspondences. With changing topology, avoid interpolating slots that represent unrelated surfaces.
