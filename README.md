# Bloat Architecture SDK

Contribute GGUF text model support to Bloat Engine by submitting architecture profiles as JSON. A profile selects options for a graph that Bloat already supports. It is reviewed and compiled into a later Windows app build.

## Validate the profiles

Run both checks from the repository with Node.js 22 or later.

```sh
node validate.mjs
node --test profile.test.mjs
```

The validator needs no npm packages, engine files, or model weights. It checks the profile format and compatible combinations of settings. A passing profile still needs inference validation in the app before release.

Use each JSON field once and write integer values as `0`, `1`, or another whole-number literal.

## Add a profile

Start with the [Qwen3 profile](architectures/qwen3.json). Name the file `architectures/<id>.json`, where `<id>` matches the GGUF model's `general.architecture` key. A model or quantization that already uses a listed architecture usually belongs under that existing profile.

| Field | Meaning |
| --- | --- |
| `schema_version` | Use `1` for the current format. |
| `architecture` | Lowercase GGUF architecture ID. Use ASCII letters, digits, hyphens, or underscores. Start with a letter or digit. |
| `graph` | Use `dense-transformer`, `gemma3-text`, or one of the [MoE graphs](#mixture-of-experts-moe). |
| `rope_layout` | `interleaved` or `split-half`, according to the model's rotary embedding convention. |
| `allow_llama3_rope_scaling` | Allow the Llama 3 frequency factor tensor. Requires the interleaved layout. |
| `qk_norm` | Require query and key normalization tensors on each layer. |
| `require_qkv_bias` | Require all three attention projection bias tensors. When false, an existing set of bias tensors is still used. |
| `sliding_window` | `none`, `optional`, or `required`. The window size comes from GGUF metadata. |
| `default_global_attention_every` | Fallback interval for a global layer when a window is active and the model provides no pattern. `0` means all layers use the sliding window in that case. |
| `skip_rope_every` | Skip rotary encoding every N layers, counting from 1. `0` applies rotary encoding on every layer. |

The GGUF supplies dimensions, tensor weights, tokenizer data, and chat template metadata. A profile selects existing graph behavior. A new operator, different tensor layout, or unsupported tokenizer family needs an engine change. Start with an issue for those cases.

## Mixture of experts (MoE)

Choose the example that matches the routing and tensor layout of the GGUF. The Windows CPU backend reads the expert counts from each memory-mapped model. One profile can cover multiple model sizes and quantizations.

| Graph | Example | When to use it |
| --- | --- | --- |
| `moe-transformer` | [Qwen3MoE](architectures/qwen3moe.json) | Every block has routed experts. By default, the selected expert weights sum to one. |
| `shared-expert-moe` | [Qwen2MoE](architectures/qwen2moe.json) | Every block also has a gated shared expert. By default, routed weights retain their full softmax probabilities. |
| `dense-or-moe` | [Llama and Mixtral](architectures/llama.json) | The same GGUF ID serves dense and routed models. Expert counts select the routed path, with the same normalization default as `moe-transformer`. |

For example, a Mixtral file that declares `general.architecture = llama` uses `llama.json`. For a new compatible ID, copy the closest profile, change the filename and `architecture` together, and verify the attention and rotary settings independently.

### Check the GGUF before submitting

* Read metadata under the architecture ID, for example `qwen3moe.expert_count`. Routed models need 2–512 experts and `expert_used_count` of 1–32, up to the total expert count. These values belong in the model file. Keep them out of the profile.
* Check `expert_feed_forward_length` for the expert width. It can be a scalar or one value per layer. If omitted, the loader uses `feed_forward_length` for `dense-or-moe` and divides it by the active count for the two routed-only graphs. The shared width defaults to `feed_forward_length` unless `expert_shared_feed_forward_length` specifies it.
* Use softmax routing (`expert_gating_func = 1`). A boolean `expert_weights_norm` can override the graph default. An optional `expert_weights_scale` must be finite and positive.
* Each routed block requires `blk.N.ffn_gate_inp.weight` and separate packed rank-three `ffn_gate_exps.weight`, `ffn_up_exps.weight`, and `ffn_down_exps.weight` tensors under the same block prefix. The shared graph also requires `ffn_gate_inp_shexp.weight` and the three `ffn_{gate,up,down}_shexp.weight` projections.

The current MoE path supports up to 128 layers. Grouped routing, mixed dense and routed layers within one model, fused gate/up stacks and MoE SafeTensors require additional engine support. The profile format remains version 1. Use a desktop build that recognizes the new graph names when compiling these profiles.

See [CONTRIBUTING.md](CONTRIBUTING.md) for what to include in a pull request.
