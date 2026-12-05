+++
title = "Separate controls for ink strokes and outlines"
description = "A 2022 UE5 character study using anisotropic shading for strokes and depth and world normals for outlines."
label = "Technical article"
series = "Rendering and materials"
date = "2022-06-30"
date_label = "Jun 2022 · Production record"
topics = ["rendering", "shaders", "materials", "unreal"]
+++

This character study began with the direction and density of drawn lines. Strokes along the hair describe the form, while the outline separates the character from the background. Separate controls let each layer be adjusted on its own.

## Shade along the form

An anisotropic ramp controls the brush-like shading in the hair. Ambient occlusion is composited over the base color to preserve depth where strands overlap. Keeping the base color fixed makes it easier to compare whether a different ramp or direction still follows the form.

## Combine two edge signals

In post-processing, I sampled scene depth and world normals separately. Differences between neighboring depth samples identify breaks between layers. Normal changes add lines where the surface turns. More weight on depth edges gives a looser sketch. Bringing the weights closer together and increasing the sample offsets brings out finer details.

This study turned visual requirements into independent controls. The same approach informed the later multi-light study, where the first question was which shapes and strokes should survive a lighting change.

[Multi-light shading notes](/notes/stylized-lighting-balance/)
