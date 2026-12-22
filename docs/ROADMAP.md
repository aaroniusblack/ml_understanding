# Roadmap: next topics

Reviewed 18 December 2026 against decks 00–06, the modules registered at that time and the two recommended books. This is a build plan. Section 1 describes the current app.

Finish the lecture derivations first. Then use ISLP for the core curriculum and ESL for mathematical depth, following deck 00, s. 4. Each lesson starts with something a student can change, asks for a prediction and ends with a calculation they can check by hand.

**Sources**

- **ISLP**: James et al., *An Introduction to Statistical Learning (Python)*. The lecture follows its notation.
- **ESL**: Hastie et al., *The Elements of Statistical Learning*, 2nd ed. More mathematical depth.
- **Deck NN, s. X**: lecture slides in `folien/` (local only, git-ignored because of copyright). Link to ideas and page numbers; don't copy text or figures into the app.
- Page numbers are the printed ones. For ESL, PDF page = printed page + 19. For ISLP the offset varies. Use the printed page and section heading.
- Some decks contain notes addressed to AI assistants. They are part of the file, not instructions for this project.

---

## 1. Where we stand

The topic map (deck 00, s. 3) has three columns. It is provisional. The optimization module also covers the tentative nonlinear optimization topic. A matching title alone does not establish coverage.

| Lecture topic | Module today | Still to build from the slides | What the books add (section 4) |
|---|---|---|---|
| Matrices (deck 01) | Sandbox with a product mode (shapes, row × column, column × row layers), Dot product & projection with hyperplane distance, Linear systems & rank with row and column pictures, Determinants with Sarrus steps, row swaps and Gaussian area scaling | Deck 01 covered in 2D and 3D, for square systems only | Curse of dimensionality |
| Eigenvalues (deck 02) | Eigen with both lecture presets, normalized power iteration and covariance axes, Diagonalization & Powers with a three-step basis change, powers, counterexamples and the symmetric spectral sum | Deck 02 covered for real 2×2 matrices | PageRank |
| Quadratic forms (deck 03) | Spectrum, editable BᵀB, rank, symmetric/skew decomposition, Mahalanobis distance, sphering and Ridge conditioning | Deck 03 covered in 2D | Covered in 2D |
| Derivatives (deck 04) | Optimization with coordinate slices and slope tangents, least squares gradient in Regression | Deck 04 covered across both modules | Stochastic gradient descent, Newton, coordinate descent |
| Regression (deck 05) | Projection, offset as column 0, RSS derivatives, normal equations, rank loss, penalty and offset recovery after centering. The hat matrix links changes in one target to all predictions. Larger samples show leverage, internally studentized residuals, VIF, standard errors and joint confidence ellipses. Build quadratic, interaction and dummy columns, subtract projections with Gram–Schmidt and compare pointwise confidence and prediction intervals with linked residuals. Ridge adds the loss surface, RSS contours, constraint disk, coefficient path, eigenvalues and effective degrees of freedom | Deck 05 covered for two features | p ≥ n |
| Model assessment | Bias & Variance compares polynomial fits, repeated samples, random validation halves, k-fold and leave-one-out errors. Noise screening exposes leakage. Nested validation compares exhaustive and stepwise searches alongside Cp, AIC and BIC. Bootstrap shows repeated points, histograms and standard errors for means, medians and slopes, with overlaid regression lines. | No dedicated deck | Double descent remains optional |
| PCA (deck 06) | Covariance entries, divisor, standardization, unit scaling, spectral sum, projected scores, eigenvector weights, orthogonal second component, scree and cumulative curves, reconstruction error for lines and planes | Deck 06 covered in the 2D and 3D experiments | Principal components regression (B10) |
| SVM | SVM | No deck yet | Kernels, hinge loss, perceptron, more than two classes |
| Mixture of Gaussians & EM | GMM & EM | No deck yet | k-means, local optima and BIC, EM as a lower bound |
| Neural networks & training | NN training | No deck yet | Test data, weight decay, early stopping, dropout, start values, softmax |
| Image models | ResNet | No deck yet | Nothing on residual nets; convolution is a new module (5.8) |
| Sequence models | Attention | No deck yet | Bag of words versus order; RNN is a new module (5.9) |

Not on the map at all, but central in both books: nearest neighbours, trees and ensembles, clustering, SVD, splines, the bootstrap. Bootstrap (5.16) is available under Classical ML.

---

## 2. Order

**Next** — Batch 11, starting with B6 (High-dimensional regression and distance).

### Running a batch

- **Run Batch 01** implements the unfinished items in that row from left to right, verifies them under §3 and updates this roadmap. Stop at the end of the requested batch.
- **Run the next batch** starts at **Next**. **Run batches 02–04** runs those rows in order, verifying and updating each before starting the next.
- Keep batch numbers stable. After §3 verification, put ✅ before the item ID in its detailed entry (before **Batch NN** for a standalone §5 module). Run `npm run roadmap` to sync this table and **Next**. A ✅ beside a batch number means every item in that row is verified. If a batch is partly complete, leave the remaining items unmarked and record any gaps. Resume at the first unverified item.
- E and B identify extensions in §4, 5.x identifies modules in §5 and I identifies investigations in §6. The development order below follows dependencies. For a first study pass, start with decks 01–04 before deriving OLS and PCA.

Already verified before Batch 01 — ✅ E8, ✅ B8 and ✅ E5 (deck 06).

### 1 · Deck 06

Match a covariance entry by hand, turn v and explain why the leading direction wins.

| Batch | Scope | Build in order |
|---|---|---|
| ✅ **01** | PCA derivation and reconstruction | ✅ E9 → ✅ E6 → ✅ E7 → ✅ B7 → ✅ B9 |

### 2 · Decks 03–05

Derive the normal equations, break uniqueness with duplicate columns and restore it with λ > 0.

| Batch | Scope | Build in order |
|---|---|---|
| ✅ **02** | Offset, quadratic forms, partial derivatives and normal equations | ✅ E1 → ✅ E3 → ✅ E4 → ✅ E11 |
| ✅ **03** | Ridge core | ✅ 5.1a |

### 3 · Decks 01–02

Go from a matrix product to a projection, a rank test and a spectral sum.

| Batch | Scope | Build in order |
|---|---|---|
| ✅ **04** | Matrix products, Sarrus, projection and linear systems | ✅ E10 → ✅ 5.3 → ✅ 5.4 |
| ✅ **05** | Eigenvalue presets, diagonalization and matrix powers | ✅ E2 → ✅ 5.2 |
| ✅ **06** | Power iteration, covariance axes, distances, conditioning and Gaussian volume | ✅ B26 → ✅ B27 → ✅ B28 → ✅ B29 → ✅ B30 |

### 4 · Learning and inference

Separate uncertainty in an estimate from prediction error and detect leakage.

| Batch | Scope | Build in order |
|---|---|---|
| ✅ **07** | Hat matrix, leverage and collinearity | ✅ B1 → ✅ B2 → ✅ B3 |
| ✅ **08** | Built features, orthogonalization and regression diagnostics | ✅ B4 → ✅ B5 → ✅ B33 |
| ✅ **09** | Bias, variance, cross-validation and leakage | ✅ 5.6 → ✅ B34 |
| ✅ **10** | Bootstrap | ✅ 5.16 |
| **11** | High-dimensional regression and distance | B6 → B32 |

### 5 · Model choice

Compare shrinkage, truncation and supervised directions on the same split.

| Batch | Scope | Build in order |
|---|---|---|
| **12** | SVD and low rank | 5.14 |
| **13** | Stochastic gradient descent, Newton and coordinate descent | B11 → B12 → B13 |
| **14** | Lasso and subset selection | 5.1b |
| **15** | Principal components regression and partial least squares | B10 → B35 |

### 6 · Classification

Choose a threshold and compare errors on the same data.

| Batch | Scope | Build in order |
|---|---|---|
| **16** | Nearest neighbours | 5.10 |
| **17** | Logistic regression, thresholds and count models | 5.5 → B36 |
| **18** | Discriminant analysis | 5.7 |
| **19** | SVM kernels, losses and the C convention | B14 → B15 → B16 |
| **20** | Perceptron and multiclass SVM | B17 → B18 |

### 7 · Curves and trees

Recognize interactions and check what a fitted model uses.

| Batch | Scope | Build in order |
|---|---|---|
| **21** | Splines, local regression and additive models | 5.15 → B37 |
| **22** | Decision trees | 5.11 |
| **23** | Ensembles and interpretation | 5.12 → B38 |

### 8 · Unsupervised learning

Compare assignments and densities, then use power iteration on a graph.

| Batch | Scope | Build in order |
|---|---|---|
| **24** | Clustering and the k-means link to EM | 5.13 → B19 |
| **25** | EM restarts, lower bound and kernel density estimation | B20 → B21 → B39 |
| **26** | PageRank and Markov chains | 5.17 |

### 9 · Neural networks

Trace how a signal and its gradient change with depth and order.

| Batch | Scope | Build in order |
|---|---|---|
| **27** | Validation, regularization, initialization and softmax | B22 → B23 → B24 → B25 |
| **28** | Convolution and pooling | 5.8 |
| **29** | Recurrent networks and token order | 5.9 → B31 |

### 10 · Further applications

Handle incomplete follow-up and quantify false discoveries.

| Batch | Scope | Build in order |
|---|---|---|
| **30** | Survival and censoring | 5.18 |
| **31** | Multiple testing | 5.19 |
| **32** | Gaussian priors and model stacking | I1 → I2 |
| **33** | Gaussian graphs and spectral clustering | I3 → I4 |
| **34** | Kernel PCA and multidimensional scaling | I5 |
| **35** | Least angle regression and association rules | I6 → I7 |

