---
layout: page
permalink: /research/
title: research
description: Learned control and estimation for real physical systems, and what keeps them safe to rely on. Recent work first, then theses and independent work.
nav: true
nav_order: 1
---

<!-- _pages/publications.md -->

### Recent

**[Self-Organizing Swarms & Robotics (SSR) Lab](https://ssr.princeton.edu/)** · PI: [Prof. Radhika Nagpal](https://www.radhikanagpal.org/) · Aug 2026 to Dec 2026<br>
Vision tracking and collision safety for the Tumblenauts microgravity inspection robots, under PhD candidate [Sneha Ramshanker](https://www.sneharamshanker.com/). I built the fleet of 10 robots for the flight with her, to her redesign, and contributed to the redesign for the next generation. Four robots flew on a parabolic flight on November 20, 2026 (16 parabolas, six 4K cameras). I built the six-camera pipeline that turns that footage into 25 Hz 3D trajectories for every robot, with a trust tier and an error bound on every row, and used them to test a family of collision safety filters, from reachable-set vetoes to an evasive filter equivalent to one derived from Hamilton–Jacobi reachability, in simulation, in replay on the real flight trajectories, and as a thruster veto gate on the robots' firmware. The safety half is also my final project for Safety-Critical Robotics and AI (ECE 532). See the [Tumblenauts project]({{ '/projects/tumblenauts/' | relative_url }}).

**[Prof. Ryne Beeson](https://mae.princeton.edu/people/faculty/beeson)'s [group](https://beeson.princeton.edu/)** · Aug 2026 to Dec 2026<br>
Physics-informed neural networks as a surrogate for the initial fields of a tropical cyclone forecast: the network reconstructs Hurricane Fiona's core from the HAFS analysis with the governing equations enforced as a loss, and the reconstruction initializes a WRF forecast. My second senior independent work, completed December 4, 2026, re-engineered the inherited research code into a modular, reproducible four-repository pipeline and ran a 36-configuration experimental program on it. The results were presented by Prof. Beeson at the SIAM Conference on Mathematics of Data Science on November 17, 2026. See the [PINN pipeline project]({{ '/projects/pinn-pipeline/' | relative_url }}).

### Theses, reports, and talks

<div class="publications">

{% bibliography %}

</div>
