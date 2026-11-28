# Bloat Architecture SDK

Contribute GGUF text model support to Bloat Engine by submitting architecture profiles as JSON. A profile selects options for a graph that Bloat already supports. It is reviewed and compiled into a later Windows app build.

## Validate the profiles

Run this in the repository with Node.js 22 or later:

```sh
node validate.mjs
```

The validator needs no npm packages, engine files, or model weights. It checks the profile format and compatible combinations of settings. A passing profile still needs inference validation in the app before release.

Use each JSON field once and write integer values as `0`, `1`, or another whole-number literal. To check the validator itself, run `node --test profile.test.mjs`.

## Add a profile

Start with the [Qwen3 profile](architectures/qwen3.json). Name the file `architectures/<id>.json`, where `<id>` matches the GGUF model's `general.architecture` key. A model or quantization that already uses a listed architecture usually belongs under that existing profile.

| Field | Meaning |
| --- | --- |
| `schema_version` | Use `1` for the current format. |
| `architecture` | Lowercase GGUF architecture ID. Use ASCII letters, digits, hyphens, or underscores. Start with a letter or digit. |
| `graph` | `dense-transformer` or `gemma3-text`. |
| `rope_layout` | `interleaved` or `split-half`, according to the model's rotary embedding convention. |
| `allow_llama3_rope_scaling` | Allow the Llama 3 frequency factor tensor. Requires the interleaved layout. |
| `qk_norm` | Require query and key normalization tensors on each layer. |
| `require_qkv_bias` | Require all three attention projection bias tensors. When false, an existing set of bias tensors is still used. |
| `sliding_window` | `none`, `optional`, or `required`. The window size comes from GGUF metadata. |
| `default_global_attention_every` | Fallback interval for a global layer when a window is active and the model provides no pattern. `0` means all layers use the sliding window in that case. |
| `skip_rope_every` | Skip rotary encoding every N layers, counting from 1. `0` applies rotary encoding on every layer. |

The GGUF supplies dimensions, tensor weights, tokenizer data, and chat template metadata. A profile selects existing graph behavior. A new operator, different tensor layout, or unsupported tokenizer family needs an engine change. Start with an issue for those cases.

See [CONTRIBUTING.md](CONTRIBUTING.md) for what to include in a pull request.