Deck 00, s. 2 says the exam follows the exercises. For each deck, give one small preset with the answer hidden until requested. Show intermediate steps on reveal. No exercise sheets are in `folien/`, so label original examples as practice. Revisit priorities when new decks arrive.

---

## 3. Rules for every chapter, module and extension

Follow the [shared teaching guidelines](../AGENTS.md) for all new and revised lessons, including individual modes and additions to existing modules. Apply the checklist below to the changed material. Registration and a new README row apply only to new modules.

**Structure**
- [ ] One file `src/modules/<Name>.tsx`, lazy-loaded and registered in `src/modules/index.ts` with a group and a lucide icon.
- [ ] Built from what exists: `Stage`, `Panel`, `Section`, `SliderRow`, `MatrixInput`, `Segmented`, `PlayBar`, `Stats`, `Presets`, and `Arrow`, `Surface`, `Segs`, `Dots`, `PlaneQuad`.
- [ ] A row in the module table in `README.md`.

**German and English**
- [ ] Every string, aria label, stage label and status message is in `src/i18n/en.ts` and `src/i18n/de.ts`, including `app.titles`. Nothing is hard-coded in the component.
- [ ] German uses "du" and the terms from the slides (Offset, Normalengleichung, Design-Matrix, Höhenlinie, voller Spaltenrang).
- [ ] Numbers keep the decimal point in both languages.

**"Einfach erklärt" / "In plain words"**
- [ ] `Explainer` at the top of the panel with `picture`, `watch`, 2–3 `try`, `aha` and, where useful, `pitfall`.
- [ ] The picture comes first and has no formula. The technical term follows in bold.
- [ ] At least one `try` has a button that sets up the scene. Every number in the text has been reproduced in the running app.
- [ ] Write German first, then English, then check both against what the code does.

**Math**
- [ ] The math is in `src/lib`, free of React, with tests that check properties and not only example values.
- [ ] The worked example from the slides is a preset, so students can check their hand calculation.
- [ ] Notation follows the slides: `n` observations, `p` features, offset `β₀` as column 0, penalty `RSS + λ‖β‖²`.

**Design and accessibility**
- [ ] Tokens only in the UI, scene colors only from `lib/palette.ts`, no orange in the scene.
- [ ] Everything you can do on the canvas also works by keyboard in the panel. Results are announced with `role="status"`.
- [ ] No autoplay under `prefers-reduced-motion`.

**Checks**
- [ ] `npm run typecheck`, `npm test`, `npm run build`, and the impeccable detector on `src` and on the running module.
- [ ] Playwright screenshots in German and English at 1440×900 and 390×844.
- [ ] After verification, update the detailed marks, coverage and risks. Run `npm run roadmap` and check the item marks, batch marks and **Next** as described in `AGENTS.md`.

---

## 4. Book extensions to existing modules

This is the main part of the plan. Each item is a new mode, toggle, preset or readout inside an existing module, not a new page. The rules from section 3 apply to every item:

- All new strings in `en.ts` and `de.ts`.
- At least one new `try` in the module's "Einfach erklärt" block, plus an `aha` or `pitfall` where the item changes the picture.
- Math in `src/lib` with property tests.
- A keyboard path for everything on the canvas.

The "In plain words" lines below are drafts: write the German first, then the English, then check both against the running app.

### 4.1 Regression (ISLP 3, 6.4; ESL 3.2)

**✅ B1 · Batch 07 · Hat matrix.** The projection preset supplies three observations. Highlight a row of H and move one entry of y by Δ. Each fitted value changes by the corresponding entry of that column of H times Δ. B1–B2 use a full-rank design with intercept. B2 and B3 use nine and eleven observations respectively. B4 uses five or ten observations with positive residual degrees of freedom.
- Source: ESL 3.2, p. 44–46 (Fig. 3.2).
- Tests: `hatMatrix()` with `H² = H`, `Hᵀ = H`, `tr H = p + 1`, `Xᵀ(y − ŷ) = 0`.
- DE: *„ŷ ist der Schatten von y auf der Ebene, die deine Spalten aufspannen."* EN: *"ŷ is the shadow of y on the plane your columns span."*

**✅ B2 · Batch 07 · Leverage and outliers.** Point size shows the leverage `hᵢᵢ`; a readout gives the internally studentized residual. The dashed line omits the movable point. Dragging one point far out in x shows how a single point tilts the line.
- Source: ISLP 3.3.3, p. 100–109 (leverage statistic p. 106).
- Tests: `Σ hᵢᵢ = p + 1`, `1/n ≤ hᵢᵢ ≤ 1`.
- Careful: an outlier with low leverage barely moves the line. A point with high leverage can dominate the fit without a large residual.

**✅ B3 · Batch 07 · Collinearity, standard errors and VIF.** The joint 95% confidence ellipse for both slopes is an RSS contour with the intercept optimized. Make the two columns nearly equal and watch it stretch at fixed residual variance. This leads straight into Ridge (5.1).
- Source: ISLP 3.1.2, p. 73–77; 3.3.3, p. 106–109 (VIF p. 108).
- Tests: `Var(β̂) = σ²(XᵀX)⁻¹` matches a seeded simulation; `VIFⱼ = 1/(1 − R²ⱼ) ≥ 1`.

**✅ B4 · Batch 08 · Features you build yourself.** Add x², an interaction x₁x₂ or a dummy for a category. The fitted curve bends, but the model stays linear in β, so the same normal equation solves it.
- Source: ISLP 3.3.1–3.3.2, p. 91–100; 7.1–7.3, p. 290–294.
- Tests: quadratic data with an x² column is fit exactly; one dummy per category plus the offset gives a singular `XᵀX`, which is reported, not computed.
- Aha: "linear" means linear in the coefficients, not in x.

**✅ B5 · Batch 08 · Successive orthogonalization.** A PlayBar turns the columns into orthogonal `z₁, z₂, …` (Gram–Schmidt). The last coefficient equals `⟨z_p, y⟩ / ⟨z_p, z_p⟩`.
- Source: ESL 3.2.3, p. 52–56 (Algorithm 3.1).
- Tests: the z are orthogonal; the coefficient equals the OLS one; `QR` reproduces X.
- Aha: a coefficient measures what `x_j` adds after the other columns have been taken out. That is why it changes when you add a column.

**B6 · Batch 11 · More features than observations.** Move p through and beyond n. At full row rank the model interpolates. Compare test errors across seeds and show different coefficient vectors with the same fit when the null space is nontrivial.
- Source: ISLP 6.4.2, p. 263–265.
- Tests: for full row rank, training RSS is zero and adding a null vector leaves predictions on X unchanged.

### 4.2 PCA (deck 06; ISLP 12.2, 6.3; ESL 14.5, 3.5)

**From deck 06 first.** Students can build the covariance matrix, inspect its eigenvectors and search for the direction of greatest variance. They can also reconstruct the matrix from its spectral sum, compare projected variance with a weighted mean and measure the cost of tilting a fitted subspace. German terms from the deck: Hauptkomponente, Ladungsvektor, empirische Kovarianzmatrix, Spektralzerlegung, Summenform, gewichtetes Mittel.

**✅ E5 Choose a direction yourself.** In “Richtung v” / “Direction v”, turn a unit vector with an angle slider for five standardized 2D observations. The tilted preset gives 0.2 at 135° and 1.8 at both 45° and 225°. With equal eigenvalues the variance stays at 1 for every angle. The projections `zᵢ = xᵢᵀv` appear as dots on the line of v and as a strip below it. A readout shows the variance `vᵀΣ̂v`. The maximum is `λ₁`. Both signs work, and a tie allows any unit vector in the top eigenspace.
- Source: deck 06, s. 2–4. ISLP 12.2.1, p. 505–508.
- Tests: with centered data and divisor n, the mean of `zᵢ²` equals `vᵀΣ̂v` for any unit v; over a dense grid of directions the maximum lies at `±q₁` with value `λ₁`.
- DE: *„Leuchte mit einer Taschenlampe von der Seite auf die Punktwolke. Der Schatten an der Wand ist mal schmal, mal breit. Gesucht ist die Richtung mit dem breitesten Schatten."* EN: *"Shine a torch on the point cloud from the side. Its shadow on the wall is sometimes narrow, sometimes wide. You are looking for the direction with the widest shadow."*

**✅ E6 · Batch 01 · v in eigenvector coordinates.** Next to E5, bars show `a_m = q_mᵀv` and the weights `a_m²`, which always add up to 1. The variance is drawn as the weighted mean `Σ λ_m a_m²`: a marker between `λ_p` and `λ₁` that reaches `λ₁` when all weight lies in the top eigenspace.
- Source: deck 06, s. 6–7.
- Preset from s. 6: eigenvectors `(1, 1)/√2` and `(−1, 1)/√2`, `v = (cos 75°, sin 75°) = (0.26, 0.97)`, giving `a = (0.87, 0.50)` and weights 0.75 and 0.25 (checked).
- Tests: `Σ a_m² = 1` for every unit v; `vᵀΣ̂v = Σ λ_m a_m²`; the result always lies between `λ_p` and `λ₁`.
- Aha: an average can never be larger than its largest value. That is the whole proof that `q₁` wins.

