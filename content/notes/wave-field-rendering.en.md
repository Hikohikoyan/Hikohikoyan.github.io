+++
title = "From a wave equation to three render passes"
home_title = "Wave simulation and GLSL passes"
description = "How the portfolio's interactive wave field advances a damped height grid and shades it in WebGL 2."
label = "Lab note"
series = "Real-time simulation"
date = "2026-11-30"
archive_image = "/assets/covers/wave-field.webp"
archive_image_credit = "Live WebGL capture"
topics = ["webgl", "simulation", "shaders"]
+++

This archived WebGL prototype separates simulation state from the image on screen. Tap the surface to inject a pulse. The signal spreads across the grid and encounters obstacles. A second pulse interacts with the first because both update the same height field.

## Step the height field on the GPU

The finite-difference solver advances a damped two-dimensional wave equation at 60 simulation steps per second on a 192 × 192 grid. Each cell reads its four neighbors together with its current and previous heights. A boundary layer damps outgoing waves. The two cylinders locally reflect them. Two textures alternate read and write roles.

Each RGBA8 pixel packs two signed 16-bit heights so the solver can use widely available WebGL 2 render targets. The field has finite precision and models surface waves with simplified obstacles and boundaries.

## Inspect the same field in three ways

- **Surface** displaces a 128 × 128 mesh and uses normals reconstructed by central differences. Angle-dependent reflection makes shallow slopes easier to see.
- **Height** exposes the scalar field while keeping the same camera and simulation state.
- **Normals** visualizes local surface direction. Pause to compare it with height at the same instant.

## Inspect the implementation

[Open the field solver and GLSL passes](/assets/samples/wave/wave-field.js). Look for the four-neighbor update and the height encoding. [Open the viewer source](/assets/samples/wave/wave-viewer.js) for the step scheduler, input handling and view switching.

## Reference

The official Three.js water compute example provides a reference for alternating GPU state buffers. This implementation uses its own GLSL passes, solver and scene layout for WebGL 2. [Three.js Compute Water](https://threejs.org/examples/webgpu_compute_water.html)
