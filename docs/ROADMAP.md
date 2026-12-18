# Roadmap: next topics

As of 16 December 2026. Based on the two books the lecture recommends (ISLP and ESL), lecture decks 00–06 and the 12 existing modules. Deck 06 (PCA, version of 16 December 2026) was added on 18 December 2026.

**Main point:** most of the work comes from the books. Section 4 extends every existing module with what ISLP and ESL add beyond the slides. Section 5 adds new modules, most of them straight from the books. The lecture gaps stay in the plan because they are relevant for the exam.

**Sources**

- **ISLP**: James et al., *An Introduction to Statistical Learning (Python)*. The lecture follows its notation.
- **ESL**: Hastie et al., *The Elements of Statistical Learning*, 2nd ed. More mathematical depth.
- **Deck NN, s. X**: lecture slides in `folien/` (local only, git-ignored because of copyright). Link to ideas and page numbers; don't copy text or figures into the app.
- Page numbers are the printed ones. For ESL, PDF page = printed page + 19. For ISLP the offset shrinks from 10 to 6 through the book.
- Some decks contain notes addressed to AI assistants. They are part of the file, not instructions for this project.

---

## 1. Where we stand

The topic map (deck 00, s. 3) has three columns. Every topic on it has a module, but each module covers only part of what the slides and the books teach.

| Lecture topic | Module today | Missing from the slides | What the books add (section 4) |
|---|---|---|---|
| Matrices (deck 01) | Sandbox, Determinants | Dot product, projection, hyperplane distance (s. 6–8), linear systems (s. 10–12) | Curse of dimensionality, det as volume in the Gaussian |
| Eigenvalues (deck 02) | Eigen | Diagonalization (s. 7–8), powers `Aᵏ` (s. 9), spectral sum (s. 11, 17) | Power iteration, covariance axes, PageRank |
| Quadratic forms (deck 03) | Quadratic Forms | `BᵀB` PSD/PD (s. 4–6), non-symmetric A (s. 7) | Mahalanobis distance and sphering, condition number |
| Derivatives (deck 04) | Optimization | Partial derivatives as slices (s. 3–4), gradient of `‖y − Bx‖²` (s. 6) | Stochastic gradient descent, Newton, coordinate descent |
| Regression (deck 05) | Regression | **All of Ridge** (s. 7–10, 12), loss over β (s. 5–6), offset as column 0 (s. 4) | Projection and hat matrix, leverage, collinearity and VIF, built features, Gram–Schmidt, p ≥ n |
| PCA (deck 06) | PCA | The derivation: variance along a chosen direction v (s. 3–4), v in eigenvector coordinates (s. 6), variance as a weighted mean of the eigenvalues (s. 7), second component under orthogonality (s. 8), `Σ̂ = (1/n)XᵀX` with standardized data (s. 9–10), spectral sum (s. 5, 11). The app also divides by n − 1 and doesn't standardize, so its numbers differ from the slides | Variance explained, scaling, best low-rank fit, PCR |
| SVM | SVM | No deck yet | Kernels, hinge loss, perceptron, more than two classes |
| Mixture of Gaussians & EM | GMM & EM | No deck yet | k-means, local optima and BIC, EM as a lower bound |
| Neural networks & training | NN training | No deck yet | Test data, weight decay, early stopping, dropout, start values, softmax |
| Image models | ResNet | No deck yet | Nothing on residual nets; convolution is a new module (5.8) |
| Sequence models | Attention | No deck yet | Bag of words versus order; RNN is a new module (5.9) |

Not on the map at all, but central in both books: nearest neighbours, trees and ensembles, clustering, SVD, splines, the bootstrap. These become new modules 5.10–5.17.

---

## 2. Order

Effort is relative: S = extension of an existing module, M = new module on existing building blocks, L = new module with new math or a new kind of scene.