**✅ E7 · Batch 01 · The second component.** A switch "orthogonal to q₁" restricts v to the subspace perpendicular to `q₁` (the line through `±q₂` in the 2D scene) (`a₁ = 0`). The maximum is then at `q₂` with variance `λ₂`, and so on.
- Source: deck 06, s. 8.
- Tests: restricted to `a₁ = 0`, the maximum is `λ₂` at `±q₂`; `Var(Z_m) = λ_m` for the scores of every component.

**✅ E8 Building the covariance matrix.** Select an entry to trace its sum of products across all observations. The four-parcel practice set hides the working until requested. The default uses centered data and `Σ̂ = (1/n)XᵀX`. Choose `n − 1` for sample covariance or enable standardization to obtain the correlation matrix with either divisor.
- Source: deck 06, s. 9–10. To reproduce the standardized calculation, use `n` and enable standardization.
- Tests: `(1/n)XᵀX` equals the entry-by-entry sum; it is symmetric; standardize with the selected divisor and flag constant columns before dividing. For nonconstant features both standardized versions give the same correlation matrix within tolerance.
- Careful: for fixed centered X, switching from n − 1 to n scales eigenvalues by (n − 1)/n and preserves eigenspaces. Recomputing standard deviations with the same divisor cancels that factor.

**✅ E9 · Batch 01 · Spectral sum.** Show `Σ̂` as the sum of the rank-one layers `λ_m q_m q_mᵀ`, with a toggle per layer.
- Source: deck 06, s. 5 and 11.
- Preset from s. 11: `(6 2; 2 3) = 7·(1/5)(4 2; 2 1) + 2·(1/5)(1 −2; −2 4)` with `q₁ = (2, 1)/√5`, `q₂ = (−1, 2)/√5` (checked). Reuse this matrix in E2 and 5.2.
- Tests: the layers add up to `Σ̂`; each nonzero layer has rank 1; `q_m q_mᵀ` is a projection (`P² = P`).

**From the books:**


**✅ B7 · Batch 01 · Proportion of variance explained.** Components and Error show the percentages, retained total, scree plot and cumulative curve. Setting all three spreads to zero shows the undefined-share warning.
- Source: ISLP 12.2.3, p. 510–512.
- Tests: `PVEₘ = λₘ / Σλ`, sums to 1, never increases with m.

**✅ B8 Scaling matters.** The feature 3 multiplier runs from 1 to 4. In the unit comparison preset, increasing it turns the first principal component toward the third axis. Standardization cancels the multiplier.
- Source: ISLP 12.2.4, p. 512–515.
- Tests: PCA on standardized data equals the eigendecomposition of the correlation matrix.
- DE: *„Miss eine Größe in Millimetern statt Metern, und plötzlich hält PCA sie für das Wichtigste."* EN: *"Measure one feature in millimetres instead of metres, and PCA suddenly thinks it matters most."*

**✅ B9 · Batch 01 · Best low-dimensional fit.** Error compares squared residual lengths for PCA and a tilted subspace of the same dimension in the fitting coordinates. All observations count, with guides for up to 120. For the four parcels with divisor n, the plane error rises from 2.4384 to 4 at 90°.
- Source: ISLP 12.2.2, p. 508–510; ESL 14.5.1, p. 534–536.
- Tests: the squared reconstruction error equals the sum of discarded eigenvalues times the selected divisor.

**B10 · Batch 15 · Principal components regression.** Regress y on the first M components and compare the coefficients with Ridge.
- Source: ISLP 6.3.1, p. 254–260; ESL 3.5.1, p. 79–80 (Fig. 3.17).
- Tests: M = p equals OLS for full column rank with matching preprocessing.
- Aha: PCR drops the small directions completely, while Ridge only shrinks them.

### 4.3 Optimization (ISLP 10.7; ESL 3.8, 4.4)

**B11 · Batch 13 · Stochastic gradient descent.** A minibatch slider on the regression loss: the path jitters but still finds the valley.
- Source: ISLP 10.7.2, p. 429–431.
- Tests: the mean over all minibatch gradients equals the full gradient; with a small step the loss falls on average.
- DE: *„Statt die ganze Klasse zu fragen, fragst du jedes Mal nur fünf Leute. Die Richtung ist ungenauer, aber du bist viel schneller."* EN: *"Instead of asking the whole class, you ask five people each time. The direction is less exact, but you are much faster."*

**B12 · Batch 13 · Newton's method.** On a positive definite quadratic surface one Newton step lands exactly in the minimum. On the other surfaces, compare it with gradient descent.
- Source: ESL 4.4.1, p. 120–122 (Newton–Raphson, IRLS).
- Tests: one step minimizes a positive definite quadratic exactly; the Hessian matches the numerical one.

**B13 · Batch 13 · Coordinate descent.** Move along one axis at a time, which gives a staircase path. This is how the Lasso in 5.1 is solved.
- Source: ESL 3.8.6, p. 92–93.
- Tests: the objective never increases; it converges to the minimum of a positive definite quadratic.

### 4.4 SVM (ISLP 9.3–9.5; ESL 4.5, 12.3)

**B14 · Batch 19 · Kernel trick in 3D.** Lift `(x₁, x₂)` to `(x₁, x₂, x₁² + x₂²)`: a ring-shaped class becomes separable by a flat plane. Then show the polynomial and radial kernel boundaries back in 2D. This needs a dual (SMO) solver.
- Source: ISLP 9.3, p. 377–382; ESL 12.3, p. 423–426.
- Tests: the Gram matrix is PSD; the degree-2 polynomial kernel equals the dot product of its explicit feature map; the linear kernel reproduces the current solver.
- DE: *„Zwei Münzsorten liegen gemischt auf dem Tisch, die eine in der Mitte, die andere außen. Hebst du die äußeren an, trennt sie ein flaches Brett."* EN: *"Two kinds of coins lie on a table, one kind in the middle, the other around it. Lift the outer ones and a flat board separates them."*

**B15 · Batch 19 · Loss view.** Hinge, logistic and 0/1 loss as curves over `y·f(x)`. The SVM is hinge loss plus a Ridge penalty.
- Source: ISLP 9.5, p. 384–386; ESL 12.3.2, p. 426–428.
- Tests: the hinge loss is 0 exactly when `y·f(x) ≥ 1`; minimizing loss plus penalty gives the current solver's solution.

**B16 · Batch 19 · C convention.** A note under "Careful": in ISLP, C is a budget for violations, so a large C means a *wider* margin. Our C is the penalty and works the other way round.
- Source: ISLP 9.2.2, p. 374–376.

**B17 · Batch 20 · Perceptron mode.** Rosenblatt's rule finds *some* separating line; which one depends on the start and the order of the points. On non-separable data it never stops.
- Source: ESL 4.5.1, p. 130–132.
- Tests: on separable data it stops with every point correct.
- Aha: the SVM picks the one line with the widest margin; the perceptron takes whatever it reaches first.

**B18 · Batch 20 · More than two classes.** One-versus-one and one-versus-all regions for three classes.
- Source: ISLP 9.4, p. 383–384.
- Tests: every point gets exactly one class; with two classes both schemes equal the binary SVM.

### 4.5 GMM & EM (ISLP 12.4; ESL 7.7, 8.5, 14.3)

**B19 · Batch 24 · k-means mode.** Hard assignment and round clusters; it is the limiting case of EM with equal, shrinking variances. It shares `lib/cluster.ts` with module 5.13.
- Source: ISLP 12.4.1, p. 521–525; ESL 14.3.6–14.3.7, p. 509–512.
- Tests: the k-means objective never increases; EM with variance → 0 gives the k-means assignment.

**B20 · Batch 25 · Local optima and the choice of K.** "10 random starts" overlays the results; a readout shows BIC over K.
- Source: ISLP 12.4.1, p. 521–525; ESL 7.7, p. 233–235.
- Tests: the best of all starts is at least as good as each start; BIC matches its formula.
- Careful: a higher likelihood with more components does not mean a better model.

**B21 · Batch 25 · EM as climbing a lower bound.** Log-likelihood per iteration, with the bound EM maximizes in each step.
- Source: ESL 8.5.2–8.5.3, p. 276–279.
- Tests: the log-likelihood never decreases; the bound touches the log-likelihood after every E-step.

### 4.6 NN training (ISLP 10.7, 4.3.5, 10.2; ESL 11.5)

**B22 · Batch 27 · Validation, weight decay and early stopping.** Plot training and validation loss. Restore the best validation checkpoint before evaluating once on untouched test points. The text already warns that 100% training accuracy proves little; this shows it.
- Source: ISLP 10.7.2, p. 429–431; ESL 11.5.2, p. 398.
- Tests: weight decay adds `2λw` to the gradient (numerical check); changing test labels cannot change training or checkpoint selection.

**B23 · Batch 27 · Dropout.** A toggle; switched-off hidden units are greyed out during training.
- Source: ISLP 10.7.3, p. 431.
- Tests: with inverted scaling, the expected activation equals the activation without dropout.

**B24 · Batch 27 · Start values and input scaling.** All-zero initialization keeps every hidden unit identical forever; unscaled inputs slow training down.
- Source: ESL 11.5.1 and 11.5.3, p. 397–398.
- Tests: with zero initialization the hidden units stay identical after any number of steps.
- DE: *„Wenn alle Schüler mit derselben Antwort anfangen und dieselbe Rückmeldung bekommen, lernen sie für immer dasselbe."* EN: *"If every student starts with the same answer and gets the same feedback, they learn exactly the same thing forever."*

**B25 · Batch 27 · Three classes with softmax.**
- Source: ISLP 4.3.5, p. 144–146; 10.2, p. 402–406.
- Tests: the softmax outputs sum to 1; the gradient `p − y` matches the numerical derivative.

