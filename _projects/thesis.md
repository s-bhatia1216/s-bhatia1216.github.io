---
layout: page
title: "Multi-Particle Control for Nonlinear Data Assimilation in Chaotic Systems"
description: "Senior thesis: a learned controller that keeps a particle filter locked onto a chaotic system at a fraction of the optimal controller's cost, without giving up the filter's validity"
importance: 2
category: robotics and machine learning
---

**Sep 2025 to Apr 2026** &nbsp;|&nbsp; B.S.E. Senior Thesis (MAE 497), Princeton MAE &nbsp;|&nbsp; _Particle filtering, stochastic optimal control, imitation learning, PyTorch_

Adviser: [Prof. Ryne Beeson](https://mae.princeton.edu/people/faculty/beeson). Reader: Prof. Christine Allen-Blanchette. With Nina Karampela and Anjian Li of the [Beeson Group](https://beeson.princeton.edu/).

<p>
  <a class="btn btn-sm z-depth-0" role="button" href="{{ '/assets/pdf/papers/Bhatia_Senior_Thesis_2026.pdf' | relative_url }}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i> Thesis (189 pages)</a>
</p>

A particle filter estimates the hidden state of a nonlinear system from noisy observations by carrying an ensemble of guesses and reweighting them as data arrives. In a chaotic system the ensemble collapses: small forecast errors grow between observations until one particle holds all the weight. Optimal nudging fixes this by steering each particle toward the observation, but the optimal controller is a Feynman-Kac Monte Carlo computation that costs tens of thousands of stochastic integrations per observation step.

This thesis amortizes that cost offline. The oracle is run once across a low-discrepancy sample of the attractor to generate expert controls, a neural network is trained by behavioral cloning to imitate them, and the network is deployed inside a particle filter that accumulates the Girsanov importance-weight correction at every substep, so the filter stays a valid sampler. At deployment the control is one forward pass per particle.

On Lorenz-63 the learned controller cuts normalized error by **77%** relative to the uncontrolled filter and by **4x** relative to the oracle it was trained to imitate, at **70x** lower cost. On Lorenz-96 it matches the oracle at 27x lower cost with no change to the architecture.

{% include figure.liquid loading="eager" path="assets/img/projects/thesis/l63_per_particle.png" title="Per-particle learned controller on Lorenz-63" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  The learned controller on Lorenz-63 (32 particles, one trial). Top: the posterior mean (dashed green) against the true state in each dimension over 20 time units. Bottom: attractor projections and the control magnitude, which spikes only at the lobe switches that defeat every other filter.
</div>

## Why the oracle fails and the imitation does not

The oracle is locally optimal: it drives each particle hard toward the observation. That compresses the ensemble, and because every applied control must be paid for in the importance weights, the oracle's effective sample size falls to 0.75 on Lorenz-63. The learned controller is trained with a Huber loss on the oracle's heavy-tailed control distribution, so it regresses toward moderate control magnitudes. It undershoots the oracle, keeps the ensemble diverse (effective sample size 0.87), and tracks better. The clipping ablation confirms the advantage belongs to the learned control law, not to truncation: error is flat across clip thresholds from 50 to none.

The central claim of the thesis follows from this: importance-sampling correctness, not model complexity or oracle quality, is the binding constraint on learned particle-filter controllers.

## The framework

1. **Offline expert data.** Farthest-point pruning picks 5,000 low-discrepancy states on the attractor; the Feynman-Kac oracle labels each with its per-particle control and the log Girsanov correction accumulated over the assimilation window. 4,800 Lorenz-63 examples on the Della cluster; 400 Lorenz-96 examples on Colab.
2. **Controllers.** A shared per-particle encoder (a 15-to-64 MLP applied identically to every particle) feeds four variants: a per-particle baseline (about 50,000 parameters), two DeepSets ensemble-aware controllers that add a permutation-invariant, weight-aware pooled context, and a residual controller that adds a small ensemble correction on top of the frozen per-particle checkpoint.
3. **Two-stage training.** Stage one is Huber behavioral cloning. Stage two fine-tunes with a weight-balance penalty derived from the Girsanov formula, which minimizes the variance of the predicted post-control importance weights.
4. **Corrected deployment.** Every controlled filter, including the classical baselines, carries the Girsanov correction, weighted posterior mean, and normalized effective sample size, so all variants are compared as valid importance samplers.

{% include figure.liquid path="assets/img/projects/thesis/attractor.png" title="Lorenz-63 attractor" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  The Lorenz-63 attractor in the x–z and y–z planes. Lobe switches are where the uncontrolled filter loses the state: particles on the wrong lobe get near-zero weight at the next observation.
</div>

## Results

Lorenz-63, 32 particles, 10 Monte Carlo trials, observation noise 2.0:

| Filter                   | Normalized RMSE | Effective sample size | ms per step |
| ------------------------ | --------------- | --------------------- | ----------- |
| Uncontrolled PF          | 0.68 ± 0.08     | 0.97                  | 368         |
| Relaxation PF            | 0.67 ± 0.09     | 0.96                  | 485         |
| Oracle nudged PF         | 0.61 ± 0.10     | 0.75                  | 30,518      |
| **Per-particle learned** | **0.16 ± 0.02** | 0.87                  | 438         |
| Ensemble S2              | 0.68 ± 0.12     | **0.93**              | 444         |
| Residual ensemble        | 0.45 ± 0.07     | 0.81                  | 423         |

Lorenz-96 at K = 8, 16 particles, 10 trials:

| Filter                   | Normalized RMSE | Effective sample size | ms per step |
| ------------------------ | --------------- | --------------------- | ----------- |
| Uncontrolled PF          | 1.18 ± 0.07     | 0.97                  | 104         |
| Oracle nudged PF         | **0.62 ± 0.12** | 0.69                  | 3,253       |
| **Per-particle learned** | 0.66 ± 0.10     | **0.96**              | 120         |

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/thesis/l63_bars.png" title="Lorenz-63 summary" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/thesis/l96_runtime.png" title="Lorenz-96 runtime" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  Left: trial-averaged error and effective sample size for every filter on Lorenz-63. Right: wall-clock time per observation step on Lorenz-96, where the oracle takes 3.3 s and the learned controllers take 120 ms.
</div>

- The ensemble-aware variants did not beat the per-particle baseline on error. With 32 particles the pooled context is too noisy to carry reliable collective information. Ensemble-awareness has to enter through the oracle and the training data, not the architecture.
- The gap to the oracle is smaller on Lorenz-96 because its dynamics at K = 8 are quasi-linear: the oracle's controls align better with the true trajectory, and the learned controller's implicit regularization has less to fix.
- Robustness: the per-particle controller keeps its advantage across observation noise levels and across 16 to 128 particles with no retraining.
- A hypothesis test with ensemble-coordinated oracle labels (IRnPF) raised the effective sample size to 0.95, the highest of any variant, and set up the production-scale retraining proposed as the next step.

## What I did

- Built the offline data-generation pipeline: attractor sampling, degeneracy-regime construction, oracle control, and Girsanov label accumulation, for both systems.
- Implemented the corrected particle-filter baselines and the four learned controllers in the group's pybeebase library, with the two-stage training protocol.
- Ran the closed-loop experiments, the scaling study, and the ablation and robustness studies, and wrote the 189-page thesis.

The thesis grew out of two junior independent works on the same problem and was followed by a [second senior independent work]({{ '/projects/pinn-pipeline/' | relative_url }}) with the same group on hurricane forecast initialization. All three are listed under [research]({{ '/research/' | relative_url }}).

## Tools

Python, PyTorch, NumPy, SciPy, pybeeda and pybeebase (Beeson Group), Della HPC (SLURM), Google Colab, LaTeX
