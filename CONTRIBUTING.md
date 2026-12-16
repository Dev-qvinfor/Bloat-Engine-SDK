# Contributing an architecture

1. Check `general.architecture` in the GGUF metadata. If that ID already exists, describe the incompatibility in an issue before adding another profile.
2. Add a JSON profile under `architectures/`. Use [the schema](architecture.schema.json) and an existing profile as references.
3. Run `node validate.mjs` and `node --test profile.test.mjs`, then open a pull request.

Include the public model link, the exact GGUF filename or quantization, and metadata that explains your settings. If you have reference output, include a short prompt and the expected response or token IDs so maintainers can check the profile against the model.

For an [MoE profile](README.md#mixture-of-experts-moe), include the total and active expert counts, routing and normalization settings, and the tensor names and shapes from one representative block. Indicate whether a shared expert is present. For a dual-use architecture ID, include a dense example too if available.

Submit profile data and small text references. Link to public model weights instead of attaching them. Keep credentials and private files out of the pull request.

Maintainers check accepted profiles with representative models before including them in a release. The engine builds the catalog from reviewed JSON and keeps the executable inference code in the app distribution.