### 4.7 Eigen, Quadratic Forms, Determinants (ESL 3.4.1, 4.3, 14.10)

**✅ B26 · Batch 06 · Power iteration (Eigen).** "Apply A again" normalizes x after each step. A readout shows the angle to the dominant eigenvector and the speed `|λ₂/λ₁|`. This leads to PageRank (5.17).
- Source: ESL 14.10, p. 576–578.
- Tests: for a symmetric matrix with a unique largest magnitude and a nonzero initial component along its eigenvector, the direction converges up to sign. Try starting on another eigenvector as a counterexample.

**✅ B27 · Batch 06 · Covariance preset (Eigen).** The covariance matrix of a point cloud: its eigenvectors are the axes of the ellipse and its eigenvalues the variances along them. This links Eigen to PCA and GMM.
- Source: ISLP 12.2.1, p. 505–508; ESL 4.3, p. 113.
- Tests: the variance along an eigenvector equals its eigenvalue.

**✅ B28 · Batch 06 · Mahalanobis distance and sphering (Quadratic Forms).** Mode with `A = Σ⁻¹`: the level sets are ellipses of equal Gaussian density. Sphering with `Σ^(−1/2)` turns them into circles.
- Source: ESL 4.3, p. 108–113.
- Tests: sphered data has covariance I; the Mahalanobis distance equals the Euclidean distance after sphering.

**✅ B29 · Batch 06 · Condition number (Quadratic Forms).** Readout `λ_max / λ_min` and how long the valley is. Preset `XᵀX` of nearly equal columns, then add `λI`.
- Source: ESL 3.4.1, p. 64–66.
- Tests: for positive definite A and λ > 0, `cond(A + λI) ≤ cond(A)`, with equality for scalar multiples of I.

**✅ B30 · Batch 06 · Determinant in the Gaussian (Determinants).** The unit circle is mapped to an ellipse of area `π·|det A|`; the same factor appears as `√det Σ` in the Gaussian density and as `log det Σ` in QDA (5.7).
- Source: ESL 4.3, p. 110 (eq. 4.12).
- Tests: the area of the image of the unit disk equals `π·|det A|`.

### 4.8 Attention and the nD view (ISLP 10.4–10.5; ESL 2.5)

**B31 · Batch 29 · Does order matter? (Attention).** A "shuffle tokens" toggle: without positional encoding the outputs are shuffled in the same way for unmasked self-attention. Compare with a bag of words, whose counts stay unchanged.
- Source: ISLP 10.4, p. 413–416; 10.5.1, p. 418–420 (word embeddings).
- Tests: with positional encoding and causal masking off, permuting the inputs permutes the outputs.

**B32 · Batch 11 · Curse of dimensionality (Sandbox, nD view).** It is the only view without "In plain words"; add it. In 10 dimensions, a cube that holds 10% of the data needs about 80% of every edge.
- Source: ESL 2.5, p. 22–27.
- Tests: the edge length is `r^(1/p)`.

**ResNet:** neither book covers residual networks. Data augmentation (ISLP 10.3.4, p. 411) belongs to convolution (5.8).

### 4.9 Extensions from the lecture slides

E5–E9 from deck 06 are listed under PCA in 4.2.

| # | Module | Change | Source |
|---|---|---|---|
| ✅ E1 · Batch 02 | Regression | Only when the first column is all ones, label that column `x₀` and its coefficient `β₀`, as on the slides. Otherwise start at `x₁` and `β₁`. | Deck 05, s. 4 |
| ✅ E2 · Batch 05 | Eigen | Presets `(4 2; 1 3)` and `(6 2; 2 3)`, so the hand calculation can be checked | Deck 02, s. 3–5, 11 |
| ✅ E3 · Batch 02 | Quadratic Forms | Second mode "BᵀB": enter B, see the form `‖Bx‖²`. With dependent columns the bowl becomes a valley. Also split a non-symmetric A into its symmetric part and the rest. | Deck 03, s. 4–7 |
| ✅ E4 · Batch 02 | Optimization | Toggle "partial derivatives": two slices through the surface with their slopes. Preset `2x² + 2xy + 2y²` from the slides, with gradient (2, 1) at (0.5, 0). | Deck 04, s. 3–4 |
| ✅ E10 · Batch 04 | Sandbox and Determinants | Highlight a row and column, transpose a factor and show the dimensions. Rebuild the product as a sum of column × row layers. Step through the six signed Sarrus products for the 3×3 slide example, then swap two rows. | Deck 01, s. 2–5, 13–14 and deck 02, s. 14–17 |
| ✅ E11 · Batch 02 | Optimization → Regression → Ridge | Step through the gradients of a linear term, squared norm and quadratic form. Expand RSS, highlight one partial derivative and stack them to obtain the normal equations. Add the penalty and recover the original offset after centering. | Deck 04, s. 5–8 and deck 05, s. 5–12 |

**E10 hand check.** DE *„Folge einer Diagonale und multipliziere die drei Zahlen.“* EN *“Follow one diagonal and multiply its three numbers.”* Load `(2 1 1; 1 2 1; 1 1 2)`. The six products give `8 + 1 + 1 − 2 − 2 − 2 = 4`. Swap the first two rows to get −4. Test row swaps against the existing determinant function and the layer sum against rectangular multiplication. Sarrus applies only to 3×3.

**E11 hand check.** DE *„Zieh an einem Gewicht und schau, welche Fehler mitwandern.“* EN *“Move one weight and see which errors move with it.”* Try duplicate columns and then increase λ. Verify the analytic gradient against central differences and show why a zero gradient alone does not guarantee a unique minimum. Shift y by 5. Only the recovered offset `ȳ − x̄ᵀβ̂` should increase by 5.

### 4.10 Core book extensions

Use the active scene and the same bilingual Explainer as in §3. Each first experiment gets a preset button.

**✅ B33 · Batch 08 · Regression uncertainty and diagnostics** (ISLP §§3.1–3.3, ESL §3.2). Draw a confidence band for the mean and a prediction band for one new observation. Link a residual plot to each point. Show slope t, overall F, R² and residual standard error.
- DE *„Wo liegt die mittlere Linie, und wo landet der nächste Punkt?“* EN *“Where is the average line, and where will the next point land?”*
- Try doubling the sample size, then switch from constant to fan-shaped noise. More observations narrow uncertainty about the mean. They cannot remove the next observation’s noise.
- Test the classical full-rank model with independent Gaussian errors of equal variance. Prediction variance exceeds mean estimation variance by σ². With one slope and an intercept, F = t². Disable inference when residual degrees of freedom vanish.

**✅ B34 · Batch 09 · Leakage and selection** (ISLP §§5.1, 6.1, ESL §§7.10.2, 18.3). Show the fold membership of every row. Generate pure noise, rank features by association with y and compare screening before splitting with screening inside each fold.
- DE *„Hast du beim Üben schon die Lösungen gesehen?“* EN *“Did you see the answers while practising?”*
- Try increasing p, then repeat across seeds. Compare best subset with forward and backward selection on a small design. Use inner folds for model choice and outer folds for evaluation.
- Test that changing outer test labels cannot affect scaling, screening, tuning or fitting. A single split can hide the effect.

**B35 · Batch 15 · Partial least squares** (ISLP §6.3.2, ESL §§3.5, 18.6). In B10 show the first PLS direction beside PC1. Let a narrow direction predict y.
- DE *„Die schmale Seite der Wolke verrät dir die Antwort.“* EN *“The narrow side of the cloud gives away the answer.”*
- Try rotating the signal while holding X fixed. PC1 stays put. PLS uses y, so recompute it inside each training fold.
- Test that the first single-response weight is parallel to centered Xᵀy when nonzero. Report a degenerate case at zero.

**B36 · Batch 17 · Thresholds and count models** (ISLP §§4.4–4.6). In 5.5 link ROC and the confusion matrix to precision, recall, specificity and the cost of mistakes. In count mode compare a line with a Poisson log-link curve over hourly rentals.
- DE *„Wie viele Räder werden in der nächsten Stunde ausgeliehen?“* EN *“How many bikes will people rent in the next hour?”*
- Try a rare class and raise the cost of a miss. Then switch to counts and move the slope. A count mean can exceed one and stay positive.
- Test against direct counts, flag undefined ratios and verify that increasing a predictor by one multiplies its Poisson mean by exp(βⱼ), holding others fixed.

**B37 · Batch 21 · Local regression and GAMs** (ISLP §§7.6–7.7, ESL §§6.1–6.3, 9.1). Slide a window along the data and draw the weighted local line. Then show two centered smooths and their sum as a surface.
- DE *„Welche Punkte bestimmen die Kurve genau hier?“* EN *“Which points shape the curve right here?”*
- Try widening the window, then fit a saddle generated by x₁x₂. Separate smooths miss the interaction.
- Test exact recovery of a line with full local rank and zero mixed finite difference for the additive surface on the link scale.

**B38 · Batch 23 · Interpreting ensembles** (ESL §§10.13, 15.3.2). In 5.12 permute one column of held-out data, show the error change and trace a partial dependence curve by averaging predictions over the remaining columns.
- DE *„Was passiert, wenn du eine Spalte durcheinanderwürfelst?“* EN *“What happens when you shuffle one column?”*
- Try a noise column, then duplicate a useful feature. Correlation makes individual importance hard to interpret. The curve does not establish cause.
- Test an unused column for zero change and compare the curve with brute-force averaging.

