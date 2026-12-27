---
layout: page
title: "MATRIX Orbit Operations as an Optimal Control Problem"
description: "State-constrained optimal control of a magnetotail spacecraft's orbit, verified against Pontryagin's Maximum Principle"
importance: 0
category: space
---

**Fall 2026** &nbsp;|&nbsp; MAE 546 / ECE 525 (Optimal Control) final project &nbsp;|&nbsp; _Optimal control, Pontryagin's Maximum Principle, direct collocation, CasADi, IPOPT, Python_

Builds on the [MATRIX mission design]({{ '/projects/matrix/' | relative_url }}) from MAE 342.

<p>
  <a class="btn btn-sm z-depth-0" role="button" href="{{ '/assets/pdf/projects/matrix_optimal_control_paper.pdf' | relative_url }}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i> Paper</a>
  <a class="btn btn-sm z-depth-0" role="button" href="{{ '/assets/pdf/projects/matrix_optimal_control_poster.pdf' | relative_url }}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-image"></i> Poster</a>
  <a class="btn btn-sm z-depth-0" role="button" href="https://github.com/s-bhatia1216/optimal-control" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-github"></i> Code</a>
</p>

MATRIX is an eight-spacecraft constellation concept for studying Earth's magnetotail from a highly elliptical 24-hour orbit. Each orbit, a spacecraft has to split its time between collecting science, downlinking during a short contact near perigee, and keeping its battery inside its allowed depth of discharge, with a 4.4-hour eclipse at apogee where the science is most valuable. The team design report schedules this with fixed modes, including a rule that turns the instruments off in eclipse.

This project poses one orbit as a periodic, time-varying optimal control problem with battery and data-storage state constraints, solves it numerically, and shows that the numerical solution reproduces every structural prediction of Pontryagin's Maximum Principle. At the design report's nominal parameters, allowing science in eclipse raises the science return by **29.5%** for about 2% of battery capacity.

{% include figure.liquid loading="eager" path="assets/img/projects/matrix-oc/fig2_s1_solution.png" title="Optimal solution for the battery-limited case" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  Battery and control histories for the battery-limited case, against the design report's fixed-mode baseline. The gray band is the eclipse at apogee; the green bands are the ground contact at perigee. Eclipse science is rationed to exactly what the energy budget allows.
</div>

## The problem

- **States:** battery energy (Wh) and stored data (Mbit).
- **Controls:** science on or off (allowed only inside the science region of interest, beyond 6 Earth radii), transmit on or off (allowed only in the 1-hour ground contact), and a power-dump fraction that sheds excess solar input when the battery is full.
- **Constraints:** battery between a depth-of-discharge floor and full capacity, data between zero and the storage limit, and periodicity so the end of one orbit matches the start of the next.
- **Objective:** maximize weighted science collected per orbit, with a uniform weight and an apogee-weighted variant.
- **Five cases:** nominal, a battery-limited stress case (end-of-life capacity, maximum depth of discharge 0.36), and a downlink-limited stress case (contact cut to 0.5 h), each with both science weights.

{% include figure.liquid path="assets/img/projects/matrix-oc/fig1_timeline.png" title="One orbit" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  One orbit: the science region, the eclipse at apogee, and the ground contact at perigee.
</div>

## Approach

1. Built the orbit timeline from the design report's Keplerian elements: period 24.009 h, eclipse 4.356 h centered on apogee, contact 1 h centered on perigee, science region 19.14 h per orbit.
2. Reconstructed the design report's fixed-mode policy and audited it. It is not power-feasible as written: it must shed 2198 Wh per orbit (78% of available solar), which motivated the explicit dump control.
3. Transcribed the problem by direct collocation in CasADi and solved it with IPOPT on a mesh snapped to the eclipse, contact, and region boundaries. The dynamics are piecewise constant in time, so the snapped trapezoidal mesh is an exact transcription, which the mesh-error study confirms.
4. Derived the first-order necessary conditions by hand: Hamiltonian, switching functions, bang-bang structure, interior dump control on the full-battery boundary arc, costate jump conditions at the state-constraint junctions, singular arcs, and periodic transversality.
5. Extracted costates from the solver's multipliers and compared them with the hand-derived predictions. The problem is a linear program, so the optimal control is not unique on singular arcs; a two-stage lexicographic polish picks a clean representative for plotting while the first-stage duals are kept for every PMP check.
6. Ran sensitivity sweeps over depth of discharge, battery capacity, eclipse duration, downlink rate, and contact duration to locate the feasibility and binding boundaries around the design point.

## Key results

| Case             | Binding constraint       | Baseline science (Mbit) | Optimal science (Mbit) | Gain   |
| ---------------- | ------------------------ | ----------------------- | ---------------------- | ------ |
| Nominal          | Full battery (dump)      | 335.4                   | 434.3                  | +29.5% |
| Battery-limited  | Depth-of-discharge floor | 335.4                   | 380.7                  | +13.5% |
| Downlink-limited | 0.5 h contact            | 335.4                   | 356.2                  | +6.2%  |

- In the nominal case the optimal schedule runs science through the entire eclipse. The design report's eclipse-off rule costs 29.5% of the science.
- In the battery-limited case the optimum rations eclipse science to 1.995 h of 4.356 h, exactly the amount the energy budget allows, and places it at apogee when science there is weighted higher.
- Every PMP prediction is reproduced by the solver multipliers: bang-bang agreement on 100% of the mesh, costate jumps equal to the bound multipliers to 1e-13, periodic costates to 1e-15, and the hand-derived costate value on the battery-constrained arc matched to within 1e-8 relative error.
- Sensitivity: the end-of-life battery sits inside the band where the depth-of-discharge floor binds, and the worst-case eclipse is 0.13 h from infeasibility. The downlink has 1.7x margin in both rate and contact time.

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/matrix-oc/fig3_costate_jumps.png" title="Costate jumps" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/matrix-oc/fig4_switching.png" title="Switching functions" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  Verification against Pontryagin's Maximum Principle. Left: costate jumps at the state-constraint junctions match the bound multipliers. Right: switching functions recovered from the solver multipliers reproduce the bang-bang schedule.
</div>

{% include figure.liquid path="assets/img/projects/matrix-oc/fig6_sensitivity.png" title="Sensitivity" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  Feasibility and binding boundaries in battery capacity, eclipse duration, downlink rate, and contact time around the design point.
</div>

## What I did

- Formulated the optimal control problem and resolved parameter inconsistencies in the source design report.
- Wrote the full pipeline in Python: orbit geometry, baseline policy audit, CasADi/IPOPT collocation with multiplier extraction, PMP checks, sweeps, and figure generation, driven by YAML configs and covered by a pytest suite.
- Derived the necessary conditions by hand and designed the verification so that solver-consistency checks are kept separate from independent predictions.
- Wrote the 8-page IEEE-format paper and the poster.

## Tools

Python 3.11, CasADi, IPOPT, NumPy, SciPy, Matplotlib, pytest, LaTeX (IEEEtran)
