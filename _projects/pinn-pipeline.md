---
layout: page
title: "The Calm Before the Storm: A PINN Pipeline for Hurricane Vortex Initialization"
description: "Senior independent work: re-engineering a physics-informed neural network pipeline that initializes WRF hurricane forecasts"
importance: 0
category: ml
---

**Sep to Dec 2026** &nbsp;|&nbsp; Senior Independent Work (MAE 497), Princeton MAE &nbsp;|&nbsp; _Research software engineering, PyTorch, numerical weather prediction, HPC_

Adviser: [Prof. Ryne Beeson](https://mae.princeton.edu/people/faculty/beeson). Second reader: Prof. Gabriel Vecchi. With Dr. Shay Gilpin and Hunter Camp.

<p>
  <a class="btn btn-sm z-depth-0" role="button" href="{{ '/assets/pdf/papers/Bhatia_Senior_IW_Fall_2026.pdf' | relative_url }}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i> Final report (119 pages)</a>
</p>

_This page is about the software. The full report covers the physics, the experimental program, the reconstruction of Fiona, and the WRF forecasts._

## Context

A physics-informed neural network (PINN) reconstructs the three-dimensional structure of Hurricane Fiona (September 2022) from the HAFS analysis, with the governing equations of the atmosphere enforced as a loss term. The reconstruction is blended into the HAFS background and used to initialize a WRF forecast. The surrogate is judged by forecast quality, so it has to work inside a pipeline of other software (WPS, WRF, verification), on a shared GPU cluster, with a record good enough that any result can be traced back to the code and data that produced it.

I inherited a working but monolithic research script of about 1,500 lines, a second 600-line baseline script, three cluster mirrors with no map of which files were load-bearing, and about 140 checkpoints whose names did not say what trained them. The task was to make the PINN modifiable, including its dynamics, without changing a single inherited number, and then to run a controlled experimental program on top of it.

{% include figure.liquid loading="eager" path="assets/img/projects/pinn/wind_speed_850hpa.jpg" title="850 hPa wind speed: HAFS, PINN, difference" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  What the network produces: wind speed at 850 hPa from the HAFS analysis (left), the PINN reconstruction (center), and their difference (right), with the radius of maximum wind and the 100 km ring marked.
</div>

## Design requirements, and what each one became

| Requirement                                         | Design response                                                                                                                                                                                                                           |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Forecast quality is the test, not training loss** | The path from checkpoint to WPS input file is explicit and scripted; PINN-side metrics were chosen to predict what WRF needs.                                                                                                             |
| **Modular code**                                    | One package of single-purpose modules; every change to dynamics, sampling, or loss is a flag, never an edit to the training loop.                                                                                                         |
| **Faithfulness**                                    | The default path is bit-identical to the inherited code, enforced by exact tensor-equality tests against a frozen copy of the original physics.                                                                                           |
| **Reproducibility of the record**                   | Every checkpoint carries its own provenance; every experiment arm is registered as data with its parent and its one change.                                                                                                               |
| **Computational runtime**                           | One training run fits one cluster job (about 150 minutes on one L40 GPU). The data batch grew tenfold at little cost because the data term is forward-only; the collocation batch stayed fixed because autograd cost scales with it.      |
| **Cluster storage**                                 | Home quotas of 16 GB against a 5 to 8 GB PyTorch install: environments, caches, and repositories on the group store; checkpoints under Git LFS; 220 MB WPS files kept out of git behind an md5 manifest.                                  |
| **Flexibility in the dynamics**                     | Advisors' physics questions (f-plane vs beta-plane, a corrected moisture source, exactly normalized equations, a smoother condensation closure, virtual temperature) each became a named equation set or closure, selectable in one line. |

## Architecture

Four repositories, one per pipeline stage:

```
raw HAFS GRIB2 (storm nest, 5 analysis times)
    |  pinn-wrf-preprocessing: build the training netCDF
    v
training file (948 MB)  +  TC-RADAR and dropsonde observations
    |  pinn-training: python -m pinn_training.train --<flags>     (SLURM, 1 GPU)
    v
checkpoint .pt  +  .provenance.txt                                 (git LFS)
    |  pinn-wrf-preprocessing: evaluate, denormalize, blend into HAFS, write the WPS record
    v
WPS input .npz (220 MB, md5 in a manifest)
    |  wrf-sim: WPS -> real.exe -> wrf.exe
    v
wrfout  ->  pinn-wrf-postprocessing: intensity, track and pressure verification
```

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/network_architecture.jpg" title="Network architecture" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/blending.jpg" title="Blending the PINN into HAFS" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  Left: the network, from the four inputs through the Fourier feature embedding and the MLP to six outputs. Right: the radial and vertical ramps that merge the PINN reconstruction into the HAFS background before it goes to WPS.
</div>

**The training package** is fourteen modules, about 24,000 lines of Python across the repository today. One dataclass is the single source of every hyperparameter. The command line maps to it with the original flag names and defaults preserved, plus consistency guards that refuse incoherent combinations. Data loading, a GPU-resident pool, and the samplers (core oversampling, radial profiles, a deterministic 12.5 km lattice, and a separable density scheme) are all selectable by flag. The loss module is the data misfit plus a 20-line physics driver that resolves a named equation set. The model carries an optional Fourier feature embedding, and the trainer runs the three-phase Adam to L-BFGS schedule with checkpointing and evaluation.

**The physics library.** The six governing equations had been inlined in one function that every result depended on, with no record in the checkpoint of what was enforced. Three ordinary questions from the advisors each meant editing it. The library made each a flag:

- A decorator registers each residual by name; equation sets and closures are selected by name and written into the checkpoint.
- A shared state object evaluates the network once and takes every derivative once; equations read a read-only view.
- A formulation guard declares which coordinate system each equation lives in and refuses mixtures. The pressure system and a Cartesian anelastic height system coexist in the same package. Forty-six tests assert the guards are not vacuous.
- A nondimensionalization document writes out every scale and coefficient with measured values. Writing it exposed two inherited inconsistencies that no run would have surfaced.

**The record.**

- _Provenance in every checkpoint._ Three times a new config field had been left out of a hand-maintained whitelist, and once that cost an analysis. The provenance module builds its config section by reflection over the dataclass, so a new field is logged the day it exists. It captures git state, data slices, equation set, schedule, hardware, timing, and final metrics, and computes nothing, so it cannot perturb the run it describes.
- _Checkpoint identity._ The four checkpoints behind the inherited WRF chart had been identified by matching saved configs to chart labels. A field-level match (blend every candidate into HAFS and compare with each WRF run's own input) showed all four were wrong, and the chart labels were corrected. A scanner now hashes weight tensors across the repository and both mirrors and renders one HTML index.
- _Lineage registry._ Every experiment arm is data: parent, the one change, flags, seeds, ring count, result. A script renders the lineage document; a test fails when the map is stale, a folder is missing, or a seed count disagrees with the checkpoints on disk.
- _Layout._ One directory per version with the run script, the SLURM file, the README, and the results; 142 redundant checkpoint copies removed when the layout was adopted.

**Tests.** Eighty-five tests: exact equivalence of the default physics to the frozen pre-refactor function, formulation guards, the new sampling scheme, and lineage consistency.

**Analysis tooling.** Scoring scripts that measure what a forecast model needs from an initial field (inner-core vorticity ring, spectral band power, peak wind and warm core, per-equation residuals by pressure and radius, the physics gap between training and held-out points, storm retention between analysis hours, skill against aircraft observations), with exact permutation tests for arm-to-arm comparisons, scripted seed selection for WRF handoffs, and a bulletin figure that lays out every arm's result as its lineage.

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/horizontal_sampling.jpg" title="Horizontal sampling" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/random_vs_lattice.jpg" title="Random draw vs lattice" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  Left: the deterministic 12.5 km data lattice, random outer points, and the collocation draw. Right: the core slice before and after the sampling redesign.
</div>

## Working rules that came out of failures

- Every arm is its parent plus exactly one named change, so every result is attributable.
- At least three seeds per arm, after one early arm showed a 42x seed spread.
- A common evaluation set independent of any arm's sampling, after an arm's own evaluation was found biased toward its sampling.
- Decisions on physics and sampling hyperparameters belong to the advisors; the tooling measures every option and lays out trade-offs rather than picking one.
- Reports and decks live outside the repositories; commits are one topic each.

## What the program produced

Thirty-six configurations and 194 trained seeds on sampling, network design, loss weights, observations, and physics variants, each configuration its parent plus one named change. The infrastructure made it possible to show, for example, that the inner-core structure comes from the Fourier feature basis unless the moist physics is made differentiable, in which case a deeper plain network recovers it; that a condensation gate was saturating float32 and acting as a hard step; and that sampling density does what loss weights cannot. Four pressure-coordinate configurations now form the inner-core vorticity ring in every seed. Nine WPS input files were built from the reconstructions and run or staged in WRF, and the results fed Prof. Beeson's talk at the SIAM Conference on Mathematics of Data Science in November 2026.

<a href="{{ '/assets/img/projects/pinn/lineage_bulletin.png' | relative_url }}" target="_blank" rel="noopener noreferrer">
  {% include figure.liquid path="assets/img/projects/pinn/lineage_bulletin.png" title="Lineage bulletin: tangential wind of every arm against HAFS" class="img-fluid rounded z-depth-1" %}
</a>

<div class="caption">
  The one-image summary of the program: azimuthal-mean tangential wind of every arm against HAFS, laid out as the experiment lineage, with ring counts and the seeds that went to WRF marked. Click to open at full size.
</div>

<div class="row mt-3">
  <div class="col-sm-4 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/vorticity_850hpa.jpg" title="850 hPa vorticity" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-4 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/warm_core.jpg" title="Warm core" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-4 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/power_spectrum_850hpa.jpg" title="Power spectrum with and without Fourier features" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  Left: the inner-core vorticity ring at 850 hPa. Center: the warm core, temperature anomaly in radius against height. Right: the 850 hPa wind power spectrum with and without Fourier features, in the 20 to 60 km band.
</div>

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/wrf_vmax.jpg" title="WRF intensity verification" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/wrf_track.jpg" title="WRF track verification" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  WRF verification of the inherited checkpoints against the HAFS control and the best track: maximum 10 m wind (left) and track (right). Hunter Camp's WRF runs, plotted with my verification pipeline.
</div>
