+++
title = "From Unreal Material Parameters to Unity Shader Files"
description = "A source walkthrough of the public TechArtTools converter, from copied node fields to two Unity outputs that can be inspected separately."
label = "GitHub technical note"
series = "TechArtTools · Shader tooling"
date = "2025-02-08"
date_label = "8 Feb 2025 · Public converter revision"
topics = ["unreal", "shaders", "materials", "tools", "python", "open-source"]
+++

## Start with the copied fields

The TechArtTools README describes a converter that starts from Unreal’s copied Material Editor graph. The published filter also reads a separate HLSL input. It keeps the selected node fields, adds a separator and appends the selected shader lines. This intermediate file gives the next stage a fixed place to find each input. It preserves a limited set of fields from the source text.

## Follow one parameter to two files

The generator combines a parameter’s name, default and related metadata into a record. The same record contributes to two destinations. `gen.shader` receives a ShaderLab property entry for the material-facing controls. `gen.cginc` receives a declaration for the shader code. The public type map, for example, uses a `2D` property for a texture and `sampler2D` in the include. The texture default can come from the sampler type or fall back to white.

Separately, selected Unreal material expressions are rewritten through a string-replacement table and placed in a function that populates the fragment and shading context. The generated pass in the public revision uses `ForwardBase`. Matching declarations gives a place to begin review. Lighting behavior still depends on the pass, included functions, shader keywords and engine inputs.

## Inspect the output in order

With a simple example, first compare one property in ShaderLab with its declaration in the include. Then check what the engine actually binds. Finally, compare a controlled render at default values before changing a parameter. That sequence helps locate a discrepancy at the emitter, at binding time or in the shading calculation.

[Converter README at the source revision](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/README.md) · [Material Graph filter](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/ShaderCodeConvertor/UnrealMaterialGraphFilter.py#L81-L120) · [Property and include formats](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/ShaderCodeConvertor/UnityShaderGenerator.py#L131-L258)
