+++
title = "Turn a painted scene into a rendering brief"
description = "An environment study that turns contrast, shape and brushwork into choices for modeling, materials and lighting."
label = "Technical article"
series = "Rendering and materials"
date = "2023-05-04"
date_label = "May 2023 · Study record"
topics = ["rendering", "materials"]
+++

A reference image can answer questions for several parts of a scene pipeline. In this study, I broke down stylized environments by contrast, shape, depth and brushwork. Each observation suggested a different place to make a choice.

## Decide which shapes carry the composition

Start with the dominant light and dark masses. Review silhouettes and large edges before adding detail. If a shape has to carry the composition at a distance, simplify the model until that shape still reads at the intended camera scale.

## Choose what the material should express

Treat brushwork as a response to light and surface direction. The notes explored world-space normal tinting for soft color changes and roughness transitions for stronger edges. Check each material under the working light before extending the treatment to an entire scene.

## Review the whole image again

Compare the blockout and the shaded version using the same camera. Excess reflections and busy edges are easier to spot when the original focal point stays in view. Then adjust the asset, material or light responsible for the drift.

[Read the key and fill light study](/notes/stylized-lighting-balance/)
