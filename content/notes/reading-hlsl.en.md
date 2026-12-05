+++
title = "Reading HLSL declarations and instructions"
description = "Inspect shader inputs and low-level instructions in a pinned version of the Python HLSL reader."
label = "Graphics tooling"
series = "Production tools"
date = "2025-02-08"
date_label = "8 Feb 2025 · Code commit"
archive_image = "/assets/gallery/hlsl-instruction.webp"
archive_image_credit = "Illustrated from the TechArtTools e8837fd rewrite rule"
topics = ["shaders", "python", "tools", "open-source"]
+++

There are two questions to ask when debugging a shader. Where do its inputs come from? What does a particular instruction do with them? The HLSL reader in TechArtTools gives each question a separate step. The examples below refer to the [8 February 2025 commit](https://github.com/Hikohikoyan/TechArtTools/commit/e8837fdb44ee325bdaa65f65630557b6b2cfae70).

## Find the inputs

The Python script matches `cbuffer`, `sampler` and `struct` declarations in the input text and collects the unique matches. This gives you a place to start when tracing what comes from a constant buffer or how a texture is sampled. [See the declaration extraction](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/ShaderReader/ReadHLSL.py#L14-L21).

## Read an instruction

The script rewrites `rcp(x)` as `1 / x` and `rsqrt(x)` as `1 / sqrt(x)`. It also annotates lines containing terms such as `Sample` or `Load` so texture reads are easier to spot. The output is for inspection. Compiled output and numerical behavior can be verified in the shader environment. [See the rewrite rules](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/ShaderReader/ReadHLSL.py#L81-L99).

![An example of a shader instruction rewritten by the reader](/assets/gallery/hlsl-instruction.webp)

*Illustrated from the rewrite rule in the public commit.*
