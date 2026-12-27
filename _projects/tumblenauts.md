---
layout: page
title: "Tumblenauts: Tracking a Robot Swarm in Microgravity"
description: "Six-camera 3D reconstruction and collision safety filters for free-flying robots, evaluated on a zero-g flight"
importance: 0
category: robotics and machine learning
---

**Aug 2026 to Dec 2026** &nbsp;|&nbsp; Self-Organizing Swarms & Robotics Lab, Princeton &nbsp;|&nbsp; _Computer vision, state estimation, safety filters, firmware_

I work under PhD candidate [Sneha Ramshanker](https://www.sneharamshanker.com/), who designed the Tumblenauts, is first author on the original Tumblenauts paper, and ran the flight campaign, in [Prof. Radhika Nagpal](https://www.radhikanagpal.org/)'s [SSR Lab](https://ssr.princeton.edu/). The robots are on their third iteration: the original design in the ANTS'26 paper, her redesign for the flight, for which I built the fleet of 10 robots with her, and a next generation whose redesign I contributed to. Beyond the hardware, my work has two branches. The **3D reconstruction** branch is tooling for the lab: turning the flight footage into trajectories the lab can analyze. The **collision safety** branch is my final project for Safety-Critical Robotics and AI (ECE 532), taught by Prof. Jaime Fisac.

<p>
  <a class="btn btn-sm z-depth-0" role="button" href="https://doi.org/10.1007/978-3-032-26123-6_20" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-book-open"></i> Original Tumblenauts paper (ANTS'26)</a>
  <a class="btn btn-sm z-depth-0" role="button" href="{{ '/assets/img/projects/tumblenauts/ants26_poster.jpg' | relative_url }}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-image"></i> Poster</a>
</p>

{% include figure.liquid loading="eager" path="assets/img/projects/tumblenauts/flight3d_p07_hero.jpg" title="Parabola 7: the top rod camera and the fused 3D reconstruction" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  One parabola of the flight, two seconds before free fall: the top rod camera's view on the left, and on the right the reconstructed 3D scene with the six camera frusta, two robots, and their error halos. The band at the top is the flight profile.
</div>

## The problem

Tumblenauts are small cylindrical robots that move by a single thruster and reorient with flywheels. Instead of navigating precisely, they run and tumble the way bacteria do, which lets them get away with very simple hardware: at 8 by 10 cm with three actuators, they are among the smallest and simplest robots built for microgravity, and as a swarm they can map a pressurized habitat or hunt down anomalies like leaks.

On November 20, 2026, four of them flew inside a 2 by 2 meter net on a parabolic flight: sixteen windows of free fall, about 20 seconds each. Nobody could stand in the net and measure anything, so everything we know about how they moved comes from six 4K cameras: two on a rod above the net, three on the floor looking up, and one on a crew member's chest.

Two questions drove the work. First, where was every robot at every instant, and how sure are we? Second, can a safety layer that sees only those camera positions keep the robots from colliding with each other, and can that be proven?

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid loading="eager" path="assets/img/projects/tumblenauts/fleet_apriltags.jpg" title="Tumblenauts fleet with AprilTags" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid loading="eager" path="assets/img/projects/tumblenauts/bodycam_p07.jpg" title="Tumblenauts in the net during a parabola" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  Left: part of the fleet in the lab, each robot wearing AprilTags so cameras can identify it. Right: three Tumblenauts in the net during a parabola, from the crew body camera.
</div>

## Branch 1: six-camera 3D reconstruction

Each robot carries small AprilTags on its side (25.8 mm) and a larger one underneath (42.8 mm). The pipeline detects tags in all six streams, syncs the cameras by audio to a few milliseconds, solves each camera's pose from printed anchor tags on the net frame, and fills the gaps between tag reads with SAM 2 segmentation masks. Observations from any pair of cameras are triangulated; a single camera still gives a ray and a tag-size range; a Rauch–Tung–Striebel smoother tuned to free-fall dynamics ties it all together at 25 Hz.

{% include figure.liquid path="assets/img/projects/tumblenauts/pipeline_overview.jpg" title="Reconstruction pipeline" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  The pipeline: detection, audio sync, a per-parabola camera rig, SAM 2 segmentation, tiered triangulation, and smoothing.
</div>

Two things turned out to matter more than the algorithms. The rig is not rigid: the rod cameras drift about a degree over a flight half and the net-mounted anchors move with the net, so every parabola gets its own camera solution. And the robots' tag sizes had to be confirmed with calipers, because a 3 mm error in a 26 mm tag is a 12% range error in every single-camera fix.

Every output row carries a trust tier (two rod cameras, mixed, floor pair, single tag, single ray, interpolated) and an error bound, so a downstream consumer can decide what to believe.

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    <video src="{{ '/assets/video/projects/tumblenauts/p07_segmented_input.mp4' | relative_url }}" poster="{{ '/assets/video/projects/tumblenauts/p07_segmented_input_poster.jpg' | relative_url }}" class="img-fluid rounded z-depth-1" controls muted playsinline preload="none" title="Input: one camera with detections and masks"></video>
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    <video src="{{ '/assets/video/projects/tumblenauts/p07_flight3d.mp4' | relative_url }}" poster="{{ '/assets/video/projects/tumblenauts/p07_flight3d_poster.jpg' | relative_url }}" class="img-fluid rounded z-depth-1" controls muted playsinline preload="none" title="Output: the collision parabola reconstructed in 3D"></video>
  </div>
</div>
<div class="caption">
  Input and output for the same parabola. Left: what the detector sees on one rod camera, with tag detections and SAM 2 masks. Right: the reconstructed 3D scene, with each robot drawn as a cylinder in its measured color, the camera frusta, and the flight-profile band.
</div>

**Results.** All sixteen parabolas were reconstructed at 25 Hz. Each robot is tracked for 38 to 100% of its free-fall window (median 79%); on the first parabola, the six-camera pipeline covers the four robots 83, 77, 74, and 69% of the time where the two-camera baseline managed 9, 0, 0, and 16%. Checked against the two rod cameras as truth, the floor cameras place a robot to a median 3.8 cm (13.0 cm at the 95th percentile), and the camera sync residual is 0.1 to 4 ms against a 20 ms frame. The lab also has a real-time version of the tracker, running at 76 Hz on 4K 60 fps footage, within 4 to 14 mm of the offline result.

**Two events from the flight** became the test cases for everything that follows. In one parabola a robot hit another at 0.57 m/s; the reconstruction puts the minimum center separation at 8.7 cm, inside the 11 cm safety distance. In another, a robot with its thruster off drifted out through the net opening at 0.87 m/s and came back 2.6 s later.

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/tumblenauts/p07_pair_distance.png" title="The collision" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/tumblenauts/p01_escape.png" title="The escape" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  Left: center separation of the two robots that collided, with the two evade commands Filter E (below) would have issued to the pair inside the microgravity window. Right: a thruster-off robot leaves the net volume at 0.87 m/s; the speed and workspace monitors trip 0.15 s before and 1.0 s after.
</div>

## Branch 2: collision safety filters

A safety filter sits between a robot's controller and its thruster and may veto a burn. I implemented a family of them, from a plain reachable-set check (coast if two robots' reachable sets could touch within the camera's error bound) to **Filter E**, which in addition commands an evasive burn along the heading that opens the gap fastest, and an equivalent derived from Hamilton–Jacobi reachability.

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/tumblenauts/reach_sketch.png" title="Reachable sets under the camera error bound" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/projects/tumblenauts/sim_filter_vs_none.png" title="Filtered vs unfiltered swarm" class="img-fluid rounded z-depth-1" %}
  </div>
</div>
<div class="caption">
  Left: the reachable sets of two robots under the camera error bound; the filter coasts when they could touch. Right: the simulated swarm with and without a filter, same seed.
</div>

In simulation, nine filters ran over eight scenarios with 50 paired seeds each, 180 seconds per episode. The reachable-set filters are safe but immobilizing: in a dense scene they refuse over 90% of thrust. Filter E removes the remaining near-misses (0.00 against 0.22 failure-set entries per episode for the priority filter, p < 0.001) while refusing about 57% of thrust. The Hamilton–Jacobi-derived evade matches the hand-designed one within noise. The reachable set itself was tested by containment: 16,000 of 16,000 rollouts stayed inside it. The filter costs 0.42 ms per step.

{% include figure.liquid path="assets/img/projects/tumblenauts/frontier_sound.png" title="Safety against mobility for nine filters" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  Safety against mobility for nine filters in the dense and adversarial scenes: failure-set entries per episode against thrust refused. Lower-left is better.
</div>

<div class="row mt-3">
  <div class="col-sm-6 mt-3 mt-md-0">
    <video src="{{ '/assets/video/projects/tumblenauts/filter_e_vs_p_adversarial.mp4' | relative_url }}" poster="{{ '/assets/video/projects/tumblenauts/filter_e_vs_p_adversarial_poster.jpg' | relative_url }}" class="img-fluid rounded z-depth-1" controls muted playsinline preload="none" title="Simulation: Filter E against the priority filter"></video>
  </div>
  <div class="col-sm-6 mt-3 mt-md-0">
    <video src="{{ '/assets/video/projects/tumblenauts/forced_collision_dense.mp4' | relative_url }}" poster="{{ '/assets/video/projects/tumblenauts/forced_collision_dense_poster.jpg' | relative_url }}" class="img-fluid rounded z-depth-1" controls muted playsinline preload="none" title="Simulation: a forced collision"></video>
  </div>
</div>
<div class="caption">
  Simulation. Left: Filter E against the priority filter on the same adversarial seed, side by side. Right: a forced collision in the dense scene that the priority filter cannot avoid and Filter E does.
</div>

**Replayed on the real flight trajectories**, every coast-only filter would have refused thrust for the entire collision parabola and still could not have prevented the contact: it came 3.0 s after the microgravity window opened, and most of the closing speed was there before any filter could act. Filter E does command evades in that window, but the replay does not show it would have prevented the collision. Its first command goes to the moving robot 2.6 s before contact, which does not clear, and its command to the struck robot comes 0.9 s before contact, too late to matter. A clearing maneuver existed, the struck robot evading within 0.4 s of the window opening, but the rule chose the wrong robot too late. One collision is a sample of one, so the evade still has to be tested in closed loop on future flights.

The honest result is about the operating domain. Across the flight, the cameras lost a robot for long enough to leave the filter's certified domain in about a third of control periods (33.5%, from 3 to 64% per parabola). Coverage, not filter design, is the limit: a camera-based safety layer is only as good as the time the cameras can see every robot.

## On hardware

The veto path runs on the real robots. A laptop sends a 10 Hz allow mask; the base station relays it; a robot whose bit goes stale for 600 ms coasts. On the bench, a veto cuts a running burn in 6 ms, with a 2 to 8 ms round trip. The evasive maneuver is not yet calibrated on hardware. In a bench demonstration on December 15, 2026, two robots hung on strings in front of one phone camera, a distance trigger commanded five evades, and one robot made the first flywheel slew on a real robot (106° for 90° commanded). The slew time and heading error the filter assumes are still unmeasured.

{% include figure.liquid path="assets/img/projects/tumblenauts/realtime_tracker.jpg" title="The real-time tracker on lab footage" class="img-fluid rounded z-depth-1" %}

<div class="caption">
  The real-time tracker running on lab footage before the flight, with the robots on their pendulum strings. Green boxes are the tag search crops; the orange band is a full-frame scan in progress.
</div>

## Status

The course report was completed in December 2026 and is listed under [research]({{ '/research/' | relative_url }}). What it leaves open: tuning the evade on real tracks, measuring the flywheel slew on a free-floating robot, and real-time 3D tracking so the gate can run on live data.

## Tools

AprilTag detection (pupil-apriltags), OpenCV PnP, bundle adjustment with SciPy, multi-view triangulation, SAM 2 and SAM 3 on PyTorch MPS, Rauch–Tung–Striebel smoothing, audio cross-correlation sync, reachable-set and Hamilton–Jacobi filters, paired-seed Monte Carlo with Wilcoxon tests, a FastAPI and three.js annotation web app, ffmpeg hardware decode, Git LFS, and ESP32 firmware in C++ for the motor veto gate. Sixteen parabolas of six-camera 4K footage, processed on a laptop in a resumable 24-hour batch.