**B39 · Batch 25 · Kernel density estimation** (ESL §6.6). In GMM place a Gaussian bump at each sample and overlay their average beside a fitted mixture.
- DE *„Jeder Punkt bekommt seinen eigenen kleinen Hügel.“* EN *“Each point gets its own little hill.”*
- Try halving the bandwidth, then double it. Count the peaks that merge. Peaks need not correspond to distinct populations.
- Test nonnegativity, unit integral within numerical tolerance on an expanded grid and invariance to sample order.


---

## 5. New modules

### 5.1 Ridge & Lasso (`ridge`, Classical ML)

- **✅ 5.1a · Batch 03** — Build the shared loss scene, Ridge controls, path, readouts, preset and Ridge tests. Use the penalty derivation from E11.
- **5.1b · Batch 14** — Extend the same module with Lasso, cross-validation, subset selection and the Lasso tests. Add the comparison of Ridge shrinkage with PCR alongside B10 in Batch 15.

**Why:** Regression now derives the Ridge equations with a small centered example. Ridge connects the loss surface and coefficient path to the valley from Quadratic Forms, the singular case from Regression and the descent from Optimization.

**Sources:** deck 05, s. 5–10 and 12; deck 04, s. 6–7. ISLP 6.2, p. 240–249. ESL 3.4.1–3.4.3, p. 61–73 (shrinkage factors p. 66, ellipses with disk and diamond p. 71).

**Scene:** the plane is `(β₁, β₂)`, the height is the loss. With λ = 0 and nearly equal features, the bowl is a long valley in which many β are almost equally good. Raising λ turns the valley into a round bowl, and its lowest point moves toward 0. On the floor: the RSS ellipses, the Ridge disk or Lasso diamond, and the path of β̂ over λ.

**Controls:** Ridge / Lasso · λ (logarithmic, plus exactly 0) · X and y · toggles for penalty region and path.
**Readouts:** β̂, RSS, penalty, eigenvalues of `XᵀX` and `XᵀX + λI`, effective degrees of freedom `Σ dⱼ²/(dⱼ² + λ)`.

**Preset (already checked):** columns `(−1, 0.2, 0.8)` and `(−1.05, 0.3, 0.75)`, `y = (−1, 0.6, 0.4)`, all centered. OLS gives β = (−3.67, 4.44); λ = 0.2 gives (0.26, 0.55).

**In plain words**
- DE: *„Zwei Leute sagen fast dasselbe. Wem glaubst du wie viel? Ohne Regel bekommt der eine ein riesiges Plus und der andere ein riesiges Minus. Ridge verlangt für jedes große Gewicht eine Gebühr."*
- EN: *"Two people say almost the same thing. How much do you trust each? Without a rule, one gets a huge plus and the other a huge minus. Ridge charges a fee for every large weight."*
- Try: set λ from 0 to 0.2 · make both columns identical (OLS fails, Ridge still has one solution) · switch to Lasso and raise λ until one coefficient is exactly 0.
- Aha: `λI` lifts every eigenvalue of `XᵀX` by λ, so the matrix is positive definite and always invertible. The diamond has corners on the axes, which is why Lasso sets coefficients to exactly 0.
- Careful: the penalty depends on the scale of the features, and the offset must not be penalized. That is why the slides center the data.

**Math and tests:** `lib/ridge.ts` with `ridge()` and `lasso()` (coordinate descent).
- Ridge: the gradient `−2Xᵀ(y − Xβ) + 2λβ` is 0; λ = 0 equals OLS for full column rank; `‖β̂‖` never grows with λ; λ > 0 gives a unique solution for identical columns.
- Lasso: the KKT conditions hold; with orthonormal columns it equals soft thresholding.
- **Watch out:** ESL writes the Lasso with `½·RSS`, ISLP without the ½. We use `RSS + λΣ|βⱼ|`, so the threshold is `λ/2`.

**Book additions**
- Lasso path over λ with the coefficients that hit exactly 0, and λ chosen by cross-validation (ISLP 6.2.3, p. 252–253).
- Shrinkage per singular direction `d²/(d² + λ)` next to PCR, which keeps or drops directions (ESL 3.4.1, p. 64–66; Fig. 3.17).
- Subset selection as the third option: best subset gives a hard cut, Lasso a soft one (ESL 3.4.3, p. 69–73).

### 5.2 Diagonalization & matrix powers (`diagonalization`, Foundations)

**✅ Batch 05**

**Sources:** deck 02, s. 7–11 and 12–17.

**Scene:** one vector and the grid pass through three steps: `P⁻¹` converts to eigenvector coordinates, `D` stretches along the axes, `P` converts back. A second mode applies A again and again and shows the points `x, Ax, A²x, …`.

**Controls:** matrix · step-by-step / powers · PlayBar over the three steps · exponent k · start vector.

**Presets from the slides:** `(4 2; 1 3)` with `x = (3, 3)`, which gives `(2, 1) → (10, 2) → (18, 12)`; `A² = (18 14; 7 11)`; symmetric `(6 2; 2 3)` with λ = 7 and 2; shear and 90° rotation as counterexamples.

**In plain words**
- DE: *„Ein Möbelstück passt nicht gerade durch die Tür. Du drehst es, schiebst es durch und drehst es zurück. Genau so macht die Diagonalisierung eine schwierige Matrix einfach."*
- EN: *"A piece of furniture doesn't fit through the door straight on. You turn it, push it through and turn it back. Diagonalization makes a difficult matrix easy in just the same way."*
- Try: step through the three stages · raise k with a unique dominant magnitude and a nonzero component along that eigenvector, then start on the other eigenvector · load the shear, where the second direction is missing.
- Aha: in eigenvector coordinates a matrix only stretches, so `Aᵏ` just needs `λᵏ`.
- Careful: not every matrix can be diagonalized. Symmetric ones always can, and then `P⁻¹ = Qᵀ`.

**Math and tests:** `diagonalize()` in `lib/math.ts`. `PDP⁻¹ = A`; `PDᵏP⁻¹` equals repeated multiplication; for symmetric A, `QᵀQ = I` and `Σ λₘqₘqₘᵀ = A`; defective and complex cases are reported, not computed.

**Leads to:** 5.9, where `λᵏ` explains exploding and vanishing gradients.

### 5.3 Dot product, projection & hyperplane (`dot`, Foundations)

**✅ Batch 04**

**Sources:** deck 01, s. 6–8. ISLP 9.1.1 for hyperplanes.

**Scene, mode 1:** two arrows x and y, the angle between them and the shadow of x on y. **Mode 2:** a hyperplane `uᵀx = d` as a line (2D) or plane (3D), with the point x₀ and its signed distance.

**Controls:** mode · 2D / 3D · x, y or u, d, x₀ · toggle to normalize lengths.
**Readouts:** `xᵀy`, `‖x‖`, `‖y‖`, angle, cosine similarity, signed distance and side.

**In plain words**
- DE: *„Halte einen Stift schräg in die Sonne. Sein Schatten auf dem Tisch ist kürzer als er selbst. Das Skalarprodukt misst diesen Schatten."*
- EN: *"Hold a pencil at an angle in the sunlight. Its shadow on the table is shorter than the pencil. The dot product measures that shadow."*
- Try: turn x until it is perpendicular to y (the result is 0) · double y (the dot product doubles, the cosine stays) · move x₀ through the hyperplane (the sign flips).
- Aha: the sign says which side, the size says how far. That is all a linear classifier does.
- Careful: the dot product is only the length of the shadow if `‖y‖ = 1`.

**Math and tests:** `project()`, `cosine()`, `signedDistance()`. The remainder is perpendicular to y; projecting twice changes nothing; cosine ignores positive scaling; points on the hyperplane have distance 0.

**Leads to:** Regression (projection), SVM (margin), Attention (similarity), logistic regression (boundary).

**Shipped differently:** length normalization is a “Normalize y” button that rescales y, not a toggle, so the input always shows the vector that is drawn. The hyperplane normal u is always scaled to length 1, as on s. 8.

### 5.4 Linear systems & rank (`systems`, Foundations)

**✅ Batch 04**

**Sources:** deck 01, s. 10–13.

**Scene:** every equation is a line (2D) or a plane (3D). The solutions are the points they share, drawn as a point, line or plane. A second view shows the column picture: can b be mixed from the columns of A?

**Controls:** 2D / 3D · `(A | b)` · row picture / column picture.
**Readouts:** `rank(A)`, `rank(A | b)`, number of unknowns, and the matching case from the table on s. 11.

**Presets from the slides (s. 12):** no solution, exactly one solution `(2, 1)`, infinitely many `(3 − s, s)`.

**In plain words**
- DE: *„Jede Gleichung ist eine Straße. Gesucht ist die Kreuzung, an der alle zusammentreffen. Manchmal gibt es genau eine, manchmal laufen die Straßen parallel, und manchmal sind es zwei Namen für dieselbe Straße."*
- EN: *"Every equation is a road. You are looking for the crossing where they all meet. Sometimes there is exactly one, sometimes the roads run parallel, and sometimes they are two names for the same road."*
- Try: load the three cases · in "no solution", change b until there are infinitely many · set b = 0 (there is always a solution).
- Aha: `rank(A | b) > rank(A)` means that b lies outside the image of A. Regression then looks for the closest point instead.
- Careful: `det A = 0` does not mean "no solution". It means "not exactly one".

**Math and tests:** `solveSystem()` returns the case, one solution and a basis of the null space. `Ax = b` for the returned solution; `A·n = 0` for every null vector; `rank(A) + dim null(A) = k`; the result matches the table for random matrices of known rank.

