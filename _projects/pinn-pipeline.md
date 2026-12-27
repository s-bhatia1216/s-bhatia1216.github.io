---
layout: page
title: "The Calm Before the Storm: A PINN Pipeline for Hurricane Vortex Initialization"
description: "Senior independent work: re-engineering a physics-informed neural network pipeline so its hurricane reconstructions can be traced, tested, and run in a real forecast model"
importance: 1
category: robotics and machine learning
---

**Sep to Dec 2026** &nbsp;|&nbsp; Senior Independent Work (MAE 497), Princeton MAE &nbsp;|&nbsp; _Research software engineering, PyTorch, numerical weather prediction, HPC_

Adviser: [Prof. Ryne Beeson](https://mae.princeton.edu/people/faculty/beeson). Second reader: Prof. Gabriel Vecchi. With Dr. Shay Gilpin and Hunter Camp.

<p>
  <a class="btn btn-sm z-depth-0" role="button" href="{{ '/assets/pdf/papers/Bhatia_Senior_IW_Fall_2026.pdf' | relative_url }}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i> Final report (119 pages)</a>
</p>

Hurricane track forecasts have improved for decades; intensity forecasts have not, because the storm's inner core, where intensification is decided, is the part of the initial condition that observations and data assimilation struggle to resolve. A physics-informed neural network (PINN) can reconstruct that core as a continuous field that fits sparse data and satisfies the governing equations, and the Beeson and Vecchi groups had shown that such a reconstruction of Hurricane Fiona (2022) could initialize a Weather Research and Forecasting (WRF) model forecast.

The prototype behind that result was one 1,500-line training script, a blending script with its constants written into the code, and about 140 trained networks whose files did not say what trained them. This project turned it into a pipeline that carries the PINN from raw Hurricane Analysis and Forecast System (HAFS) output to a WRF initial condition, without changing a single inherited number, and then ran a controlled experimental program on top of it.

{% include figure.liquid loading="eager" path="assets/img/projects/pinn/wind_speed_850hpa.jpg" title="850 hPa wind speed: HAFS, PINN, difference" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  Wind speed at 850 hPa from the HAFS analysis (left), the PINN reconstruction (center), and their difference (right), with the radius of maximum wind and the 100 km ring marked.
</div>

## The pipeline

Four repositories, one per stage:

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
  Left: the network, from four inputs through a Fourier feature embedding and an MLP to six outputs. Right: the radial and vertical ramps that merge the reconstruction into the HAFS background before it goes to WPS.
</div>

**Training package.** Fourteen modules behind one configuration dataclass. Every change to dynamics, sampling, or loss is a flag, never an edit to the training loop, and the original flag names and defaults are preserved. One training run fits one cluster job, about 150 minutes on one L40 GPU.

**Physics library.** The six governing equations had been inlined in one function with no record of what was enforced. Now each residual is registered by name, equation sets and condensation closures are selected by name and written into the checkpoint, and a formulation guard refuses to mix coordinate systems. The advisers' physics questions (f-plane or beta-plane, a corrected moisture source, exactly normalized equations, a smoother condensation gate, virtual temperature) each became a one-line choice.

**The record.** Every checkpoint carries a provenance file built by reflection over the config, so a new field is logged the day it exists. Every experiment is registered with its parent and the one change it makes, and a test fails when the registry disagrees with the checkpoints on disk. A weight-hash scanner across the repository and both cluster mirrors showed that all four checkpoints behind the inherited WRF chart had been mislabeled, and the chart was corrected.

**Tests.** Eighty-five, led by exact tensor equality between the default physics and a frozen copy of the inherited function.

**Analysis tooling.** Scores for what a forecast model needs from an initial field: the inner-core vorticity ring, spectral band power, peak wind and warm core, per-equation residuals by pressure and radius, and skill against aircraft observations, with exact permutation tests for comparisons between configurations.

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/horizontal_sampling.jpg" title="Horizontal sampling" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/pinn/random_vs_lattice.jpg" title="Random draw vs lattice" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  Left: the deterministic 12.5 km data lattice in the core, random outer points, and the collocation draw. Right: the core slice before and after the sampling redesign.
</div>

## What building it exposed

The pipeline found what the prototype could not: mislabeled checkpoints, a sign error, a missing term and a missing coefficient in the equations, and a condensation switch that passed almost no gradient. Each was corrected beside the original, so the inherited result stayed reproducible. A few working rules came out of the failures: every configuration is its parent plus exactly one named change; at least three seeds per configuration, after one early run showed a 42x seed spread; and a common evaluation set independent of any configuration's sampling.

## What the program showed

Thirty-six configurations and 194 trained seeds across sampling, network design, loss weights, observations, and physics variants. In pressure coordinates the inner-core vorticity ring forms in every seed only when three things are present together: dense, deterministic data in the core, a network able to represent the eyewall scale, and a smooth condensation gate. Four configurations now meet that bar. Nine WRF initial conditions were built from the reconstructions, and a forecast ensemble from the final reconstruction tracks and intensifies Fiona. The results fed Prof. Beeson's talk at the SIAM Conference on Mathematics of Data Science in November 2026.

<a href="{{ '/assets/img/projects/pinn/lineage_bulletin.png' | relative_url }}" target="_blank" rel="noopener noreferrer">
  {% include figure.liquid path="assets/img/projects/pinn/lineage_bulletin.png" title="Lineage bulletin: tangential wind of every configuration against HAFS" class="img-fluid rounded z-depth-1" %}
</a>

<div class="caption">
  The program in one image: azimuthal-mean tangential wind of every configuration against HAFS, laid out as the experiment lineage, with ring counts and the seeds that went to WRF marked. Click to open at full size.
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
  WRF verification against the HAFS control and the best track: maximum 10 m wind (left) and track (right). Hunter Camp's WRF runs, plotted with my verification pipeline.
</div>

This was my second senior independent work; the first was the [senior thesis]({{ '/projects/thesis/' | relative_url }}) on particle-filter control. Both are listed under [research]({{ '/research/' | relative_url }}).

## Tools

Python, PyTorch, NumPy, xarray, netCDF, SLURM on an L40 cluster, Git LFS, pytest, WPS and WRF, LaTeX