| # | Topic | Type | Effort | Main source |
|---|---|---|---|---|
| **Phase 0: deck 06, taught now** | | | | |
| 0 | PCA E5–E9 | extension | S each | Deck 06 |
| **Phase 1: book extensions to existing modules** | | | | |
| 1 | Regression B1–B6 | extension | S each | ISLP 3, 6.4; ESL 3.2 |
| 2 | PCA B7–B10 | extension | S each | ISLP 12.2, 6.3; ESL 14.5 |
| 3 | Optimization B11–B13 | extension | S each | ISLP 10.7; ESL 3.8, 4.4 |
| 4 | SVM B14–B18 | extension | S each, B14 M | ISLP 9.3–9.5; ESL 4.5, 12.3 |
| 5 | GMM & EM B19–B21 | extension | S each | ISLP 12.4; ESL 7.7, 8.5, 14.3 |
| 6 | NN training B22–B25 | extension | S each | ISLP 10.7, 4.3.5; ESL 11.5 |
| 7 | Eigen, Quadratic, Determinants B26–B30 | extension | S each | ESL 3.4, 4.3, 14.10 |
| 8 | Attention, nD view B31–B32 | extension | S each | ISLP 10.4; ESL 2.5 |
| **Phase 2: new modules in both lecture and books** | | | | |
| 9 | Ridge & Lasso | new, `ridge` | L | Deck 05; ISLP 6.2; ESL 3.4 |
| 10 | Logistic regression | new, `logistic` | M | ISLP 4.3; ESL 4.4 |
| 11 | Bias, variance & cross-validation | new, `biasvar` | L | ISLP 2.2, 5.1, 6.1; ESL 7 |
| 12 | Discriminant analysis | new, `lda` | M | ISLP 4.4–4.5; ESL 4.3 |
| 13 | Diagonalization, dot product, linear systems | new ×3 | M each | Decks 01–02 |
| 14 | Lecture extensions E1–E4 | extension | S | Decks 02–05 |
| **Phase 3: new modules from the books** | | | | |
| 15 | SVD & low rank | new, `svd` | L | ESL 3.4.1, 14.5; ISLP 12.3 |
| 16 | Nearest neighbours | new, `knn` | M | ISLP 2.2.3, 3.5; ESL 2.3, 13.3 |
| 17 | Decision trees | new, `tree` | L | ISLP 8.1; ESL 9.2 |
| 18 | Bagging, random forests & boosting | new, `ensemble` | L | ISLP 8.2; ESL 8.7, 10, 15 |
| 19 | Clustering | new, `cluster` | M | ISLP 12.4; ESL 14.3 |
| 20 | Splines & smoothers | new, `splines` | L | ISLP 7; ESL 5 |
| 21 | Bootstrap | new, `bootstrap` | M | ISLP 5.2; ESL 7.11, 8.2 |
| 22 | PageRank & Markov chains | new, `pagerank` | M | ESL 14.10 |
| **Phase 4: neural networks** | | | | |
| 23 | Convolution & pooling | new, `conv` | L | ISLP 10.3 |
| 24 | Recurrent networks | new, `rnn` | M | ISLP 10.5 |

Phase 0 comes first because deck 06 is being taught right now and the PCA module doesn't show its derivation. Phase 1 comes next because every item makes a module students already use deeper, and each one is small. If an exam is close, move phase 2 (Ridge first) ahead. When a new deck arrives, compare it with section 1 and move its topics forward.

---

## 3. Rules for every new module

New modules look, read and behave like the existing 12. A module is done when all of this holds.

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

---

## 4. Book extensions to existing modules

This is the main part of the plan. Each item is a new mode, toggle, preset or readout inside an existing module, not a new page. The rules from section 3 apply to every item:

- All new strings in `en.ts` and `de.ts`.
- At least one new `try` in the module's "Einfach erklärt" block, plus an `aha` or `pitfall` where the item changes the picture.
- Math in `src/lib` with property tests.
- A keyboard path for everything on the canvas.

The "In plain words" lines below are drafts: write the German first, then the English, then check both against the running app.

### 4.1 Regression (ISLP 3, 6.4; ESL 3.2)

**B1 Projection view.** A toggle switches to observation space for n = 3. It shows y, the plane spanned by the columns of X, ŷ as the foot of the perpendicular and the residual at a right angle.
- Source: ESL 3.2, p. 44–46 (Fig. 3.2).
- Tests: `hatMatrix()` with `H² = H`, `Hᵀ = H`, `tr H = p + 1`, `Xᵀ(y − ŷ) = 0`.
- DE: *„ŷ ist der Schatten von y auf der Ebene, die deine Spalten aufspannen."* EN: *"ŷ is the shadow of y on the plane your columns span."*

**B2 Leverage and outliers.** Point size shows the leverage `hᵢᵢ`; a readout gives the studentized residual. Dragging one point far out in x shows how a single point tilts the line.
- Source: ISLP 3.3.3, p. 100–109 (leverage statistic p. 106).
- Tests: `Σ hᵢᵢ = p + 1`, `1/n ≤ hᵢᵢ ≤ 1`.
- Careful: an outlier with low leverage barely moves the line. A point with high leverage can dominate the fit without a large residual.