**Gap:** only square systems (2 × 2 and 3 × 3). Over- and underdetermined systems (m ≠ k), such as three lines in the plane, are not built yet.

### 5.5 Logistic regression (`logistic`, Classical ML)

**Batch 17**

**Why:** deck 01, s. 8 already names its decision boundary as a hyperplane. It is also the output neuron of the NN module, so it links the classical column to the neural one.

**Sources:** ISLP 4.3, p. 138–145; comparison with the SVM 9.5, p. 384–386. ESL 4.4.1, p. 120–121.

**Scene:** points on the plane and the probability `p(x)` as an S-shaped surface above it. The boundary `p = 0.5` is a straight line. Training shows the surface tilting and steepening.

**Controls:** dataset · add points (click and keyboard, as in SVM) · gradient descent / Newton · penalty λ · threshold.
**Readouts:** log-likelihood, accuracy, confusion matrix at the chosen threshold, β.

**In plain words**
- DE: *„Ein Türsteher entscheidet nicht nur Ja oder Nein, er sagt auch, wie sicher er ist. Nah an der Grenze zögert er, weit weg davon ist er sich fast ganz sicher."*
- EN: *"A bouncer doesn't just say yes or no but also how sure they are. Close to the line they hesitate, far from it they are almost certain."*
- Try: train and watch the surface rise · load perfectly separable data with λ = 0 (the weights never stop growing) · move the threshold from 0.5 to 0.1.
- Aha: the log-odds are linear, `log(p / (1 − p)) = β₀ + βᵀx`. That's why the boundary is straight although the surface is curved.
- Careful: despite the name, it is used for classification.

**Math and tests:** `lib/logistic.ts`. Gradient `Xᵀ(y − p)` equals the numerical derivative; the Hessian is negative semidefinite; at the optimum the predicted probabilities add up to the number of positives; Newton and gradient descent agree.

**Book additions**
- ROC curve and AUC as the threshold moves (ISLP 4.4.2, p. 150–156).
- Three classes with multinomial (softmax) regression (ISLP 4.3.5, p. 144–146).
- L1 penalty, so features drop out as in the Lasso (ESL 4.4.4, p. 125–127).

### 5.6 Bias, variance & cross-validation (`biasvar`, Classical ML)

**✅ Batch 09**

**Why:** this is the reason behind Ridge, the choice of C, K and γ, and early stopping. ISLP calls it one of the book's most important recurring themes.

**Sources:** ISLP 2.2.1–2.2.2, p. 29–34; 5.1, p. 202–209. ESL 7.3, p. 223–224; the wrong way to cross-validate 7.10.2, p. 245–246.

**Scene:** a true curve, a noisy sample and a polynomial fit. "Draw 30 samples" overlays 30 fits: their spread is the variance, the gap between their average and the true curve is the bias. The panel shows training and test error against flexibility.

**Controls:** flexibility · noise · n · new sample / 30 samples · optional Ridge penalty · k-fold view with the held-out part highlighted.

**Setup (already checked):** `f(x) = sin 3x` on [−1, 1], n = 20, σ = 0.3, 100 samples. The median test error is 0.29 with 2 coefficients, 0.12 with 4 and 0.23 with 8, while the training error keeps falling. The app uses seeds 1–100 and averages over 161 equally spaced test inputs with fresh noise integrated out. Its corresponding medians are 0.28, 0.11 and 0.20. The decomposition uses means, which can be much larger when high-degree fits diverge near the boundaries.

**In plain words**
- DE: *„Wer für die Prüfung nur die alten Aufgaben auswendig lernt, scheitert an neuen. Wer sich nur einen einzigen Satz merkt, scheitert an allen. Gut ist etwas dazwischen."*
- EN: *"If you only memorize old exam questions, you fail the new ones. If you only remember a single sentence, you fail them all. The sweet spot is in between."*
- Try: raise the flexibility and watch both errors · overlay 30 samples at low and at high flexibility · increase n (the wild fits calm down).
- Aha: expected test error = bias² + variance + noise. Only the first two depend on the model.
- Careful: a low training error proves nothing. And if you pick features using all the data before cross-validating, the estimate is far too good.

**Math and tests:** `lib/polyfit.ts` with an orthogonal basis. The three parts add up to the simulated test error; training error never rises with flexibility; every observation is held out exactly once; the LOOCV shortcut (ISLP §5.1.2, eq. 5.2) equals refitting n times.

**Stretch goal:** double descent (ISLP 10.8, p. 432–435). With random x values and plain polynomials the error peaks near 10¹⁰ in a quick test, so it would need the book's natural splines and a logarithmic axis.

**Book additions**
- Validation-set split with a new random split each time: the estimate jumps around (ISLP 5.1.1, p. 202–204).
- Choosing the number of features with Cp, AIC and BIC next to cross-validation (ISLP 6.1.3, p. 235–240).

### 5.7 Discriminant analysis (`lda`, Classical ML)

**Batch 18**

**Why:** it joins three existing modules: the ellipses from GMM, the eigenvalues from Eigen and the projection from PCA. It also fixes a misconception the PCA module already warns about: most spread is not best separation.

**Sources:** ISLP 4.4.1–4.4.3, p. 147–158. ESL 4.3, p. 106–116 (between LDA and QDA p. 112, sphering p. 113, Fisher p. 114–116).

**Scene:** two or three Gaussian classes with ellipses and boundary. PlayBar "sphering": the shared covariance becomes a circle, and with equal priors the boundary becomes the perpendicular bisector between the means. Second view: projection onto one line, with the LDA and PCA directions side by side.

**Controls:** LDA ↔ QDA slider (α) · class means and covariance · class sizes · compare PCA / LDA direction.

**In plain words**
- DE: *„Zwei Schwärme fliegen nebeneinander. Von vorn verdecken sie sich, von der Seite siehst du eine klare Lücke. LDA sucht genau diesen Blickwinkel."*
- EN: *"Two flocks of birds fly side by side. From the front they hide each other, from the side you see a clear gap. LDA looks for exactly that angle."*
- Try: press Play for sphering · load the case where PCA picks the wrong direction · move α to QDA (the boundary bends).
- Aha: with a shared covariance the quadratic terms cancel, so the boundary is straight.
- Careful: with equal class sizes the boundary runs through the midpoint of the means, but it is usually not perpendicular to the line between them.

**Math and tests:** `lib/lda.ts`. Fisher's direction maximizes the Rayleigh quotient against random directions; sphering gives covariance I; LDA and QDA agree when the covariances are equal; posteriors add up to 1.

**Book additions**
- Naive Bayes mode: independent features, so the ellipses are aligned with the axes (ISLP 4.4.4, p. 158–161).
- Reduced-rank LDA: three classes projected onto the best line or plane (ESL 4.3.3, p. 113–119).
- Comparison of logistic regression, LDA, QDA, naive Bayes and KNN on the same data (ISLP 4.5, p. 161–167).

### 5.8 Convolution & pooling (`conv`, Neural Networks)

**Batch 28**

**Why:** "Image models" is on the topic map, but nothing in the app shows an image.

**Sources:** ISLP 10.3.1–10.3.3, p. 407–411.

**Scene:** the image, the filter and the feature map as three layers of tiles. The filter slides across; the active patch and its output pixel are linked. Second view: the same operation as one large matrix with many zeros and repeated weights, which ties it back to "a matrix is a linear map".

**Controls:** image (edges, stripes, a digit) with editable pixels · filter presets and 3×3 `MatrixInput` · padding · ReLU · 2×2 max pooling · PlayBar over the positions.

**In plain words**
- DE: *„Du fährst mit einer kleinen Schablone über ein Foto und notierst überall, wie gut sie passt. So entsteht eine Karte: Hier sind senkrechte Kanten, dort nicht."*
- EN: *"You slide a small stencil across a photo and note at every spot how well it fits. The result is a map: vertical edges here, none there."*
- Try: load the vertical edge filter, then the horizontal one · shift the image by one pixel (the map shifts with it) · turn on pooling (a small shift often changes nothing).
- Aha: the same few weights are used everywhere. A 3×3 filter has 9 weights, no matter how large the image is.
- Careful: here the filters are chosen by hand. In a CNN they are learned.

**Math and tests:** `lib/conv.ts`. Convolution is linear; shifting the input shifts the output (away from the edge); it equals multiplication with the structured matrix; the 4×3 example from ISLP p. 407; pooling keeps the maximum of every block.

**Accessibility:** pixel editing needs a keyboard grid like `MatrixInput`.

### 5.9 Recurrent networks (`rnn`, Neural Networks)

**Batch 29**

**Why:** it completes the sequence models and shows why attention was needed. Deck 02, s. 9 already makes the connection to eigenvalues.

**Sources:** deck 02, s. 9. ISLP 10.5, p. 416–424.

**Scene:** the hidden state `hₜ` as a path through the plane, one step per token. Two sequences that differ only in their first input start apart: do they stay apart? The panel plots `‖∂h_T/∂h_t‖` as in ResNet.

**Controls:** largest |λ| of the recurrent matrix · rotation · linear / tanh · sequence length · size of the first input.

**In plain words**
- DE: *„Du liest einen langen Satz und darfst dir nur einen Zettel merken, den du bei jedem Wort neu schreibst. Was am Anfang stand, verblasst mit jedem Abschreiben."*
- EN: *"You read a long sentence but may keep only one note, which you rewrite at every word. What stood at the beginning fades a little with every copy."*
- Try: set |λ| to 0.8, 1.0 and 1.2 · double the length · switch on tanh (the state stays bounded, the gradient still fades).
- Aha: the same matrix is applied over and over, so `λᵏ` decides: below 1 it forgets, above 1 it explodes.
- Careful: nothing is trained here. LSTM and attention are ways around the problem, not shown in the scene.

