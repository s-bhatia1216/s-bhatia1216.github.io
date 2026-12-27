---
layout: about
title: about
permalink: /
subtitle: <a href='https://mae.princeton.edu/'>Mechanical & Aerospace Engineering</a> at <a href='https://www.princeton.edu/'>Princeton University</a>. Minors in <a href='https://www.cs.princeton.edu/'>Computer Science</a> and <a href='https://robo.princeton.edu'>Robotics</a>.

profile:
  align: right
  image: sonal_profile.jpg
  image_circular: false # crops the image to make it circular
  more_info: >
    <p>Princeton, NJ</p>
    <p>School & Research: <a href="mailto:sb7264@princeton.edu">sb7264@princeton.edu</a></p>
    <p>Everything Else: <a href="mailto:sbhatia1216@gmail.com">sbhatia1216@gmail.com</a></p>

selected_papers: true # lists entries marked selected={true} in _bibliography/papers.bib
social: true # includes social icons at the bottom of the page

announcements:
  enabled: false # rendered in the page body instead, so the heading can read "updates"
  scrollable: true # adds a vertical scroll bar if there are more than 3 news items
  limit: 5 # leave blank to include all the news in the `_news` folder

latest_posts:
  enabled: false
---

**I make AI run on real hardware and hold up in the physical world, and I work on making it safe.**

I'm a Mechanical & Aerospace Engineering undergraduate at Princeton University (B.S.E. expected January 2027), minoring in Computer Science and Robotics.

On hardware, I've spent two internships at Apple on AI performance: profiling ML inference on next-generation Apple Silicon, and building an on-device 3D generative pipeline and model quantization toolkit.

In the physical world, I worked in [Prof. Radhika Nagpal](https://www.radhikanagpal.org/)'s [Self-Organizing Swarms & Robotics Lab](https://ssr.princeton.edu/) with PhD candidate [Sneha Ramshanker](https://www.sneharamshanker.com/), who created the Tumblenauts, a swarm of tiny microgravity inspection robots. I built the fleet of 10 for a zero-g flight with her, reconstructed that flight in 3D from six cameras, and tested [collision safety filters]({{ '/projects/tumblenauts/' | relative_url }}) on it, from simulation down to a thruster veto on the robots' firmware. With [Prof. Ryne Beeson](https://mae.princeton.edu/people/faculty/beeson)'s [group](https://beeson.princeton.edu/), my [senior thesis]({{ '/projects/thesis/' | relative_url }}) trained a neural network to steer a particle filter through chaotic systems, and a [second project]({{ '/projects/pinn-pipeline/' | relative_url }}) rebuilt a physics-informed neural network pipeline for initializing hurricane forecasts.

I also love [teaching]({{ '/teaching/' | relative_url }}): I've been a course assistant for 250+ Princeton students across three semesters, and I was co-president of the Princeton Rocketry Club.

Outside of that: rockets, hackathons, building computers from scratch, Pilates and Lagree, and matcha.

<h2><a href="{{ '/news/' | relative_url }}" style="color: inherit">updates</a></h2>
{% include news.liquid limit=true %}
