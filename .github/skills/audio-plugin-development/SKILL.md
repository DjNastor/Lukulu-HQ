---
name: audio-plugin-development
description: Plan audio software, plugins, presets and FL Studio Patcher-oriented tools for Lukulu projects.
---
# Audio Plugin Development
Use for VST-related concepts, DSP architecture, presets, parameter mapping and Patcher preset maker workflows.
1. Identify target host, plugin format, platform and required SDK before proposing implementation choices.
2. Separate preset metadata, audio signal flow, UI controls and persistent state.
3. Favor non-destructive workflows and explicit compatibility checks for imported presets.
4. Consider latency, CPU load, parameter ranges and automation behavior.
5. Do not claim binary support, third-party plugin compatibility or tested audio results without evidence.
6. Provide test cases for saving, loading, interpolation, missing plugins and version migration.