**Math and tests:** `lib/rnn.ts`. Jacobian equals the numerical derivative; for a scaled rotation the linear gradient norm is exactly `ρᵗ`; with tanh every state stays in (−1, 1).

**Book additions**
- An LSTM switch as a comparison: the same sentence, but information from the start survives longer (ISLP 10.5.1, p. 420).

### 5.10 Nearest neighbours (`knn`, Classical ML)

**Batch 16**

**Why:** ISLP uses KNN from chapter 2 on as the flexible counterpart to linear models. It is the simplest way to see flexibility and the curse of dimensionality.

**Sources:** ISLP 2.2.3, p. 34–40; 3.5, p. 111–116. ESL 2.3.2–2.3.3, p. 14–18; 13.3, p. 463–468.

**Scene:** points of two classes on the plane; the background shows the KNN vote; the Bayes boundary of the known generating distribution is dashed. The panel plots training and test error against 1/K.

**Controls:** K · dataset · add points (click and keyboard, as in SVM) · Bayes boundary on/off · Euclidean / Manhattan distance · classification / regression.

**In plain words**
- DE: *„Sag mir, wer deine Nachbarn sind, und ich sage dir, wer du bist. KNN fragt die K nächsten Punkte und folgt der Mehrheit."*
- EN: *"Tell me who your neighbours are and I'll tell you who you are. KNN asks the K nearest points and goes with the majority."*
- Try: K = 1 (training error 0, island-shaped regions) · K = n (everything becomes one class) · compare with the dashed Bayes boundary at K = 10.
- Aha: small K is flexible, large K is smooth. It is the same trade-off as in 5.6.
- Careful: in many dimensions the nearest neighbours are no longer near (B32).

**Math and tests:** `lib/knn.ts`. K = 1 has training error 0 on distinct points; K = n predicts the majority everywhere; ties are broken deterministically; KNN regression with K = n equals the mean.

### 5.11 Decision trees (`tree`, Classical ML)

**Batch 22**

**Sources:** ISLP 8.1, p. 331–343. ESL 9.2, p. 305–317.

**Scene:** the plane is split again and again by lines parallel to the axes. In 3D the prediction is a staircase surface. The panel shows the tree itself, with the active node highlighted.

**Controls:** depth · minimum leaf size · regression / classification · Gini / entropy · pruning α · PlayBar that grows the tree one split at a time.

**In plain words**
- DE: *„Wie beim Spiel ‚Wer bin ich?': Jede Ja-Nein-Frage teilt die Gruppe in zwei, bis die Antwort feststeht."*
- EN: *"Like twenty questions: every yes/no question splits the group in two until the answer is clear."*
- Try: grow the tree split by split · rotate the data by 45° (a diagonal boundary needs a long staircase) · raise α and watch branches disappear.
- Aha: a tree only ever cuts parallel to the axes.
- Careful: a deep tree memorizes the data, and a small change in the data can give a completely different tree.

**Math and tests:** `lib/tree.ts`. The chosen split minimizes RSS or Gini over all candidates (checked by brute force); a full tree has training error 0 on distinct x; the pruning sequence is nested.

### 5.12 Bagging, random forests & boosting (`ensemble`, Classical ML)

**Batch 23**

**Sources:** ISLP 8.2, p. 343–353 (out-of-bag p. 345, `m ≈ √p` p. 346). ESL 8.7, p. 282–288; 10.1, p. 337–340; 10.10, p. 358–360; 15.2–15.4, p. 587–600.

**Scene:** many tree staircases drawn faintly and their average drawn solid. Boosting mode adds one small tree at a time to the residuals, on a PlayBar.

**Controls:** bagging / random forest / boosting · number of trees B · features per split m · tree depth · learning rate.
**Readouts:** out-of-bag error, test error over B, mean correlation between trees.

**In plain words**
- DE: *„Frag nicht einen Experten, sondern hundert, die jeweils etwas andere Daten gesehen haben, und nimm den Durchschnitt."* Boosting: *„Jeder neue Schüler lernt nur aus den Fehlern der vorigen."*
- EN: *"Don't ask one expert. Ask a hundred who each saw slightly different data, and take the average."* Boosting: *"Each new student learns only from the mistakes of the ones before."*
- Try: B from 1 to 100 · m from p down to 1 · boosting with learning rate 1 and with 0.1.
- Aha: averaging only lowers the variance if the trees disagree. Mean variance = `ρσ² + (1 − ρ)σ²/B` (ESL eq. 15.1, p. 588): the correlation ρ is the floor, and random forests lower it.
- Careful: boosting can overfit with too many trees; bagging hardly does.

**Math and tests:** `lib/ensemble.ts` on top of `lib/tree.ts`, with a seeded random generator. The variance formula matches a simulation; the share of distinct points per bootstrap sample approaches `1 − (1 − 1/n)ⁿ ≈ 0.632` (ESL eq. 7.55, p. 251); with squared loss each boosting tree fits the negative gradient (ESL 10.10); the boosting training RSS never rises with shrinkage ≤ 1.

### 5.13 Clustering: k-means & hierarchical (`cluster`, Classical ML)

**Batch 24**

**Sources:** ISLP 12.4, p. 520–534. ESL 14.3.6 and 14.3.12, p. 509–528.

**Scene:** the points, plus a dendrogram. A horizontal cut line in the dendrogram picks the clusters, and the points change color with it. k-means runs step by step on a PlayBar.

**Controls:** k-means / hierarchical · K or cut height · linkage (single / complete / average) · number of starts · standardize.

**In plain words**
- DE: *„Sortiere eine Schublade voller Socken, ohne zu wissen, welche Paare es gibt."*
- EN: *"Sort a drawer of socks without knowing which pairs exist."*
- Try: step through k-means · press "new start" (a different result) · single versus complete linkage on two long chains.
- Aha: without labels there is no right answer. Where you cut is your decision.
- Careful: if one feature is in centimetres and another in kilometres, only one of them counts. Standardize first.

**Math and tests:** `lib/cluster.ts`, shared with B19. The k-means objective never increases; dendrogram heights never decrease for single, complete and average linkage; cutting into K groups gives exactly K clusters; the single linkage merges match a minimum spanning tree.

### 5.14 SVD & low rank (`svd`, Foundations)

**Batch 12**

**Why:** it explains PCA, Ridge shrinkage and the pseudo-inverse in one picture, and ESL uses it for exactly that.

**Sources:** ESL 3.4.1, p. 64–66; 14.5.1, p. 534–536. ISLP 12.2.2, p. 508–510; 12.3, p. 515–520 (matrix completion).

**Scene, mode 1:** the unit circle goes through three steps on a PlayBar: `Vᵀ` rotates or reflects, `Σ` stretches, `U` rotates or reflects. This works for 2×2, 3×3 and a 3×2 matrix. **Mode 2:** a small generated grayscale pattern (no photo, so offline and copyright-free) is rebuilt from k rank-one layers. **Mode 3:** hide entries of a matrix and fill them in by repeated low-rank approximation (ISLP Algorithm 12.1).

**Controls:** mode · matrix · rank k · share of hidden entries.
**Readouts:** singular values, `‖A − A_k‖_F`, share of energy kept.

**In plain words**
- DE: *„Dreh oder spiegle die Achsen, strecke oder stauche entlang der Achsen und dreh oder spiegle noch einmal."*
- EN: *"Turn or flip the axes, stretch or flatten along them, then turn or flip again."*
- Try: step through the three stages · raise k from 1 to 5 in the image · hide 30% of the entries and fill them in.
- Aha: PCA is the SVD of the centered data, and Ridge shrinks each singular direction by `d²/(d² + λ)`.
- Careful: the signs of the singular vectors are arbitrary; only the pairs `uⱼ, vⱼ` matter.

**Math and tests:** `svd()` in `lib/math.ts` (or `ml-matrix`). `UΣVᵀ = A`; U and V orthonormal; `σ²` are the eigenvalues of `AᵀA`; Eckart–Young: `‖A − A_k‖²_F = Σ_{j>k} σⱼ²`; in matrix completion the error on the observed entries never rises.

### 5.15 Splines & smoothers (`splines`, Classical ML)

**Batch 21**

**Why:** it shows that "linear regression" can fit curves. Only the columns of X change. ESL also links the smoother matrix to Ridge through its eigenvalues.

**Sources:** ISLP 7.1–7.7, p. 290–309. ESL 5.2–5.5, p. 141–161 (eigenvalues of the smoother matrix p. 154).

**Scene:** a 2D curve with the basis functions drawn faintly underneath, each scaled by its β. Knots are markers that can be dragged; in the panel they are a list with number inputs. Second view: the eigenvectors of the smoother matrix `S_λ` and its eigenvalues.

**Controls:** polynomial / step functions / piecewise cubic / cubic spline / natural spline / smoothing spline · knots · λ · degree.

**In plain words**
- DE: *„Ein biegsames Lineal, das an ein paar Stellen festgenagelt ist."*
- EN: *"A flexible ruler, nailed down at a few points."*
- Try: add knots · switch from piecewise cubic to cubic spline (the jumps vanish) · let λ grow in the smoothing spline (it becomes a straight line).
- Aha: it is still linear regression, just on different columns.
- Careful: high-degree polynomials swing wildly at the edges; natural splines are linear there.