**B3 Collinearity, standard errors and VIF.** The loss view draws the confidence ellipse of β̂, which is a level set of the same bowl. Make the two columns nearly equal and watch it stretch. This leads straight into Ridge (5.1).
- Source: ISLP 3.1.2, p. 73–77; 3.3.3, p. 106–109 (VIF p. 108).
- Tests: `Var(β̂) = σ²(XᵀX)⁻¹` matches a seeded simulation; `VIFⱼ = 1/(1 − R²ⱼ) ≥ 1`.

**B4 Features you build yourself.** Add x², an interaction x₁x₂ or a dummy for a category. The fitted curve bends, but the model stays linear in β, so the same normal equation solves it.
- Source: ISLP 3.3.1–3.3.2, p. 91–100; 7.1–7.3, p. 290–294.
- Tests: quadratic data with an x² column is fit exactly; one dummy per category plus the offset gives a singular `XᵀX`, which is reported, not computed.
- Aha: "linear" means linear in the coefficients, not in x.

**B5 Successive orthogonalization.** A PlayBar turns the columns into orthogonal `z₁, z₂, …` (Gram–Schmidt). The last coefficient equals `⟨z_p, y⟩ / ⟨z_p, z_p⟩`.
- Source: ESL 3.2.3, p. 52–56 (Algorithm 3.1).
- Tests: the z are orthogonal; the coefficient equals the OLS one; `QR` reproduces X.
- Aha: a coefficient measures what `x_j` adds after the other columns have been taken out. That is why it changes when you add a column.

**B6 More features than observations.** Slider p up to n. With p + 1 = n the line goes through every training point, whatever y is, and the test error explodes.
- Source: ISLP 6.4.2, p. 263–265.
- Tests: for random X with p + 1 = n, the training RSS is 0 and `R² = 1`.

### 4.2 PCA (deck 06; ISLP 12.2, 6.3; ESL 14.5, 3.5)

**From deck 06 first.** The module shows the result (arrows = eigenvectors of Σ) but not the derivation the slides teach. German terms from the deck: Hauptkomponente, Ladungsvektor, empirische Kovarianzmatrix, Spektralzerlegung, Summenform, gewichtetes Mittel.

**E5 Choose a direction yourself.** A new mode "Richtung v": the student turns a unit vector v (two angle sliders, or one in a 2D preset). The projections `zᵢ = xᵢᵀv` appear as dots on the line of v and as a strip below it. A readout shows the variance `vᵀΣ̂v`. It is largest exactly at `q₁`, where it equals `λ₁`.
- Source: deck 06, s. 2–4. ISLP 12.2.1, p. 505–508.
- Tests: the mean of `zᵢ²` equals `vᵀΣ̂v` for any unit v; over a dense grid of directions the maximum lies at `±q₁` with value `λ₁`.
- DE: *„Leuchte mit einer Taschenlampe von der Seite auf die Punktwolke. Der Schatten an der Wand ist mal schmal, mal breit. Gesucht ist die Richtung mit dem breitesten Schatten."* EN: *"Shine a torch on the point cloud from the side. Its shadow on the wall is sometimes narrow, sometimes wide. You are looking for the direction with the widest shadow."*

**E6 v in eigenvector coordinates.** Next to E5, bars show `a_m = q_mᵀv` and the weights `a_m²`, which always add up to 1. The variance is drawn as the weighted mean `Σ λ_m a_m²`: a marker between `λ_p` and `λ₁` that only reaches `λ₁` when all the weight is on `q₁`.
- Source: deck 06, s. 6–7.
- Preset from s. 6: eigenvectors `(1, 1)/√2` and `(−1, 1)/√2`, `v = (cos 75°, sin 75°) = (0.26, 0.97)`, giving `a = (0.87, 0.50)` and weights 0.75 and 0.25 (checked).
- Tests: `Σ a_m² = 1` for every unit v; `vᵀΣ̂v = Σ λ_m a_m²`; the result always lies between `λ_p` and `λ₁`.
- Aha: an average can never be larger than its largest value. That is the whole proof that `q₁` wins.

**E7 The second component.** A switch "orthogonal to q₁" restricts v to the plane perpendicular to `q₁` (`a₁ = 0`). The maximum is then at `q₂` with variance `λ₂`, and so on.
- Source: deck 06, s. 8.
- Tests: restricted to `a₁ = 0`, the maximum is `λ₂` at `±q₂`; `Var(Z_m) = λ_m` for the scores of every component.

