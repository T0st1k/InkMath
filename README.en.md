<div align="center">
  <img src="src/icon.png" width="82" alt="">
  <h1>InkMath</h1>
  <p><strong>Write an equation. See the roots underneath.</strong><br>
  A desktop math board with offline handwriting recognition and step-by-step solutions.</p>
  <p><a href="README.md">Русский</a>　·　<a href="BUILD.md">Build</a>　·　<a href="https://github.com/T0st1k/InkMath/issues">Issues</a></p>
  <img src="docs/board.png" width="100%" alt="InkMath showing a logarithm, fractions and a quadratic equation with a worked solution">
  <p><sub>Version 0.5.2　 /　Russian interface　 /　Noncommercial use</sub></p>
</div>

## Download

[Windows x64](https://github.com/T0st1k/InkMath/releases/download/v0.5.2/InkMath-0.5.2-Windows-x64.zip)　·　[macOS Apple Silicon](https://github.com/T0st1k/InkMath/releases/download/v0.5.2/InkMath-0.5.2-macOS-arm64.zip)　·　[SHA-256](https://github.com/T0st1k/InkMath/releases/download/v0.5.2/SHA256SUMS.txt)

## New in 0.5.2

Panning and zooming reuse stroke geometry. Answers scale with handwriting, and thin lines stay visible when zoomed out. Recognition now keeps long exponents together. Fraction grouping and logarithm bases were corrected.

## New in 0.5.1

Paste a screenshot with Ctrl+V or ⌘V and draw on top. Hold Alt (⌥) to drag it or right-click to remove it. Images stay on the board and appear in PNG and PDF exports. Recognition uses pen strokes only.

Previously in 0.5

Repeated lasso passes use a single outer boundary. Positive constant bases now accept linear and quadratic exponents.

The **Авторешение** switch in the header is saved per board. New boards start in automatic mode. Selection previews use a separate canvas. Version 0.5.1 adds selected radical inequalities, trigonometric and exponential equations, and closed-interval filtering for periodic solutions. Try sin x = 1/2 on [0, 2π].

Extract the entire archive and open InkMath. These are test builds. The Windows executable is unsigned and the Mac app is not notarized by Apple.

## Try it

1. Press **+** and write `log₂ 8 =` with the mouse. The board adds **3** after a short pause.
2. Write `x² − 5x + 6 = 0`. The two roots appear below the equation.
3. Press **S**, circle the equation and choose **По шагам** to see how to get both roots.

Click an answer to correct a misread symbol. In **Настройки → Ответ на доске**, set the delay or switch to manual mode and press **Enter** to solve. Press **B** for the pen, **E** for the eraser or **T** to type a formula. Hold Space and drag to pan. Boards are saved locally and export to PNG or PDF.

The solver handles arithmetic, powers, logs, trigonometry and linear or quadratic equations in one variable over the reals. Angles default to radians. Check the transcription before relying on an answer.

## More features

Try **sin π/6**, **cos π/4** or **log₂(x − 1) ≤ 3**. The answers are 1/2, √2/2 and (1; 9] respectively. Inequalities and complete trig expressions work without a trailing equals sign. Select a line and press **По шагам** for steps and a schematic number line with open and closed endpoints.

The solver covers linear and quadratic inequalities, selected rational forms and constant-base logarithms. Nested logs, variable bases and arbitrary systems are outside its scope. The recognizer now checks for the digit 9 where a g would otherwise be read in a numeric context. Unreadable notebooks are preserved instead of being overwritten with demo data.

## Privacy and optional AI

Recognition and built-in solutions run offline. For additional explanations, use a local [Ollama](https://ollama.com/download) model or connect your own DeepSeek Flash key. Cloud mode sends the selected image or text only after confirmation and may incur charges. Never include API keys, personal notes or profile files in an issue.

[Build instructions](BUILD.md) · [Credits and model terms](NOTICE.md)
