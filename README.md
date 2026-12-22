# Vector Space Lab

Interactive, client-side visualizations of linear algebra and the ML methods built on it.
React + TypeScript + Vite, rendered with Three.js through `@react-three/fiber` / `drei`.
The math uses `ml-matrix` (EVD, SVD, QR, inverse, covariance) and `mathjs` (expression parsing, symbolic derivatives).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production bundle in dist/
```

## Modules

| Group | Module | What you can do |
|---|---|---|
| Playground | **Vector Space Sandbox** | Switch 2D / 3D / nD→3D. Edit A and vectors, scrub `t` for `A_t = (1−t)I + tA`, toggle î ĵ k̂. In nD: rotate a 4–6D hypercube or hypersphere through higher planes, then project (perspective divide) or slice. In Product mode: Falk scheme with row × column highlight, shape check for AB, AᵀB, ABᵀ and BᵀAᵀ, and AB rebuilt from column × row layers. |
| Foundations | **Dot product & projection** | Drag x and watch its shadow on y: `xᵀy`, lengths, angle, cosine similarity, perpendicular remainder. Hyperplane mode: `uᵀx = d` as a line or plane, signed distance and side of a point x₀. |
| | **Linear systems & rank** | Edit `(A \| b)` in 2D or 3D. Row picture: lines/planes and their common point, line or nothing. Column picture: can b be mixed from the columns, else the closest point `Ax̂`. Ranks and the case table from the slides. |
| | **Determinants** | Unit square/cube → parallelogram/parallelepiped; live `det`, orientation flip, collapse to plane/line at rank deficiency. Sarrus mode steps through the six signed diagonal products and swaps rows. Gaussian mode maps the unit disk to an ellipse and connects its area to density and QDA. |
| | **Eigen** | Ring of test vectors, invariant eigen-lines, draggable probe that snaps green when `Av = λv`. Includes both deck 02 examples. Handles complex and defective cases. Step through normalized power iteration or compare projected variances on the covariance ellipse. |
| | **Diagonalization & Powers** | Step through the change of basis, scaling and return. Trace repeated applications, check the spectral sum and explore shear and rotation. |
| | **Quadratic forms** | `xᵀAx` with `A = QΛQᵀ` driven by λ₁, λ₂, θ. Bowl, saddle, valley and cap, with level sets and eigen-curves. Edit B to test `‖Bx‖²` or split A into symmetric and skew-symmetric parts. Sphere a cloud to measure Mahalanobis distance and vary the Ridge penalty to see the condition number change. |
| | **Optimization** | Type any `f(x,y)`; mathjs differentiates it symbolically. Tangent plane (Jacobian linearization), ±∇f, and GD with momentum. Click the surface to set the start. Compare two coordinate slices and their tangent slopes. |
| Classical ML | **Regression** | `y ∈ ℝ³` projected onto `C(X)`. ŷ, orthogonal residual, β-combination, plus the same fit in data space. Trace individual derivatives to the normal equations, duplicate a column and recover the unpenalized intercept. Change one target through the hat matrix, drag a high-leverage observation and compare VIF, standard errors and the joint confidence ellipse. Build features, step through Gram–Schmidt and compare mean and prediction intervals with linked residuals. |
| | **Ridge regression** | Edit two features and a response, trace the minimum from OLS to Ridge and compare the loss surface, RSS contours, constraint disk, eigenvalues and effective degrees of freedom. |
| | **Bias & variance** | Overlay polynomial fits, decompose prediction risk and inspect held-out rows. Compare leave-one-out refits with the shortcut, expose feature leakage on pure noise and evaluate three subset searches with nested cross-validation. |
| | **Bootstrap** | Resample points with replacement, inspect multiplicities and build histograms of means, medians and slopes. Compare standard errors and overlay regression lines. |
| | **PCA** | 3D Gaussian cloud, interactive 2D direction with projected scores and variance, four-observation covariance exercise, selectable divisors, unit scaling, standardization, covariance eigenvectors, 2σ ellipsoid, animated projection onto the top-k PCs, spectral sum, eigenvector weights, orthogonal second component, scree and cumulative curves, reconstruction error against a tilted line or plane. |
| | **SVM** | Click-to-add points, SMO-trained soft margin (linear / RBF), support vectors, margins. Kernel mode lifts rings with `φ = (x, y, x²+y²)`. |
| | **GMM & EM** | Step/run EM in 2D or 3D. Covariance ellipses/ellipsoids ease between iterations; log-likelihood trace. |
| Neural Networks | **NN training** | A 2→3→1 (or 2→8→3→1) tanh MLP trains live. Scrub `t` to morph the input plane into hidden space, where a plane separates the classes. |
| | **ResNet** | Plain vs residual stacks on 24 inputs: signal collapse vs preservation, plus SVD-based gradient norms ‖∂x_L/∂x_ℓ‖ per layer. |
| | **Attention** | Token embeddings in 3D, softmax(QKᵀ/√d τ) weights, rotated `W_Q`, temperature, causal mask, positional encoding, heatmap. |

## Layout

```
src/
  components/  Stage (unified ortho/persp camera), three.tsx (Arrow, Grid, Surface, Dots…), controls.tsx (glass panel, sliders, MatrixInput…), ui/ (shadcn-style)
  lib/         math.ts, contour.ts (marching squares), svm.ts (SMO), gmm.ts (EM), mlp.ts (backprop + Adam), data.ts
  modules/     one file per visualization (lazy-loaded)
```

Matrix cells: drag horizontally to scrub, or click to type a mathjs expression such as `cos(pi/4)`.

## Languages

English and German. Switch with **EN | DE** at the bottom of the sidebar, or open a link with `?lang=de`.
The choice is saved in `localStorage`; without one, the browser language decides.
All text lives in `src/i18n/en.ts` and `src/i18n/de.ts`. `de` has the type of `en`, so a missing German key fails the type check.

**Numbers keep the decimal point in German too** (`1.50`, not `1,50`). This is deliberate: matrix cells are parsed with mathjs, which only understands `.`, and showing a comma while requiring a point for input would be confusing.

The Attention module keeps its English example sentence in German, because its embeddings are hand-placed for English words.
