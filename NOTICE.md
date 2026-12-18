# Credits and terms

InkMath 0.4 includes **ink2latex R3** by Kazi Abu Rousan. The [original weights](https://github.com/aburousan/ink2latex/releases/tag/v1.0) are distributed unchanged for **noncommercial use** under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The training data include [MathWriting](https://arxiv.org/abs/2404.10690) by Gervais et al., Google Research / Google LLC (2024). Credit the authors and license adaptations of the weights under the same terms.

- [Model provenance](src/recognizer/DATA.md) and [weights notice](src/recognizer/WEIGHTS_LICENSE.md) are upstream documents. References to training samples in those documents describe the upstream project.
- [Feature extraction](src/recognizer/features.mjs) is adapted under the [MIT license](src/recognizer/LICENSE-MIT) with input length and scale guards.
- [ONNX Runtime](src/recognizer/ORT-LICENSE.txt) and [third-party notices](src/recognizer/ORT-ThirdPartyNotices.txt).
- Electron, Chromium, KaTeX, Lucide, Inter and Caveat retain their respective licenses. See the packaged notices and the individual dependencies.
- UI design used [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky, CC BY 4.0.

No additional license is granted here for the original InkMath source code. Third-party terms apply to their respective components.