**E8 Building the covariance matrix.** Show `Σ̂ = (1/n)XᵀX` for centered and standardized data, with one entry highlighted as a sum of products over all observations. Add a switch for `1/n` (slides) versus `1/(n − 1)` (today's module, `ml-matrix`) and for standardizing, so the numbers match the slides. With standardizing on, the diagonal is 1 and the rest are correlations.
- Source: deck 06, s. 9–10. Also fixes a silent mismatch: today the module uses `1/(n − 1)` on unstandardized data.
- Tests: `(1/n)XᵀX` equals the entry-by-entry sum; it is symmetric; after standardizing the diagonal is exactly 1; the `1/n` and `1/(n − 1)` versions differ by the factor `(n − 1)/n` and have the same eigenvectors.
- Careful: dividing by n or n − 1 changes the eigenvalues but not the directions.

**E9 Spectral sum.** Show `Σ̂` as the sum of the rank-one layers `λ_m q_m q_mᵀ`, with a toggle per layer.
- Source: deck 06, s. 5 and 11.
- Preset from s. 11: `(6 2; 2 3) = 7·(1/5)(4 2; 2 1) + 2·(1/5)(1 −2; −2 4)` with `q₁ = (2, 1)/√5`, `q₂ = (−1, 2)/√5` (checked). The same matrix is already in E2 and 5.2, so all three modules share it.
- Tests: the layers add up to `Σ̂`; each layer has rank 1; `q_m q_mᵀ` is a projection (`P² = P`).

**From the books:**


**B7 Proportion of variance explained.** Scree plot and cumulative curve in the panel.
- Source: ISLP 12.2.3, p. 510–512.
- Tests: `PVEₘ = λₘ / Σλ`, sums to 1, never increases with m.

**B8 Scaling matters.** A "standardize" toggle, plus a slider that changes the unit of one feature. Without standardizing, the first component swings toward the feature with the largest numbers.
- Source: ISLP 12.2.4, p. 512–515.
- Tests: PCA on standardized data equals the eigendecomposition of the correlation matrix.
- DE: *„Miss eine Größe in Millimetern statt Metern, und plötzlich hält PCA sie für das Wichtigste."* EN: *"Measure one feature in millimetres instead of metres, and PCA suddenly thinks it matters most."*

**B9 Best low-dimensional fit.** Shows the reconstruction of every point from the first M components and the residual lines.
- Source: ISLP 12.2.2, p. 508–510; ESL 14.5.1, p. 534–536.
- Tests: the squared reconstruction error equals `(n − 1)·Σ` of the dropped eigenvalues.

**B10 Principal components regression.** Regress y on the first M components and compare the coefficients with Ridge.
- Source: ISLP 6.3.1, p. 254–260; ESL 3.5.1, p. 79–80 (Fig. 3.17).
- Tests: M = p equals OLS.
- Aha: PCR drops the small directions completely, while Ridge only shrinks them.

### 4.3 Optimization (ISLP 10.7; ESL 3.8, 4.4)

**B11 Stochastic gradient descent.** A minibatch slider on the regression loss: the path jitters but still finds the valley.
- Source: ISLP 10.7.2, p. 429–431.
- Tests: the mean over all minibatch gradients equals the full gradient; with a small step the loss falls on average.
- DE: *„Statt die ganze Klasse zu fragen, fragst du jedes Mal nur fünf Leute. Die Richtung ist ungenauer, aber du bist viel schneller."* EN: *"Instead of asking the whole class, you ask five people each time. The direction is less exact, but you are much faster."*

**B12 Newton's method.** On a quadratic surface one Newton step lands exactly in the minimum. On the other surfaces, compare it with gradient descent.
- Source: ESL 4.4.1, p. 120–122 (Newton–Raphson, IRLS).
- Tests: one step solves a quadratic exactly; the Hessian matches the numerical one.

**B13 Coordinate descent.** Move along one axis at a time, which gives a staircase path. This is how the Lasso in 5.1 is solved.
- Source: ESL 3.8.6, p. 92–93.
- Tests: the objective never increases; it converges to the minimum of a positive definite quadratic.

### 4.4 SVM (ISLP 9.3–9.5; ESL 4.5, 12.3)

**B14 Kernel trick in 3D.** Lift `(x₁, x₂)` to `(x₁, x₂, x₁² + x₂²)`: a ring-shaped class becomes separable by a flat plane. Then show the polynomial and radial kernel boundaries back in 2D. Effort M, because it needs a dual (SMO) solver.
- Source: ISLP 9.3, p. 377–382; ESL 12.3, p. 423–426.
- Tests: the Gram matrix is PSD; the degree-2 polynomial kernel equals the dot product of its explicit feature map; the linear kernel reproduces the current solver.
- DE: *„Zwei Münzsorten liegen gemischt auf dem Tisch, die eine in der Mitte, die andere außen. Hebst du die äußeren an, trennt sie ein flaches Brett."* EN: *"Two kinds of coins lie on a table, one kind in the middle, the other around it. Lift the outer ones and a flat board separates them."*

**B15 Loss view.** Hinge, logistic and 0/1 loss as curves over `y·f(x)`. The SVM is hinge loss plus a Ridge penalty.
- Source: ISLP 9.5, p. 384–386; ESL 12.3.2, p. 426–428.
- Tests: the hinge loss is 0 exactly when `y·f(x) ≥ 1`; minimizing loss plus penalty gives the current solver's solution.

**B16 C convention.** A note under "Careful": in ISLP, C is a budget for violations, so a large C means a *wider* margin. Our C is the penalty and works the other way round.
- Source: ISLP 9.2.2, p. 374–376.

**B17 Perceptron mode.** Rosenblatt's rule finds *some* separating line; which one depends on the start and the order of the points. On non-separable data it never stops.
- Source: ESL 4.5.1, p. 130–132.
- Tests: on separable data it stops with every point correct.
- Aha: the SVM picks the one line with the widest margin; the perceptron takes whatever it reaches first.

**B18 More than two classes.** One-versus-one and one-versus-all regions for three classes.
- Source: ISLP 9.4, p. 383–384.
- Tests: every point gets exactly one class; with two classes both schemes equal the binary SVM.

### 4.5 GMM & EM (ISLP 12.4; ESL 7.7, 8.5, 14.3)

**B19 k-means mode.** Hard assignment and round clusters; it is the limiting case of EM with equal, shrinking variances. It shares `lib/cluster.ts` with module 5.13.
- Source: ISLP 12.4.1, p. 521–525; ESL 14.3.6–14.3.7, p. 509–512.
- Tests: the k-means objective never increases; EM with variance → 0 gives the k-means assignment.

**B20 Local optima and the choice of K.** "10 random starts" overlays the results; a readout shows BIC over K.
- Source: ISLP 12.4.1, p. 521–525; ESL 7.7, p. 233–235.
- Tests: the best of all starts is at least as good as each start; BIC matches its formula.
- Careful: a higher likelihood with more components does not mean a better model.

**B21 EM as climbing a lower bound.** Log-likelihood per iteration, with the bound EM maximizes in each step.
- Source: ESL 8.5.2–8.5.3, p. 276–279.
- Tests: the log-likelihood never decreases; the bound touches the log-likelihood after every E-step.

### 4.6 NN training (ISLP 10.7, 4.3.5, 10.2; ESL 11.5)

**B22 Test data, weight decay and early stopping.** Held-out test points and a train/test curve. The text already warns that 100% training accuracy proves little; this shows it.
- Source: ISLP 10.7.2, p. 429–431; ESL 11.5.2, p. 398.
- Tests: weight decay adds `2λw` to the gradient (numerical check); test points never enter the gradient.

**B23 Dropout.** A toggle; switched-off hidden units are greyed out during training.
- Source: ISLP 10.7.3, p. 431.
- Tests: with inverted scaling, the expected activation equals the activation without dropout.

**B24 Start values and input scaling.** All-zero initialization keeps every hidden unit identical forever; unscaled inputs slow training down.
- Source: ESL 11.5.1 and 11.5.3, p. 397–398.
- Tests: with zero initialization the hidden units stay identical after any number of steps.
- DE: *„Wenn alle Schüler mit derselben Antwort anfangen und dieselbe Rückmeldung bekommen, lernen sie für immer dasselbe."* EN: *"If every student starts with the same answer and gets the same feedback, they learn exactly the same thing forever."*

**B25 Three classes with softmax.**
- Source: ISLP 4.3.5, p. 144–146; 10.2, p. 402–406.
- Tests: the softmax outputs sum to 1; the gradient `p − y` matches the numerical derivative.

### 4.7 Eigen, Quadratic Forms, Determinants (ESL 3.4.1, 4.3, 14.10)

**B26 Power iteration (Eigen).** "Apply A again" normalizes x after each step. A readout shows the angle to the dominant eigenvector and the speed `|λ₂/λ₁|`. This leads to PageRank (5.17).
- Source: ESL 14.10, p. 576–578.
- Tests: converges to the dominant eigenvector when `|λ₁| > |λ₂|`; the error shrinks by about `|λ₂/λ₁|` per step.

**B27 Covariance preset (Eigen).** The covariance matrix of a point cloud: its eigenvectors are the axes of the ellipse and its eigenvalues the variances along them. This links Eigen to PCA and GMM.
- Source: ISLP 12.2.1, p. 505–508; ESL 4.3, p. 113.
- Tests: the variance along an eigenvector equals its eigenvalue.

**B28 Mahalanobis distance and sphering (Quadratic Forms).** Mode with `A = Σ⁻¹`: the level sets are ellipses of equal Gaussian density. Sphering with `Σ^(−1/2)` turns them into circles.
- Source: ESL 4.3, p. 108–113.
- Tests: sphered data has covariance I; the Mahalanobis distance equals the Euclidean distance after sphering.

**B29 Condition number (Quadratic Forms).** Readout `λ_max / λ_min` and how long the valley is. Preset `XᵀX` of nearly equal columns, then add `λI`.
- Source: ESL 3.4.1, p. 64–66.
- Tests: for positive definite A and λ > 0, `cond(A + λI) < cond(A)`.

**B30 Determinant in the Gaussian (Determinants).** The unit circle is mapped to an ellipse of area `π·|det A|`; the same factor appears as `√det Σ` in the Gaussian density and as `log det Σ` in QDA (5.7).
- Source: ESL 4.3, p. 110 (eq. 4.12).
- Tests: the area of the image of the unit disk equals `π·|det A|`.

### 4.8 Attention and the nD view (ISLP 10.4–10.5; ESL 2.5)

**B31 Does order matter? (Attention).** A "shuffle tokens" toggle: without positional encoding the outputs are shuffled in the same way, like the bag-of-words model in ISLP.
- Source: ISLP 10.4, p. 413–416; 10.5.1, p. 418–420 (word embeddings).
- Tests: with positional encoding off, permuting the inputs permutes the outputs.

**B32 Curse of dimensionality (Sandbox, nD view).** It is the only view without "In plain words"; add it. In 10 dimensions, a cube that holds 10% of the data needs about 80% of every edge.
- Source: ESL 2.5, p. 22–27.
- Tests: the edge length is `r^(1/p)`.

**ResNet:** neither book covers residual networks. Data augmentation (ISLP 10.3.4, p. 411) belongs to convolution (5.8).

### 4.9 Extensions from the lecture slides

E5–E9 from deck 06 are listed under PCA in 4.2.

| # | Module | Change | Source |
|---|---|---|---|
| E1 | Regression | Call the column of ones `x₀` and its coefficient `β₀`, as on the slides. Today they are `x₁` and `β₁`. | Deck 05, s. 4 |
| E2 | Eigen | Presets `(4 2; 1 3)` and `(6 2; 2 3)`, so the hand calculation can be checked | Deck 02, s. 3–5, 11 |
| E3 | Quadratic Forms | Second mode "BᵀB": enter B, see the form `‖Bx‖²`. With dependent columns the bowl becomes a valley. Also split a non-symmetric A into its symmetric part and the rest. | Deck 03, s. 4–7 |
| E4 | Optimization | Toggle "partial derivatives": two slices through the surface with their slopes. Preset `2x² + 2xy + 2y²` from the slides, with gradient (2, 1) at (0.5, 0). | Deck 04, s. 3–4 |

---

## 5. New modules

### 5.1 Ridge & Lasso (`ridge`, Classical ML)

**Why first:** Ridge is half of deck 05 and the app doesn't have it. It also ties together what is already there: the valley from Quadratic Forms, the singular case from Regression and the descent from Optimization.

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
- Ridge: the gradient `−2Xᵀ(y − Xβ) + 2λβ` is 0; λ = 0 equals OLS; `‖β̂‖` never grows with λ; the solution exists for identical columns.
- Lasso: the KKT conditions hold; with orthonormal columns it equals soft thresholding.
- **Watch out:** ESL writes the Lasso with `½·RSS`, ISLP without the ½. We use `RSS + λΣ|βⱼ|`, so the threshold is `λ/2`.

**Book additions**
- Lasso path over λ with the coefficients that hit exactly 0, and λ chosen by cross-validation (ISLP 6.2.3, p. 252–253).
- Shrinkage per singular direction `d²/(d² + λ)` next to PCR, which keeps or drops directions (ESL 3.4.1, p. 64–66; Fig. 3.17).
- Subset selection as the third option: best subset gives a hard cut, Lasso a soft one (ESL 3.4.3, p. 69–73).

### 5.2 Diagonalization & matrix powers (`diagonalization`, Foundations)

**Sources:** deck 02, s. 7–11 and 12–17.

**Scene:** one vector and the grid pass through three steps: `P⁻¹` converts to eigenvector coordinates, `D` stretches along the axes, `P` converts back. A second mode applies A again and again and shows the points `x, Ax, A²x, …`.

**Controls:** matrix · step-by-step / powers · PlayBar over the three steps · exponent k · start vector.

**Presets from the slides:** `(4 2; 1 3)` with `x = (3, 3)`, which gives `(2, 1) → (10, 2) → (18, 12)`; `A² = (18 14; 7 11)`; symmetric `(6 2; 2 3)` with λ = 7 and 2; shear and 90° rotation as counterexamples.

**In plain words**
- DE: *„Ein Möbelstück passt nicht gerade durch die Tür. Du drehst es, schiebst es durch und drehst es zurück. Genau so macht die Diagonalisierung eine schwierige Matrix einfach."*
- EN: *"A piece of furniture doesn't fit through the door straight on. You turn it, push it through and turn it back. Diagonalization makes a difficult matrix easy in just the same way."*
- Try: step through the three stages · raise k and watch every start vector tilt toward the direction with the largest |λ| · load the shear, where the second direction is missing.
- Aha: in eigenvector coordinates a matrix only stretches, so `Aᵏ` just needs `λᵏ`.
- Careful: not every matrix can be diagonalized. Symmetric ones always can, and then `P⁻¹ = Qᵀ`.

**Math and tests:** `diagonalize()` in `lib/math.ts`. `PDP⁻¹ = A`; `PDᵏP⁻¹` equals repeated multiplication; for symmetric A, `QᵀQ = I` and `Σ λₘqₘqₘᵀ = A`; defective and complex cases are reported, not computed.

**Leads to:** 5.9, where `λᵏ` explains exploding and vanishing gradients.

### 5.3 Dot product, projection & hyperplane (`dot`, Foundations)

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

### 5.4 Linear systems & rank (`systems`, Foundations)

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

### 5.5 Logistic regression (`logistic`, Classical ML)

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

**Why:** this is the reason behind Ridge, the choice of C, K and γ, and early stopping. ISLP calls it one of the book's most important recurring themes.

**Sources:** ISLP 2.2.1–2.2.2, p. 29–34; 5.1, p. 202–209. ESL 7.3, p. 223–224; the wrong way to cross-validate 7.10.2, p. 245–246.

**Scene:** a true curve, a noisy sample and a polynomial fit. "Draw 30 samples" overlays 30 fits: their spread is the variance, the gap between their average and the true curve is the bias. The panel shows training and test error against flexibility.

**Controls:** flexibility · noise · n · new sample / 30 samples · optional Ridge penalty · k-fold view with the held-out part highlighted.

**Setup (already checked):** `f(x) = sin 3x` on [−1, 1], n = 20, σ = 0.3, 100 samples. The median test error is 0.29 with 2 coefficients, 0.12 with 4 and 0.23 with 8, while the training error keeps falling.

**In plain words**
- DE: *„Wer für die Prüfung nur die alten Aufgaben auswendig lernt, scheitert an neuen. Wer sich nur einen einzigen Satz merkt, scheitert an allen. Gut ist etwas dazwischen."*
- EN: *"If you only memorize old exam questions, you fail the new ones. If you only remember a single sentence, you fail them all. The sweet spot is in between."*
- Try: raise the flexibility and watch both errors · overlay 30 samples at low and at high flexibility · increase n (the wild fits calm down).
- Aha: expected test error = bias² + variance + noise. Only the first two depend on the model.
- Careful: a low training error proves nothing. And if you pick features using all the data before cross-validating, the estimate is far too good.

**Math and tests:** `lib/polyfit.ts` with an orthogonal basis. The three parts add up to the simulated test error; training error never rises with flexibility; every observation is held out exactly once; the LOOCV shortcut (ISLP 5.2) equals refitting n times.

**Stretch goal:** double descent (ISLP 10.8, p. 432–435). With random x values and plain polynomials the error peaks near 10¹⁰ in a quick test, so it would need the book's natural splines and a logarithmic axis.

**Book additions**
- Validation-set split with a new random split each time: the estimate jumps around (ISLP 5.1.1, p. 202–204).
- Choosing the number of features with Cp, AIC and BIC next to cross-validation (ISLP 6.1.3, p. 235–240).

### 5.7 Discriminant analysis (`lda`, Classical ML)

**Why:** it joins three existing modules: the ellipses from GMM, the eigenvalues from Eigen and the projection from PCA. It also fixes a misconception the PCA module already warns about: most spread is not best separation.

**Sources:** ISLP 4.4.1–4.4.3, p. 147–158. ESL 4.3, p. 106–116 (between LDA and QDA p. 112, sphering p. 113, Fisher p. 114–116).

**Scene:** two or three Gaussian classes with ellipses and boundary. PlayBar "sphering": the shared covariance becomes a circle, and the boundary becomes the perpendicular bisector between the means. Second view: projection onto one line, with the LDA and PCA directions side by side.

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

**Why:** it explains PCA, Ridge shrinkage and the pseudo-inverse in one picture, and ESL uses it for exactly that.

**Sources:** ESL 3.4.1, p. 64–66; 14.5.1, p. 534–536. ISLP 12.2.2, p. 508–510; 12.3, p. 515–520 (matrix completion).

**Scene, mode 1:** the unit circle goes through three steps on a PlayBar: `Vᵀ` rotates, `Σ` stretches, `U` rotates. This works for 2×2, 3×3 and a 3×2 matrix. **Mode 2:** a small generated grayscale pattern (no photo, so offline and copyright-free) is rebuilt from k rank-one layers. **Mode 3:** hide entries of a matrix and fill them in by repeated low-rank approximation (ISLP Algorithm 12.1).

**Controls:** mode · matrix · rank k · share of hidden entries.
**Readouts:** singular values, `‖A − A_k‖_F`, share of energy kept.

**In plain words**
- DE: *„Jede Matrix ist Drehen, Strecken, Drehen. Mehr passiert nie."*
- EN: *"Every matrix is rotate, stretch, rotate. Nothing else ever happens."*
- Try: step through the three stages · raise k from 1 to 5 in the image · hide 30% of the entries and fill them in.
- Aha: PCA is the SVD of the centered data, and Ridge shrinks each singular direction by `d²/(d² + λ)`.
- Careful: the signs of the singular vectors are arbitrary; only the pairs `uⱼ, vⱼ` matter.

**Math and tests:** `svd()` in `lib/math.ts` (or `ml-matrix`). `UΣVᵀ = A`; U and V orthonormal; `σ²` are the eigenvalues of `AᵀA`; Eckart–Young: `‖A − A_k‖²_F = Σ_{j>k} σⱼ²`; in matrix completion the error on the observed entries never rises.

### 5.15 Splines & smoothers (`splines`, Classical ML)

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

## 6. Later and left out

**Later, if there is time**
- **Spectral clustering** with the eigenvectors of a graph Laplacian (ESL 14.5.3, p. 544–547). It builds on 5.13 and 5.17.
- **Kernel PCA** (ESL 14.5.4, p. 547–550) and **multidimensional scaling** (ESL 14.8, p. 570–572). They build on B14 and 5.14.
- **Kernel density estimation** (ESL 6.6, p. 208–212) next to GMM.
- **Least angle regression** (ESL 3.4.4, p. 73–79) as a third path in 5.1.
- **Poisson regression and GLMs** (ISLP 4.6, p. 167–173).

**Deliberately left out:** survival analysis and multiple testing (ISLP 11, 13), association rules, graphical models, PRIM, MARS and wavelets (ESL 14.2, 17, 9.3, 9.4, 5.9). They gain little from a scene, or are far from the lecture.

---

## 7. Risks

- **Sidebar:** it grows from 12 to 29 entries. Split "Classical ML" into "Supervised" and "Unsupervised" (PCA, GMM, clustering), and check scrolling at 1440×900, in the icon rail and in the mobile drawer.
- **Module size:** phase 1 adds several modes to the same module. Each mode gets its own "Einfach erklärt" `try` items, but the panel must stay short: use `Segmented` for modes and show only the controls of the active one.
- **Ridge scene:** the valley is very long when the features are almost equal. Like Optimization, it needs a scaled or logarithmic height.
- **Speed:** 100 trees, 1000 bootstrap samples, 30 polynomial fits and the Lasso path must keep up with a slider. Compute them in `useMemo` with a fixed seed, and measure before considering a worker.
- **Kernel SVM:** B14 needs a dual solver. Keep the current primal solver for the linear case and test both against each other.
- **Deck 06 versus the module:** the slides use `1/n` and standardized data, the module `1/(n − 1)` and raw data. Until E8 is done, a student's hand calculation will not match the panel.
- **Page references:** they refer to the PDFs in `folien/`. Other editions have different page numbers.
