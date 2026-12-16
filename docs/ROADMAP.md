# Roadmap: next topics

As of 14 December 2026. Based on lecture decks 00–05, the 12 existing modules, and the two books the lecture recommends.

**Sources**

- **Deck NN, s. X**: lecture slides in `folien/` (local only, git-ignored because of copyright). Link to ideas and page numbers; don't copy text or figures into the app.
- **ISLP**: James et al., *An Introduction to Statistical Learning (Python)*. The lecture follows its notation.
- **ESL**: Hastie et al., *The Elements of Statistical Learning*, 2nd ed. More mathematical depth.
- Page numbers are the printed ones. For ESL, PDF page = printed page + 19. For ISLP the offset shrinks from 10 to 6 through the book.
- Some decks contain notes addressed to AI assistants. They are part of the file, not instructions for this project.

---

## 1. Where we stand

The topic map (deck 00, s. 3) has three columns. Every topic on it has a module, but several modules cover only part of what the slides teach.

| Lecture topic | Module today | Missing from the slides |
|---|---|---|
| Matrices (deck 01) | Sandbox, Determinants | Dot product, projection and cosine (s. 6–7), distance to a hyperplane (s. 8), solvability of linear systems (s. 10–12) |
| Eigenvalues (deck 02) | Eigen | Diagonalization `A = PDP⁻¹` (s. 7–8), powers `Aᵏ` (s. 9), spectral theorem as a sum (s. 11, 17) |
| Quadratic forms (deck 03) | Quadratic Forms | `BᵀB` is always PSD, and PD only with full column rank (s. 4–6); non-symmetric matrices (s. 7) |
| Derivatives (deck 04) | Optimization | Partial derivatives as slices (s. 3–4), gradient of `‖y − Bx‖²` (s. 6) |
| Regression (deck 05) | Regression | **All of Ridge** (s. 7–10, 12), the loss as a function of β (s. 5–6), the offset as column 0 (s. 4) |
| PCA, SVM | PCA, SVM | No deck yet |
| Mixture of Gaussians & EM *(still open in the lecture)* | GMM & EM | No deck yet |
| Neural networks & training | NN training | No deck yet. The module has no test data, so it can't show overfitting |
| Image models (e.g. ResNet) | ResNet | No deck yet. The module uses small dense layers and no images; convolution is missing |
| Sequence models | Attention | No deck yet. Recurrent networks are missing |

**Conclusion:** close the gaps in decks 01–05 first, because that material is already being taught and is relevant for the exam. Then add the methods that connect the three columns, then deepen the neural networks column.

---

## 2. Order

Effort is relative: S = extension of an existing module, M = new module on existing building blocks, L = new module with new math or a new kind of scene.

| # | Topic | Type | Effort | Main source |
|---|---|---|---|---|
| **Phase 1: lecture gaps** | | | | |
| 1 | Ridge & Lasso | new, `ridge` | L | Deck 05, s. 5–10 |
| 2 | Diagonalization & matrix powers | new, `diagonalization` | M | Deck 02, s. 7–11, 17 |
| 3 | Dot product, projection & hyperplane | new, `dot` | M | Deck 01, s. 6–8 |
| 4 | Linear systems & rank | new, `systems` | M | Deck 01, s. 10–12 |
| 5 | Small extensions E1–E4 | extension | S | Decks 02–05 |
| **Phase 2: connecting the columns** | | | | |
| 6 | Logistic regression | new, `logistic` | M | ISLP 4.3, ESL 4.4 |
| 7 | Bias, variance & cross-validation | new, `biasvar` | L | ISLP 2.2 and 5.1, ESL 7.3 |
| 8 | Discriminant analysis (LDA/QDA) | new, `lda` | M | ISLP 4.4, ESL 4.3 |
| **Phase 3: neural networks** | | | | |
| 9 | Convolution & pooling | new, `conv` | L | ISLP 10.3 |
| 10 | Recurrent networks | new, `rnn` | M | ISLP 10.5, deck 02, s. 9 |
| 11 | Extensions E5–E8 | extension | S each | see section 5 |
| **Later** | SVD, decision trees & ensembles | new | L | see section 6 |