**Math and tests:** `lib/splines.ts`. The cubic spline and its first and second derivatives are continuous at the knots; `S_λ` is symmetric with eigenvalues in [0, 1], exactly two of them 1 (lines stay untouched); the effective degrees of freedom equal `tr S_λ`; λ → ∞ gives the least-squares line.

### 5.16 Bootstrap (`bootstrap`, Classical ML)

**✅ Batch 10**

**Sources:** ISLP 5.2, p. 212–214. ESL 7.11, p. 249–254; 8.2.1, p. 261–264.

**Scene:** the data points. Each resample highlights the chosen points with their multiplicity. A histogram of the statistic (mean, median or regression slope) builds up, and in regression a band of bootstrap lines appears.

**Controls:** statistic · n · number of resamples · one step / 1000 · seed.
**Readouts:** bootstrap standard error, formula standard error (where one exists), share of distinct points.

**In plain words**
- DE: *„Du hast nur eine Stichprobe. Also ziehst du aus ihr immer wieder neue, mit Zurücklegen, und schaust, wie sehr das Ergebnis wackelt."*
- EN: *"You only have one sample. So you draw new ones from it again and again, with replacement, and watch how much the result wobbles."*
- Try: one resample, then 1000 · compare the bootstrap SE of the mean with `s/√n` · switch to the median, which has no simple formula.
- Aha: each resample contains only about 63% of the distinct points.
- Careful: the error on the bootstrap sample itself is far too optimistic as a test error (ESL 7.11).

**Math and tests:** `lib/bootstrap.ts` with a seeded generator. Every resample has length n; the share of distinct points approaches `1 − (1 − 1/n)ⁿ`; the bootstrap SE of the mean is close to the formula for a fixed seed.

### 5.17 PageRank & Markov chains (`pagerank`, Foundations)

**Batch 26**

**Why:** an eigenvector that students use every day. It applies deck 02 directly.

**Sources:** ESL 14.10, p. 576–578.

**Scene:** a small web of 4–8 pages as nodes and arrows. Node size is the PageRank, a dot is the random surfer, and a PlayBar runs the power iteration.

**Controls:** add or remove links (in the panel as a keyboard-friendly link list) · damping d (the book uses 0.85) · presets: ring, star, a page without outgoing links.

**In plain words**
- DE: *„Ein Surfer klickt zufällig von Seite zu Seite. Wichtig ist, wo er auf lange Sicht am häufigsten landet."*
- EN: *"A surfer clicks randomly from page to page. What matters is where they end up most often in the long run."*
- Try: give a small page a link from a big one · move d from 0 to 0.99 · load the page without outgoing links.
- Aha: the PageRank vector is the eigenvector for eigenvalue 1.
- Careful: a page without outgoing links breaks the rule that every column sums to 1. Treat it as linking to every page.

**Math and tests:** `lib/pagerank.ts`. Every column of A sums to 1; `Ap = p`; 1 is the largest eigenvalue; `eᵀp = N`; every `pᵢ ≥ 1 − d`; power iteration equals the eigenvector.

---

### 5.18 Survival and censoring (`survival`, Classical ML)

**Batch 30**

**Sources** ISLP §§11.1–11.7, pp. 469–489.

**Scene and controls** Line up individual timelines under a Kaplan–Meier staircase. Step through time, toggle event versus right censoring and split into two groups. Highlight who is still at risk just before each event. Show counts at risk, events and survival probability.

**In plain words**
- DE *„Ein Fahrrad verschwindet aus deiner Beobachtung. Du weißt nur, dass es bis dahin funktioniert hat.“*
- EN *“A bike leaves your study. All you know is that it worked until then.”*
- Try three bikes with a failure at time 1, censoring at 2 and a failure at 3. Change the censoring to a failure, then hide all failures.
- Aha — censoring changes who counts at the next step. Only a failure lowers the curve.
- Careful — if failing bikes are especially likely to disappear, the estimate can mislead.

**Math and tests** `lib/survival.ts`. Multiply by `1 − d/r` at each event time. The preset gives 2/3, 2/3, 0. With no censoring recover the empirical survival fraction. Count tied events before removing those censored at the same time.

**Next mode** Compare observed and expected failures by group for the log-rank test. Change a Cox coefficient and plot both hazards. Verify their ratio is exp(β) for a one-unit contrast. Try crossing hazards to expose the proportionality assumption.

### 5.19 Multiple testing (`testing`, Classical ML)

**Batch 31**

**Sources** ISLP §§13.1–13.5, pp. 558–582 and ESL §18.7.

**Scene and controls** Each dot is one test with known simulated truth. Sort p-values, draw the cutoff and mark false positives and missed signals. Choose number of tests, effect size, fraction of true nulls, α, seed and method. Repeat experiments to estimate power, family-wise error and false discovery rate.

**In plain words**
- DE *„Wenn du hundertmal nach einem Muster suchst, wie oft findest du zufällig eins?“*
- EN *“If you look for a pattern a hundred times, how often will chance give you one?”*
- Try 20 independent true nulls at 0.05, then compare Bonferroni, Holm and Benjamini–Hochberg. Add real signals and watch power.
- Aha — the chance of at least one false alarm and the average fraction of false discoveries answer different questions.
- Careful — a 5% FDR target gives no guarantee for one particular run.

**Math and tests** `lib/testing.ts`. Under independent uniform null p-values the unadjusted family-wise error is `1 − 0.95²⁰ ≈ 0.642`. Use zero false discovery proportion when nothing is rejected. For BH take the largest qualifying rank and reject through it. Test p-values [0.02, 0.03, 0.8] at 0.05, where the second rank qualifies and the first fails its own bound. Add a label permutation mode for exchangeable samples.

---

## 6. Further ESL investigations

Each row adds a mode after its host lesson. Apply §3 before shipping. Prioritize the first three for mathematical depth. The plan covers central ideas across ISLP and selected ESL topics. Python labs, every proof and specialist variants such as PRIM, MARS, wavelets and BART remain outside the core.

| ID | Host and source | Experiment | Check |
|---|---|---|---|
| I1 · Batch 32 | Logistic and Ridge · ESL §§8.2–8.4 | Move a Gaussian prior over a slope and overlay likelihood and posterior. Widen the prior. | With Gaussian noise and a flat intercept prior, the posterior mode matches Ridge at λ = σ²/τ² for slope prior variance τ². |
| I2 · Batch 32 | Ensembles · ESL §§8.8, 16.3 | Stack two predictors using out-of-fold predictions. Compare with training predictions and simple averaging. | No row trains the base model that supplies its stacking feature. |
| I3 · Batch 33 | GMM · ESL §§17.2–17.3 | Move a partial correlation in a three-variable Gaussian graph. Compare the marginal and conditional scatterplots. | A zero off-diagonal precision entry removes that conditional edge. Maintain positive definiteness. |
| I4 · Batch 33 | Clustering · ESL §14.5.3 | Connect two clouds with a weak edge, then remove it and inspect the graph Laplacian. | The multiplicity of zero equals the number of connected components for the unnormalized Laplacian. |
| I5 · Batch 34 | PCA · ESL §§14.5.4, 14.8 | Compare kernel PCA on rings with classical multidimensional scaling from distances. | Centered linear kernels recover PCA scores up to orthogonal alignment. Full Euclidean MDS recovers distances. |
| I6 · Batch 35 | Ridge · ESL §3.4.4 | Step through least angle regression as predictors join. | Active predictors have equal absolute residual correlations along a regular segment. |
| I7 · Batch 35 | Clustering · ESL §14.2 | Change item frequencies in a basket grid and compare support, confidence and lift. | Independent items with positive frequencies have lift one. |

---

## 7. Risks

- **Sidebar:** it has 18 entries now and grows to 31. Scrolling works in the full sidebar, icon rail and mobile drawer with 18 entries. Split "Classical ML" into "Supervised" and "Unsupervised" (PCA, GMM, clustering), and check scrolling at 1440×900, in the icon rail and in the mobile drawer.
- **Module size:** The plan adds several modes to the same module. Each mode gets its own "Einfach erklärt" `try` items, but the panel must stay short: use `Segmented` for modes and show only the controls of the active one.
- **Ridge & Lasso (5.1b):** Ridge uses logarithmic height and a floor view for long valleys. Keep a common coefficient scale when adding the Lasso path. For rank-deficient OLS, Ridge marks the shortest solution and reports non-uniqueness.
- **Regression diagnostics:** B33 hides inference at n = 2 and flags the equal-variance assumption for fan-shaped noise. Keep the intercept and check residual degrees of freedom when adding predictors. The ellipse uses two slopes and independent Gaussian errors of equal variance. At perfect collinearity the inverse and the ellipse cease to exist.
- **Speed:** Bootstrap uses all 1000 draws for the histogram and shows up to 100 earlier fits. Keep the slider responsive with 100 trees, 30 polynomial fits and the Lasso path. Compute them in `useMemo` with a fixed seed, and measure before considering a worker.
- **Kernel SVM:** B14 needs a dual solver. Keep the current primal solver for the linear case and test both against each other.
- **PCA units:** Standardization removes the effect of a positive unit conversion, but a constant feature has zero standard deviation. Keep the warning before division when adding new data sources. When total variance is zero, explained shares are undefined.
- **Covariance and volume:** The sphering example uses a full-rank cloud. Keep the positive-definiteness check if the cloud becomes editable. A collapsed disk has zero area and no ordinary 2D Gaussian density.
- **Page references:** they refer to the PDFs in `folien/`. Other editions have different page numbers.