New decks go online at the start of each session (deck 00, s. 2). When one arrives, compare it with section 1 and move its gaps ahead of phases 2 and 3.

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

## 4. New modules

### 4.1 Ridge & Lasso (`ridge`, Classical ML)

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

### 4.2 Diagonalization & matrix powers (`diagonalization`, Foundations)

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

**Leads to:** 4.9, where `λᵏ` explains exploding and vanishing gradients.

### 4.3 Dot product, projection & hyperplane (`dot`, Foundations)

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

### 4.4 Linear systems & rank (`systems`, Foundations)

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

### 4.5 Logistic regression (`logistic`, Classical ML)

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

### 4.6 Bias, variance & cross-validation (`biasvar`, Classical ML)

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

### 4.7 Discriminant analysis (`lda`, Classical ML)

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

### 4.8 Convolution & pooling (`conv`, Neural Networks)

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

### 4.9 Recurrent networks (`rnn`, Neural Networks)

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

---

## 5. Extensions to existing modules

| # | Module | Change | Source |
|---|---|---|---|
| E1 | Regression | Call the column of ones `x₀` and its coefficient `β₀`, as on the slides. Today they are `x₁` and `β₁`. | Deck 05, s. 4 |
| E2 | Eigen | Presets `(4 2; 1 3)` and `(6 2; 2 3)`, so the hand calculation can be checked | Deck 02, s. 3–5, 11 |
| E3 | Quadratic Forms | Second mode "BᵀB": enter B, see the form `‖Bx‖²`. With dependent columns the bowl becomes a valley. Also split a non-symmetric A into its symmetric part and the rest. | Deck 03, s. 4–7 |
| E4 | Optimization | Toggle "partial derivatives": two slices through the surface with their slopes. Preset `2x² + 2xy + 2y²` from the slides, with gradient (2, 1) at (0.5, 0). | Deck 04, s. 3–4 |
| E5 | NN training | Held-out test points, weight decay and early stopping. The text already warns that 100% training accuracy proves little; this would show it. | ISLP 10.7.2, p. 429–431 |
| E6 | SVM | Note under "Careful": in ISLP, C is a budget for violations, so a large C means a *wider* margin. Our C is the penalty and works the other way round. Optional: hinge loss next to logistic loss. | ISLP 9.2.2, p. 374–376; 9.5, p. 384–386 |
| E7 | GMM & EM | Mode "k-means": hard assignment and round clusters. It is the limiting case of EM with equal, shrinking variances. | ISLP 12.4.1, p. 521–525; ESL 14.3.7, p. 510 |
| E8 | Sandbox, nD view | It is the only view without "In plain words". Add it, plus the curse of dimensionality: in 10 dimensions, a cube that holds 10% of the data needs 80% of every edge. | ESL 2.5, p. 22–23 |

---

## 6. Later and left out

**Later, if there is time**
- **SVD** as rotate, stretch, rotate, with a low-rank approximation of an image. It explains PCA and the Ridge shrinkage factors in one step (ESL 3.4.1, p. 64–66; 14.5.1, p. 534–536).
- **Decision trees, random forests and boosting** (ISLP 8.1–8.2, p. 331–353). Important in practice, but not on the topic map and with little linear algebra. A good fit once `biasvar` exists, because bagging lowers the variance.

**Deliberately left out:** survival analysis and multiple testing (ISLP 11, 13), splines and GAMs (ISLP 7), association rules, graphical models and MARS (ESL 14.2, 17, 9.4). They are not on the topic map and gain little from a 3D scene.

---

## 7. Risks

- **Sidebar:** it grows from 12 to 21 entries. Check scrolling at 1440×900, in the icon rail and in the mobile drawer. Foundations would have 7 entries and Classical ML 8.
- **Ridge scene:** the valley is very long when the features are almost equal. Like Optimization, it needs a scaled or logarithmic height.
- **Speed:** 30 polynomial fits and the Lasso path must keep up with a slider. Compute them in `useMemo` and measure before considering a worker.
- **Page references:** they refer to the PDFs in `folien/`. Other editions have different page numbers.
